// ====================================================================
// ⚙️ 1. GLOBAL VARIABLE KONTROL PUSAT (SMART AUTO-PILOT)
// ====================================================================
var PILIH_TOKO = "ALL";

var STORE_ID_MAP = {
  "ALL": "",
  "Emba Sembako & Sayur": "78191",
  "Emba Sembako & Sayur III": "138696",
  "EMBA_1": "78191",
  "EMBA_3": "138696"
};

// ====================================================================
// 📅 2. SMART AUTO-DATE DETECTOR (TAB CONFIG -> MANUAL -> AUTO M-1)
// ====================================================================
var MANUAL_START_DATE = "";
var MANUAL_END_DATE   = "";

function bacaTanggalTabConfig_() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss ? ss.getSheetByName("Config") : null;
    if (!sheet) return { start: "", end: "" };

    var formatAman = function(val) {
      if (!val) return "";
      if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val)) {
        return Utilities.formatDate(val, "Asia/Jakarta", "yyyy/MM/dd");
      }
      return String(val).trim().replace(/-/g, "/");
    };

    return {
      start: formatAman(sheet.getRange("B2").getValue()),
      end:   formatAman(sheet.getRange("B3").getValue())
    };
  } catch (e) {
    return { start: "", end: "" };
  }
}

function getAutoMonthRange() {
  var now = new Date();
  var firstDayPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  var lastDayPrev  = new Date(now.getFullYear(), now.getMonth(), 0);

  var formatYMD = function(d) {
    var yyyy = d.getFullYear();
    var mm = ("0" + (d.getMonth() + 1)).slice(-2);
    var dd = ("0" + d.getDate()).slice(-2);
    return yyyy + "/" + mm + "/" + dd;
  };

  return {
    start: formatYMD(firstDayPrev),
    end:   formatYMD(lastDayPrev)
  };
}

var cfgRange   = bacaTanggalTabConfig_();
var autoRange  = getAutoMonthRange();

var START_DATE = cfgRange.start || (MANUAL_START_DATE && MANUAL_START_DATE.trim()) || autoRange.start;
var END_DATE   = cfgRange.end   || (MANUAL_END_DATE && MANUAL_END_DATE.trim())     || autoRange.end;

Logger.log("🚀 Rentang Tanggal Aktif: " + START_DATE + " s/d " + END_DATE);
