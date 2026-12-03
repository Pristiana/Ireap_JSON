const FINANCE_YYMM_ID = "PASTE_ID_FINANCE_YYMM_DI_SINI";
const DRY_RUN = true; // 🔒 TRUE = Audit aman. Ubah FALSE kalau baris udah cocok!

const STORE_1_NAME = Object.keys(STORE_ID_MAP).find(k => STORE_ID_MAP[k] === "78191") || "Emba Sembako & Sayur";
const STORE_3_NAME = Object.keys(STORE_ID_MAP).find(k => STORE_ID_MAP[k] === "138696") || "Emba Sembako & Sayur III";

const PUSH_JOBS = [
  { src: "gidetail",                dst: "Pengeluaran",   store: "ALL" },
  { src: "gidetail",                dst: "Pengeluaran 1", store: STORE_1_NAME },
  { src: "gidetail",                dst: "Pengeluaran 3", store: STORE_3_NAME },
  { src: "grdetail",                dst: "Penerimaan",    store: "ALL" },
  { src: "grdetail",                dst: "Penerimaan 1",  store: STORE_1_NAME },
  { src: "grdetail",                dst: "Penerimaan 3",  store: STORE_3_NAME },
  { src: "expense/report/detailci", dst: "Biaya",         store: "ALL" },
  { src: "expense/report/detailci", dst: "Biaya 1",       store: STORE_1_NAME },
  { src: "expense/report/detailci", dst: "Biaya 3",       store: STORE_3_NAME }
];

const LOCKED_COLS = ["koreksi", "note koreksi", "keterangan", "reference"];
const COL_ALIASES = {
  "supplier": ["supplier", "supplier/reason"],
  "qty":      ["qty", "q", "quantity"],
  "uom":      ["uom", "unit", "unit of measure"]
};

function pushToFinanceYYMM() {
  const ssSrc = SpreadsheetApp.getActiveSpreadsheet();
  const ssDst = SpreadsheetApp.openById(FINANCE_YYMM_ID);
  const startNorm = normYMD_(START_DATE);
  const endNorm = normYMD_(END_DATE);
  const cache = {};
  const logs = [];

  PUSH_JOBS.forEach(job => {
    const shDst = ssDst.getSheetByName(job.dst);
    if (!shDst) { logs.push(`❌ [${job.dst}] Sheet nggak ketemu.`); return; }

    if (!cache[job.src]) {
      const shSrc = ssSrc.getSheetByName(job.src);
      if (!shSrc) { logs.push(`❌ [${job.src}] Sheet sumber nggak ketemu.`); return; }
      const raw = shSrc.getDataRange().getValues();
      const headers = raw[0].map(h => String(h).trim().toLowerCase());
      const dateIdx = headers.findIndex(h => h === "date" || h === "tanggal");
      const storeIdx = headers.findIndex(h => h === "store" || h === "toko");

      const filtered = raw.slice(1).filter(r => {
        if (!r.join("").trim()) return false;
        if (dateIdx === -1) return true;
        const d = normYMD_(r[dateIdx]);
        return d && (!startNorm || d >= startNorm) && (!endNorm || d <= endNorm);
      });
      cache[job.src] = { headers, storeIdx, rows: filtered };
    }

    const src = cache[job.src];
    const dstHeaders = shDst.getRange(2, 1, 1, shDst.getLastColumn()).getValues()[0]
      .map(h => String(h).trim().toLowerCase());

    const colMap = [];
    dstHeaders.forEach((dh, i) => {
      if (!dh || LOCKED_COLS.includes(dh)) return;
      const candidates = COL_ALIASES[dh] || [dh];
      const srcIdx = src.headers.findIndex(sh => candidates.includes(sh));
      if (srcIdx !== -1) colMap.push({ dstCol: i + 1, srcCol: srcIdx });
    });

    const rows = src.rows.filter(r =>
      job.store === "ALL" || src.storeIdx === -1 || String(r[src.storeIdx]).trim() === job.store
    );

    logs.push(`✅ ${job.dst}: ${colMap.length} kolom | ${rows.length} baris`);
    if (DRY_RUN) return;

    const clearRows = Math.max(shDst.getLastRow() - 2, 1);
    colMap.forEach(m => {
      shDst.getRange(3, m.dstCol, clearRows, 1).clearContent();
      if (rows.length) {
        shDst.getRange(3, m.dstCol, rows.length, 1).setValues(rows.map(r => [r[m.srcCol]]));
      }
    });

    dstHeaders.forEach((dh, i) => {
      if (LOCKED_COLS.includes(dh) && !shDst.getRange(3, i + 1).getFormula()) {
        shDst.getRange(3, i + 1, clearRows, 1).clearContent();
      }
    });
  });

  const mode = DRY_RUN ? "🧪 DRY RUN" : "🚀 PUSH SELESAI";
  SpreadsheetApp.getUi().alert(`${mode} (${START_DATE} s/d ${END_DATE})\n\n` + logs.join("\n"));
}

function normYMD_(val) {
  if (!val) return "";
  if (val instanceof Date && !isNaN(val)) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  const s = String(val).trim().split(/[\sT]/)[0];
  let m = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return "";
}
