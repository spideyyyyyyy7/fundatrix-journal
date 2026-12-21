// Stores & loads the user's private trades.json inside their OWN Google Drive hidden appDataFolder
const DRIVE_FILES_API = "https://www.googleapis.com/drive/v3/files";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";
const JOURNAL_FILENAME = "fundatrix-journal-trades.json";

export async function findJournalFileId(accessToken) {
  const q = encodeURIComponent(`name='${JOURNAL_FILENAME}' and 'appDataFolder' in parents and trashed=false`);
  const res = await fetch(`${DRIVE_FILES_API}?spaces=appDataFolder&q=${q}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const data = await res.json();
  return data.files?.[0]?.id || null;
}

export async function loadTradesFromDrive(accessToken) {
  const fileId = await findJournalFileId(accessToken);
  if (!fileId) return [];
  const res = await fetch(`${DRIVE_FILES_API}/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const json = await res.json();
  return Array.isArray(json.trades) ? json.trades : [];
}

export async function saveTradesToDrive(accessToken, trades) {
  const fileId = await findJournalFileId(accessToken);
  const metadata = { name: JOURNAL_FILENAME, parents: fileId ? undefined : ["appDataFolder"] };
  const payload = JSON.stringify({ app: "Fundatrix Journal", updatedAt: new Date().toISOString(), trades });
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("file", new Blob([payload], { type: "application/json" }));

  const url = fileId
    ? `${DRIVE_UPLOAD_API}/${fileId}?uploadType=multipart`
    : `${DRIVE_UPLOAD_API}?uploadType=multipart`;
  const res = await fetch(url, {
    method: fileId ? "PATCH" : "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form
  });
  return res.json();
}
