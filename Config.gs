// 📅 BACA TANGGAL SCRAPE DARI TAB 'Config' (AMAN DARI BUG TIMEZONE UTC)
function getTanggalConfig() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Config");
  if (!sheet) throw new Error("❌ Tab 'Config' belum ada! Bikin tab bernama 'Config' dulu.");

  var formatAman = function(val, label) {
    if (!val) throw new Error("❌ Nilai " + label + " di tab Config masih kosong!");
    if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val)) {
      return Utilities.formatDate(val, "Asia/Jakarta", "yyyy/MM/dd");
    }
    return String(val).trim().replace(/-/g, "/");
  };

  var startStr = formatAman(sheet.getRange("B2").getValue(), "START_DATE (B2)");
  var endStr   = formatAman(sheet.getRange("B3").getValue(), "END_DATE (B3)");

  return { start: startStr, end: endStr };
}

// 🛠️ OPSIONAL: AUTO-FORMAT TAB 'Config' JADI TEKS POLOS BIAR NGGAK BERUBAH FORMAT
function setupTabConfig() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Config") || ss.insertSheet("Config");
  sheet.getRange("A1:B3").setValues([
    ["PARAMETER", "VALUE"],
    ["START_DATE", "2026/11/11"],
    ["END_DATE", "2026/12/11"]
  ]);
  sheet.getRange("A1:B1").setFontWeight("bold").setBackground("#e8eaed");
  sheet.getRange("B2:B3").setNumberFormat("@");
  sheet.autoResizeColumns(1, 2);
}
