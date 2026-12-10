/* FinPulse - core engine: SMS regex parser, CSV parser, categorizer, dedup, budget maths.
   Pure functions only (no DOM) so it is easy to explain and test. */
const FPE = (() => {
  const D = FP_DATA;
  const MONTHS = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
  const pad = n => String(n).padStart(2, "0");
  const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const todayISO = () => { const t = new Date(); return iso(t.getFullYear(), t.getMonth() + 1, t.getDate()); };

  /* ---------- Date helper ---------- */
  function parseDate(s) {
    if (!s) return todayISO();
    s = String(s).trim();
    let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);                    // 2026-12-10
    if (m) return iso(+m[1], +m[2], +m[3]);
    m = s.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/);            // 10-12-26 / 10/12/2026
    if (m) { let y = +m[3]; if (y < 100) y += 2000; return iso(y, +m[2], +m[1]); }
    m = s.match(/(\d{1,2})[-\s]?([A-Za-z]{3})[a-z]*[-\s]?(\d{2,4})/);  // 10Dec26 / 10-Dec-2026
    if (m) { let y = +m[3]; if (y < 100) y += 2000; const mi = MONTHS.indexOf(m[2].toLowerCase()); if (mi >= 0) return iso(y, mi + 1, +m[1]); }
    return todayISO();
  }

  /* ---------- Merchant cleaning ---------- */
  const VPA_RE = /([a-z0-9._-]{2,}@[a-z]{2,})/i;
  function cleanMerchant(desc) {
    desc = String(desc || "").trim();
    const v = desc.match(VPA_RE);
    if (v) return v[1].toLowerCase();
    const parts = desc.split("/").map(p => p.trim()).filter(Boolean)
      .filter(p => !/^(upi|neft|imps|rtgs|pos|ach|dr|cr|\d+)$/i.test(p));
    return (parts[0] || desc).replace(/\s+/g, " ").slice(0, 40);
  }

  /* ---------- Stage 1a: SMS regex parser ---------- */
  function parseSMS(text) {
    text = String(text || "");
    const amt = text.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i) || text.match(/(?:debited|credited)\s+(?:by|for|with)?\s*([\d,]+(?:\.\d{1,2})?)/i);
    if (!amt) return null;
    const amount = parseFloat(amt[1].replace(/,/g, ""));
    if (!(amount > 0)) return null;

    let type = null;
    if (/\b(debited|debit|sent|paid|spent|withdrawn|purchase)\b/i.test(text)) type = "debit";
    if (/\b(credited|credit|received|deposited)\b/i.test(text) && !/\bdebited\b/i.test(text)) type = "credit";
    if (!type) return null;

    const u = text.match(/(?:utr|ref(?:erence)?(?:\s*no\.?)?|refno|rrn|upi)[\s:.#-]*([0-9]{12})\b/i) || text.match(/\b(\d{12})\b/);
    const utr = u ? u[1] : "";

    let merchant = "";
    const vpa = text.match(VPA_RE);
    if (vpa) merchant = vpa[1].toLowerCase();
    else {
      const sc = text.match(/;\s*([A-Za-z0-9 &.'-]{2,30}?)\s+(?:credited|debited)/i);
      const to = text.match(/(?:trf to|transfer to|paid to|sent to|\bto|\bat)\s+([A-Za-z][A-Za-z0-9 &.'-]{1,30}?)(?=\s+(?:refno|ref|on|upi|via|using)\b|[.;,]|$)/i);
      merchant = (sc && sc[1]) || (to && to[1]) || "UNKNOWN";
      merchant = merchant.trim().toUpperCase();
    }
    return { date: parseDate((text.match(/on\s+(?:date\s+)?([0-9A-Za-z\-\/]{6,11})/i) || [])[1]), merchant, utr, amount, type, source: "SMS Regex" };
  }

  /* ---------- Stage 1b: quote-aware CSV parser ---------- */
  function splitCSV(text) {
    const rows = []; let row = [], cur = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') q = false;
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cur); cur = ""; if (row.some(x => x.trim())) rows.push(row); row = [];
      } else cur += c;
    }
    row.push(cur); if (row.some(x => x.trim())) rows.push(row);
    return rows;
  }
  function parseCSV(text) {
    const rows = splitCSV(text);
    if (rows.length < 2) return [];
    const head = rows[0].map(h => h.trim().toLowerCase());
    const find = (...names) => head.findIndex(h => names.some(n => h.includes(n)));
    const iD = find("date"), iDesc = find("description", "narration", "particular", "details"),
          iU = find("utr", "ref", "chq"), iDr = find("debit", "withdraw"), iCr = find("credit", "deposit");
    if (iD < 0 || iDesc < 0 || (iDr < 0 && iCr < 0)) return [];
    const num = v => parseFloat(String(v || "").replace(/[^0-9.]/g, "")) || 0;
    const out = [];
    for (const r of rows.slice(1)) {
      const dr = iDr >= 0 ? num(r[iDr]) : 0, cr = iCr >= 0 ? num(r[iCr]) : 0;
      if (!dr && !cr) continue;
      const u = String(iU >= 0 ? r[iU] : "").replace(/\D/g, "");
      out.push({ date: parseDate(r[iD]), merchant: cleanMerchant(r[iDesc]), raw: r[iDesc], utr: u.length === 12 ? u : "",
                 amount: dr || cr, type: dr ? "debit" : "credit", source: "Bank CSV" });
    }
    return out;
  }

  /* ---------- Stage 3: three-tier categorizer ---------- */
  function categorize(tx, rules) {
    const key = (tx.merchant || "").toLowerCase();
    const hay = `${key} ${(tx.raw || "").toLowerCase()}`;
    // Tier 1: user-learned rules (highest priority)
    if (rules && rules[key]) return rules[key];
    // Tier 2: merchant keyword dictionary
    for (const [cat, words] of Object.entries(D.KEYWORDS))
      if (words.some(w => hay.includes(w))) return cat;
    // Tier 3: self-transfer isolation, income, P2P and fallback
    if (/\b(self|own account|own a\/c|own acct)\b/i.test(hay)) return "Self-Transfer";
    if (tx.type === "credit") return "Income";
    if (VPA_RE.test(key)) return "P2P & Transfers";
    return "Shopping";
  }

  /* ---------- Stage 2: UTR deduplication ---------- */
  const dedupKey = t => t.utr ? `utr:${t.utr}` : `cmp:${t.date}|${t.amount}|${(t.merchant || "").toLowerCase()}`;
  function ingest(existing, incoming, rules) {
    const seen = new Set(existing.map(dedupKey));
    const added = [], dupes = [];
    for (const t of incoming) {
      const k = dedupKey(t);
      if (seen.has(k)) { dupes.push(t); continue; }
      seen.add(k);
      t.category = categorize(t, rules);
      t.id = "tx_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      added.push(t);
    }
    return { added, dupes };
  }

  /* ---------- Rule learning ---------- */
  function learnRule(txs, rules, txId, category) {
    const tx = txs.find(t => t.id === txId); if (!tx) return 0;
    const key = tx.merchant.toLowerCase();
    rules[key] = category;
    let n = 0;
    txs.forEach(t => { if (t.merchant.toLowerCase() === key && t.category !== category) { t.category = category; n++; } });
    return n;
  }

  /* ---------- Stage 4: budget telemetry ---------- */
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
  function stats(txs, budgets, allowance, now = new Date()) {
    let ref = now;
    if (txs.length) { const last = txs.map(t => t.date).sort().pop(); ref = new Date(+last.slice(0, 4), +last.slice(5, 7) - 1, +last.slice(8, 10)); }
    const y = ref.getFullYear(), m = ref.getMonth() + 1, dim = daysInMonth(y, m);
    const isCurrent = now.getFullYear() === y && now.getMonth() + 1 === m;
    const elapsed = isCurrent ? now.getDate() : dim, remaining = Math.max(1, dim - elapsed + (isCurrent ? 0 : 0));
    const prefix = `${y}-${pad(m)}`;
    const month = txs.filter(t => t.date.startsWith(prefix));
    const isOut = t => t.type === "debit" && t.category !== "Self-Transfer";
    const outflow = month.filter(isOut).reduce((s, t) => s + t.amount, 0);
    const selfT = month.filter(t => t.category === "Self-Transfer").reduce((s, t) => s + t.amount, 0);
    const inflow = month.filter(t => t.type === "credit" && t.category !== "Self-Transfer").reduce((s, t) => s + t.amount, 0);
    const byCat = {}, byDay = Array(dim).fill(0);
    month.filter(isOut).forEach(t => { byCat[t.category] = (byCat[t.category] || 0) + t.amount; byDay[+t.date.slice(8, 10) - 1] += t.amount; });
    const safe = Math.max(0, allowance - outflow);
    const daysLeft = Math.max(0, dim - elapsed);
    const burn = outflow / Math.max(1, elapsed);
    const planned = allowance / dim;
    const alerts = [];
    D.BUDGET_CATS.forEach(c => {
      const cap = budgets[c] || 0, spent = byCat[c] || 0; if (!cap) return;
      const util = spent / cap * 100, pace = spent / (cap * elapsed / dim);
      if ((util >= 65 && elapsed <= 10) || (pace > 1.25 && util >= 50) || util >= 100)
        alerts.push({ cat: c, util: Math.round(util), left: Math.max(0, cap - spent), elapsed });
    });
    return { y, m, dim, elapsed, daysLeft, outflow, selfT, inflow, byCat, byDay, safe, burn,
             velocity: burn / planned, safePerDay: daysLeft ? safe / daysLeft : safe, net: inflow - outflow, alerts };
  }

  return { parseSMS, parseCSV, categorize, ingest, learnRule, stats, parseDate, cleanMerchant, todayISO, iso };
})();
if (typeof module !== "undefined") module.exports = FPE;
