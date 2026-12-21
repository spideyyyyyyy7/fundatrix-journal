export function parseTradesCSV(csvText) {
  const lines = csvText.trim().split(/\r?\n/).slice(1);
  return lines.map((line, i) => {
    const [date, symbol, account, session, setup, side, r, pnl] = line.split(",").map(s => (s || "").trim());
    return { id: Date.now() + i, date, symbol, account, session, setup, side, r: parseFloat(r) || 0, pnl: parseFloat(pnl) || 0 };
  }).filter(t => t.symbol && !Number.isNaN(t.pnl));
}
