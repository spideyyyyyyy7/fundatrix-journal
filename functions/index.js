const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
admin.initializeApp();
const db = admin.firestore();

const DAY_MS = 24 * 60 * 60 * 1000;

// 1. Called on first Google Sign-In: grants 1 Month Free (30 days) & unique referral code
exports.initUserAccount = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in with Google first.");
  const uid = request.auth.uid;
  const refCodeInput = String(request.data?.referredByCode || "").trim().toUpperCase();
  const userRef = db.collection("users").doc(uid);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (snap.exists) return snap.data();

    const referralCode = "FDX-" + uid.slice(0, 6).toUpperCase();
    const profile = {
      googleUid: uid,
      email: request.auth.token.email || "",
      referralCode,
      referredByCode: refCodeInput || null,
      referralCount: 0,
      hasLoggedFirstTrade: false,
      rewardUnlocked: false,
      accessExpiresAt: Date.now() + 30 * DAY_MS,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    tx.set(userRef, profile);
    return profile;
  });
});

// 2. Anti-abuse Referral Qualification: called ONLY when a referred user logs their FIRST trade
exports.qualifyFirstTradeReferral = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in required.");
  const uid = request.auth.uid;
  const userRef = db.collection("users").doc(uid);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) throw new HttpsError("not-found", "User account not initialized.");
    const user = snap.data();
    if (user.hasLoggedFirstTrade) return { status: "already_qualified" };

    tx.update(userRef, { hasLoggedFirstTrade: true });

    if (!user.referredByCode) return { status: "qualified_no_referrer" };

    // Find referrer by referralCode
    const q = await db.collection("users").where("referralCode", "==", user.referredByCode).limit(1).get();
    if (q.empty) return { status: "referrer_not_found" };

    const referrerDoc = q.docs[0];
    if (referrerDoc.id === uid) return { status: "self_referral_blocked" };

    const referrerData = referrerDoc.data();
    const newCount = (referrerData.referralCount || 0) + 1;
    const updates = { referralCount: newCount };

    // Unlock +90 days (3 Months Free) upon reaching 10 qualified referrals
    if (newCount >= 10 && !referrerData.rewardUnlocked) {
      const baseTime = Math.max(Date.now(), referrerData.accessExpiresAt || Date.now());
      updates.accessExpiresAt = baseTime + 90 * DAY_MS;
      updates.rewardUnlocked = true;
    }

    tx.update(referrerDoc.ref, updates);
    tx.set(db.collection("referrals").doc(`${referrerDoc.id}_${uid}`), {
      referrerUid: referrerDoc.id,
      referredUid: uid,
      qualifiedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return { status: "referral_credited", newCount };
  });
});
