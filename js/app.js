/* FinPulse - UI + state. All data lives in browser localStorage (no server). */
(() => {
  const D = FP_DATA, E = FPE, KEY = "finpulse_v1";
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");
  let charts = [];
  let S = { user: null, txs: [], rules: {}, budgets: { ...D.DEFAULT_BUDGETS }, allowance: D.DEFAULT_ALLOWANCE,
            tab: "overview", chartMode: "burn", importView: "split", f: { type: "all", cat: "all", q: "" } };

  /* ---------- storage ---------- */
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ user: S.user, txs: S.txs, rules: S.rules, budgets: S.budgets, allowance: S.allowance })); } catch (e) {} }
  function load() { try { const j = JSON.parse(localStorage.getItem(KEY) || "null"); if (j) Object.assign(S, j); } catch (e) {} }
  function toast(msg, err) {
    const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg;
    $("#toast").appendChild(t); setTimeout(() => t.remove(), 4500);
  }
  function demoTxs() {
    const now = new Date(), last = Math.min(now.getDate(), 9);
    return D.DEMO.map((d, i) => {
      const t = { id: "demo" + i, date: E.iso(now.getFullYear(), now.getMonth() + 1, Math.min(d[0], last)), merchant: d[1], utr: d[2], amount: d[3], type: d[4], source: d[5] };
      t.category = E.categorize(t, S.rules); return t;
    });
  }

  /* ---------- login ---------- */
  function enter(user, withDemo) {
    S.user = user;
    if (withDemo) { S.rules = {}; S.budgets = { ...D.DEFAULT_BUDGETS }; S.allowance = D.DEFAULT_ALLOWANCE; S.txs = demoTxs(); }
    save(); showApp();
  }
  function showApp() {
    $("#login").classList.add("hidden"); $("#app").classList.remove("hidden");
    $("#userLbl").textContent = S.user.name.toUpperCase() + (S.user.demo ? " (DEMO)" : ""); render();
  }
  let otp = "";
  $("#tabOtp").onclick = () => { $("#otpBox").classList.remove("hidden"); $("#googleBox").classList.add("hidden"); $("#tabOtp").classList.add("seg-on"); $("#tabGoogle").classList.remove("seg-on"); };
  $("#tabGoogle").onclick = () => { $("#googleBox").classList.remove("hidden"); $("#otpBox").classList.add("hidden"); $("#tabGoogle").classList.add("seg-on"); $("#tabOtp").classList.remove("seg-on"); };
  $("#otpBtn").onclick = () => {
    const m = $("#mobile").value.replace(/\D/g, "");
    if (!otp) {
      if (!/^[6-9]\d{9}$/.test(m)) return toast("Enter a valid 10-digit Indian mobile number.", true);
      otp = String(1000 + Math.floor(Math.random() * 9000)); $("#otpIn").classList.remove("hidden");
      $("#otpBtn").textContent = "VERIFY OTP →"; toast("Demo OTP (simulated): " + otp);
    } else if ($("#otpIn").value === otp) { otp = ""; enter({ name: "+91 " + m.slice(0, 5) + "xxxxx", demo: false }, false); if (!S.txs.length) { /* new user starts empty */ } }
    else toast("Wrong OTP, try again.", true);
  };
  $("#gBtn").onclick = () => { const g = $("#gmail").value.trim(); if (!/^\S+@\S+\.\S+$/.test(g)) return toast("Enter a valid email.", true); enter({ name: g.split("@")[0], demo: false }, false); };
  $("#demoBtn").onclick = () => enter({ name: "Arjun", demo: true }, true);
  $("#logoutBtn").onclick = () => { S.user = null; save(); $("#app").classList.add("hidden"); $("#login").classList.remove("hidden"); };
  $("#resetBtn").onclick = () => { if (S.user && S.user.demo) { S.txs = demoTxs(); S.rules = {}; save(); render(); toast("Demo data reset."); } else if (confirm("Delete ALL your local transactions?")) { S.txs = []; S.rules = {}; save(); render(); } };

  /* ---------- navigation ---------- */
  document.querySelectorAll("#nav .navbtn").forEach(b => b.onclick = () => go(b.dataset.tab));
  function go(tab) { S.tab = tab; render(); window.scrollTo({ top: 0 }); }

  /* ---------- limits modal ---------- */
  $("#limitsBtn").onclick = () => {
    $("#mBody").innerHTML = `<div class="flex items-center justify-between card p-2 px-3"><span class="text-sm">Overall Monthly Allowance (₹)</span><input id="cap_all" type="number" min="0" class="inp w-24 text-right" value="${S.allowance}"></div>` +
      D.BUDGET_CATS.map((c, i) => `<div class="flex items-center justify-between px-3"><span class="text-sm">${D.CATS[c].icon} ${c}</span><input data-c="${i}" type="number" min="0" class="inp w-24 text-right cap" value="${S.budgets[c] || 0}"></div>`).join("");
    $("#modal").classList.remove("hidden");
  };
  const closeM = () => $("#modal").classList.add("hidden");
  $("#mClose").onclick = $("#mCancel").onclick = closeM;
  $("#mSave").onclick = () => {
    S.allowance = Math.max(0, +$("#cap_all").value || 0);
    document.querySelectorAll(".cap").forEach(i => S.budgets[D.BUDGET_CATS[+i.dataset.c]] = Math.max(0, +i.value || 0));
    save(); closeM(); render(); toast("Limits saved.");
  };

  /* ---------- render ---------- */
  function render() {
    if (!S.user) return;
    charts.forEach(c => c.destroy()); charts = [];
    document.querySelectorAll("#nav .navbtn").forEach(b => b.classList.toggle("on", b.dataset.tab === S.tab));
    $("#cnt").textContent = S.txs.length;
    const st = E.stats(S.txs, S.budgets, S.allowance);
    $("#monthChip").textContent = `${["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"][st.m - 1]} ${st.y} · DAY ${String(st.elapsed).padStart(2, "0")}/${st.dim}`;
    ({ overview: vOverview, budgets: vBudgets, import: vImport, receipts: vReceipts })[S.tab](st);
  }

  function vOverview(st) {
    const pct = S.allowance ? Math.min(100, st.outflow / S.allowance * 100) : 0;
    const alerts = st.alerts.sort((a, b) => b.util - a.util).slice(0, 4);
    const hot = st.velocity > 1.25 ? "HIGH VELOCITY" : "ON TRACK";
    $("#view").innerHTML = `
    <div class="grid lg:grid-cols-3 gap-4 mb-4">
      <div class="card p-5 lg:col-span-1">
        <div class="flex justify-between text-[10px]"><span class="chip">MONTHLY FUEL TANK</span><b class="${st.velocity > 1.25 ? "text-orange-400" : "text-emerald-400"}">${hot}</b></div>
        <div class="kpi-l mt-4">SAFE-TO-SPEND REMAINING</div>
        <div class="text-5xl font-bold my-1">${inr(st.safe)}</div>
        <div class="text-xs text-slate-400">of ${inr(S.allowance)} monthly allowance · ${st.daysLeft} days left</div>
        <div class="bar mt-6"><i style="width:${pct}%;background:linear-gradient(90deg,#22e6a0,#facc15,#ef4444)"></i></div>
        <div class="flex justify-between text-[10px] text-slate-400 mt-1 mono"><span>SPENT: ${inr(st.outflow)} (${Math.round(pct)}%)</span><span>SAFE/DAY: ${inr(st.safePerDay)}</span></div>
      </div>
      <div class="lg:col-span-2 grid gap-4">
        <div class="grid sm:grid-cols-3 gap-4">
          <div class="card p-4"><div class="kpi-l">TOTAL OUTFLOW</div><div class="text-2xl font-bold">${inr(st.outflow)}</div><div class="text-[10px] text-slate-400">${inr(st.selfT)} self-trf ignored</div></div>
          <div class="card p-4"><div class="kpi-l">DAILY BURN RATE</div><div class="text-2xl font-bold text-orange-400">${inr(st.burn)}/d</div><div class="text-[10px] text-orange-300">${st.velocity.toFixed(2)}x VELOCITY</div></div>
          <div class="card p-4"><div class="kpi-l">NET SAVED</div><div class="text-2xl font-bold text-emerald-400">${inr(st.net)}</div><div class="text-[10px] text-slate-400">inflow ${inr(st.inflow)}</div></div>
        </div>
        <div class="card p-4"><div class="flex justify-between mb-2"><div class="kpi-l text-orange-400">OVERSPENDING &amp; VELOCITY RADAR</div>
          <button class="btn-primary !py-1 !px-2 !text-[10px]" data-go="import">+ ADD SMS / CSV</button></div>
          <div class="space-y-2">${alerts.length ? alerts.map(a => `<div class="alert">${D.CATS[a.cat].icon} ${esc(a.cat)} ${a.util}% used in first ${a.elapsed} days (${inr(a.left)} remaining).</div>`).join("") : '<div class="text-xs text-emerald-400">✔ No overspending alerts. You are on track.</div>'}</div></div>
      </div>
    </div>
    <div class="grid md:grid-cols-3 gap-4">
      ${[["01 // HEALTH & CHARTS","Category Limits & Burn Charts","Inspect category bars and daily spending spikes","budgets"],["02 // DATA INGESTION","Upload CSV or Paste Bank SMS","Parse statements or test live HDFC/SBI/ICICI regex","import"],["03 // RECEIPT LEDGER","All UPI Receipts & Rules","Search transactions and train custom merchant rules","receipts"]]
        .map(c => `<button data-go="${c[3]}" class="card p-4 text-left hover:border-orange-500"><div class="text-[10px] text-orange-400 mono">${c[0]}</div><div class="font-bold mt-1">${c[1]}</div><div class="text-xs text-slate-400">${c[2]}</div></button>`).join("")}
    </div>`;
    document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
  }

  function vBudgets(st) {
    $("#view").innerHTML = `
    <div class="grid lg:grid-cols-2 gap-4">
      <div class="card p-5"><div class="flex justify-between mb-1"><div><div class="font-bold">Category Budget Health Bars</div><div class="text-xs text-slate-400">Click any category bar to inspect its receipts</div></div>
        <button id="editCaps" class="pill">EDIT CAPS</button></div>
        <div class="space-y-3 mt-4">${D.BUDGET_CATS.map(c => {
          const sp = st.byCat[c] || 0, cap = S.budgets[c] || 0, p = cap ? sp / cap * 100 : 0;
          return `<button data-cat="${esc(c)}" class="tx w-full text-left"><div class="flex justify-between text-xs mb-1"><span>${D.CATS[c].icon} ${c}</span><span class="mono">${inr(sp)} / ${inr(cap)} (${Math.round(p)}%)</span></div>
            <div class="bar"><i style="width:${Math.min(100, p)}%;background:${p >= 100 ? "#ef4444" : D.CATS[c].color}"></i></div></button>`;
        }).join("")}</div></div>
      <div class="card p-5"><div class="flex justify-between mb-3"><div><div class="font-bold">Spending Telemetry</div><div class="text-xs text-slate-400">Switch between daily burn spikes &amp; category share</div></div>
        <div class="flex gap-1"><button data-m="burn" class="seg ${S.chartMode === "burn" ? "seg-on" : ""}">DAILY BURN</button><button data-m="mix" class="seg ${S.chartMode === "mix" ? "seg-on" : ""}">CATEGORY MIX</button></div></div>
        <div style="height:340px"><canvas id="ch"></canvas></div></div>
    </div>`;
    $("#editCaps").onclick = () => $("#limitsBtn").click();
    document.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => { S.f = { type: "all", cat: b.dataset.cat, q: "" }; go("receipts"); });
    document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { S.chartMode = b.dataset.m; render(); });
    Chart.defaults.color = "#94a3b8";
    const ctx = $("#ch");
    if (S.chartMode === "burn") {
      const days = Array.from({ length: st.elapsed }, (_, i) => i + 1);
      charts.push(new Chart(ctx, { type: "bar", data: { labels: days, datasets: [{ label: "₹ spent", data: days.map(d => st.byDay[d - 1]), backgroundColor: "#f97316", borderRadius: 4 }] },
        options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { grid: { color: "#23284a" } }, x: { grid: { display: false } } } } }));
    } else {
      const cats = Object.keys(st.byCat);
      charts.push(new Chart(ctx, { type: "doughnut", data: { labels: cats, datasets: [{ data: cats.map(c => st.byCat[c]), backgroundColor: cats.map(c => D.CATS[c].color), borderColor: "#11142a" }] },
        options: { maintainAspectRatio: false, cutout: "55%", plugins: { legend: { position: "right", labels: { boxWidth: 10 } } } } }));
    }
  }

  function vImport() {
    const v = S.importView, showCsv = v !== "sms", showSms = v !== "csv";
    $("#view").innerHTML = `
    <div class="card p-5"><div class="flex flex-wrap justify-between gap-2 mb-4"><div><div class="font-bold text-lg">Data Ingestion &amp; Regex Extraction Deck</div>
      <div class="text-xs text-slate-400">100% browser-local parsing with automatic 12-digit UTR deduplication.</div></div>
      <div class="flex gap-1">${[["split", "SPLIT VIEW"], ["csv", "CSV STATEMENT"], ["sms", "SMS REGEX TESTER"]].map(x => `<button data-v="${x[0]}" class="seg ${v === x[0] ? "seg-on" : ""}">${x[1]}</button>`).join("")}</div></div>
    <div class="grid ${v === "split" ? "md:grid-cols-2" : ""} gap-4">
      ${showCsv ? `<div class="card p-4"><div class="flex justify-between text-[10px] mono mb-2"><span class="text-emerald-400">01 // BANK CSV STATEMENT</span><span class="chip chip-g">DEDUPE ON</span></div>
        <label id="drop" class="drop h-44 flex flex-col items-center justify-center cursor-pointer text-center"><div class="chip chip-g text-lg">CSV</div>
          <div class="text-sm font-bold mt-2">Drop your bank/UPI CSV file here or click to browse</div><div class="text-[10px] text-slate-400 mono">Columns: Date, Description, UTR, Debit, Credit</div>
          <input id="file" type="file" accept=".csv,text/csv" class="hidden"></label>
        <div class="flex justify-between items-center mt-3 text-xs text-slate-400">Test duplicate UTR blocking with sample file: <button id="dlCsv" class="btn-green !py-1 !px-3">DOWNLOAD SAMPLE CSV</button></div></div>` : ""}
      ${showSms ? `<div class="card p-4"><div class="flex justify-between text-[10px] mono mb-2"><span class="text-orange-400">02 // LIVE SMS REGEX PARSER</span>
          <span class="flex gap-1">${Object.keys(D.SMS_PRESETS).map(k => `<button data-p="${k}" class="chip chip-g">${k}</button>`).join("")}</span></div>
        <textarea id="sms" rows="4" class="inp w-full" placeholder="Paste any Indian bank UPI/card SMS here..."></textarea>
        <div class="grid grid-cols-4 gap-2 my-3 text-[10px]">${["AMOUNT", "TYPE", "MERCHANT", "AUTO-TAG"].map((l, i) => `<div class="tx"><div class="text-slate-400">${l}</div><div id="pv${i}" class="font-bold truncate">–</div></div>`).join("")}</div>
        <button id="inject" class="btn-primary w-full">⚡ PARSE SMS &amp; INJECT TO LEDGER</button></div>` : ""}
    </div></div>`;
    document.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { S.importView = b.dataset.v; render(); });
    if (showCsv) {
      const doFile = f => { if (!f) return; const r = new FileReader(); r.onload = () => importCSV(String(r.result)); r.readAsText(f); };
      $("#file").onchange = e => doFile(e.target.files[0]);
      const dz = $("#drop"); ["dragover", "dragenter"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add("over"); }));
      ["dragleave", "drop"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove("over"); }));
      dz.addEventListener("drop", e => doFile(e.dataTransfer.files[0]));
      $("#dlCsv").onclick = downloadSample;
    }
    if (showSms) {
      const prev = () => {
        const r = E.parseSMS($("#sms").value), set = (i, t) => $("#pv" + i).textContent = t;
        if (!r) { [0, 1, 2, 3].forEach(i => set(i, "–")); return; }
        set(0, inr(r.amount)); set(1, r.type.toUpperCase()); set(2, r.merchant); set(3, E.categorize(r, S.rules));
      };
      $("#sms").oninput = prev;
      document.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { $("#sms").value = D.SMS_PRESETS[b.dataset.p]; prev(); });
      $("#inject").onclick = () => {
        const txt = $("#sms").value, r = E.parseSMS(txt);
        if (!r) return toast("Could not detect valid INR amount in SMS text.", true);
        commit([r], "SMS");
        const box = $("#sms"); if (box) { box.value = txt; box.oninput(); }   // keep text so you can click again to see duplicate blocking
      };
    }
  }
  function commit(list, label) {
    const { added, dupes } = E.ingest(S.txs, list, S.rules);
    S.txs.push(...added); save(); render();
    if (added.length) toast(`${label}: ${added.length} added` + (dupes.length ? `, ${dupes.length} duplicate(s) blocked.` : "."));
    else toast(`${label}: duplicate UTR blocked – nothing added.`, true);
  }
  function importCSV(text) {
    const rows = E.parseCSV(text);
    if (!rows.length) return toast("Could not read CSV. Need columns: Date, Description, UTR, Debit, Credit.", true);
    commit(rows, "CSV");
  }
  function sampleCSV() {
    const d = new Date(), ymd = n => E.iso(d.getFullYear(), d.getMonth() + 1, Math.max(1, Math.min(n, d.getDate())));
    return ["Date,Description,UTR,Debit,Credit",
      `${ymd(8)},UPI/ZOMATO/zomato@hdfcbank,634501000001,420,`, `${ymd(8)},UPI/BLINKIT,634501000002,265,`,
      `${ymd(9)},UPI/NAMMA YATRI,634501000003,95,`, `${ymd(9)},UPI/NAMMA YATRI,634501000003,95,`,
      `${ymd(9)},NEFT SELF TRANSFER OWN ACCOUNT,634501000004,5000,`, `${ymd(10)},UPI/ALLOWANCE FROM PARENTS,634501000005,,10000`].join("\n");
  }
  function downloadSample() {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([sampleCSV()], { type: "text/csv" })); a.download = "finpulse_sample_statement.csv"; a.click();
  }

  function vReceipts() {
    const { type, cat, q } = S.f;
    const list = S.txs.filter(t => (type === "all" || t.type === (type === "debits" ? "debit" : "credit")) && (cat === "all" || t.category === cat) &&
      (!q || (t.merchant + t.utr).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.date.localeCompare(a.date));
    $("#view").innerHTML = `
    <div class="card p-5"><div class="flex flex-wrap justify-between gap-3 mb-4"><div><div class="font-bold text-lg">All UPI &amp; Bank Receipts</div>
      <div class="text-xs text-slate-400">Change any category pill to teach FinPulse a permanent merchant rule.</div></div>
      <div class="flex flex-wrap gap-2 items-center">${["all", "debits", "credits"].map(x => `<button data-t="${x}" class="seg ${type === x ? "seg-on" : ""}">${x.toUpperCase()}</button>`).join("")}
        <select id="fcat" class="sel"><option value="all">ALL CATEGORIES</option>${Object.keys(D.CATS).map(c => `<option ${cat === c ? "selected" : ""}>${c}</option>`).join("")}</select>
        <input id="fq" class="inp !py-1 !text-xs" placeholder="Search merchant, VPA, UTR..." value="${esc(q)}"></div></div>
      <div class="grid md:grid-cols-2 gap-3">${list.length ? list.map(t => `
        <div class="tx"><div class="flex justify-between"><div class="min-w-0"><div class="font-bold text-sm truncate">${esc(t.merchant)}</div>
          <div class="text-[10px] text-slate-400 mono">${t.date} · ${t.utr ? "UTR" + t.utr : "no UTR"}</div></div>
          <div class="font-bold ${t.type === "credit" ? "text-emerald-400" : ""}">${t.type === "credit" ? "+" : "-"}${inr(t.amount)}</div></div>
          <div class="flex justify-between items-center mt-2"><span class="chip">${t.source}</span>
          <select class="sel rs" data-id="${t.id}">${Object.keys(D.CATS).map(c => `<option ${t.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div></div>`).join("")
        : '<div class="text-sm text-slate-400 p-6">No transactions match. Try Import CSV / SMS.</div>'}</div></div>`;
    document.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { S.f.type = b.dataset.t; render(); });
    $("#fcat").onchange = e => { S.f.cat = e.target.value; render(); };
    $("#fq").oninput = e => { S.f.q = e.target.value; const p = e.target.selectionStart; render(); const n = $("#fq"); n.focus(); n.setSelectionRange(p, p); };
    document.querySelectorAll(".rs").forEach(s => s.onchange = () => {
      const n = E.learnRule(S.txs, S.rules, s.dataset.id, s.value);
      const t = S.txs.find(x => x.id === s.dataset.id); if (t) t.category = s.value;
      save(); render(); toast(`Rule learned: "${t.merchant}" → ${s.value}. ${n} other record(s) updated.`);
    });
  }

  /* ---------- boot ---------- */
  load();
  if (S.user) showApp();
})();
