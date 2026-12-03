// ====================================================================
// 🛍️ salesdetail.gs - ENGINE MANDIRI + PARSER HIGH-SPEED (ANTI-TIMEOUT)
// ====================================================================

function RawDump_SalesDetail() {
  Logger.log("🚀 [salesdetail] Memulai operasi sedot data kilat...");
  if (!COOKIE_SAKTI) loginCentratireap();

  // 1. Tangkap Filter Tanggal & Toko
  var f = (typeof getGlobalFilter === "function") ? getGlobalFilter() : {};
  var storeId = f.storeId !== undefined ? f.storeId : (typeof STORE_ID !== "undefined" ? STORE_ID : "");
  var startDate = f.startDate || f.tglAwal || f.startdate || (typeof MANUAL_START_DATE !== "undefined" ? MANUAL_START_DATE : (typeof START_DATE !== "undefined" ? START_DATE : ""));
  var endDate = f.endDate || f.tglAkhir || f.enddate || (typeof MANUAL_END_DATE !== "undefined" ? MANUAL_END_DATE : (typeof END_DATE !== "undefined" ? END_DATE : ""));

  Logger.log("📅 Periode target: " + startDate + " s/d " + endDate + " | Toko: " + (storeId || "ALL"));

  var targetUrl = "https://pro.ireappos.com/salesdetail?storeid=" + storeId + "&startdate=" + startDate + "&enddate=" + endDate;

  // 2. Fetch HTML dari iREAP
  var res = UrlFetchApp.fetch(targetUrl, {
    method: "get",
    headers: {
      "User-Agent": HEADERS_TOPENG["User-Agent"],
      "Cookie": COOKIE_SAKTI,
      "Referer": targetUrl
    },
    muteHttpExceptions: true
  });

  if (res.getResponseCode() === 302) {
    Logger.log("⚠️ Sesi habis, login ulang...");
    loginCentratireap();
    return RawDump_SalesDetail();
  }

  var html = res.getContentText();

  // 3. Fast Slicer: Potong langsung ke area <tbody> (Bypass Regex berat)
  var tbodyOpen = html.indexOf("<tbody");
  if (tbodyOpen === -1) {
    Logger.log("⚠️ Area <tbody> tidak ditemukan di salesdetail.");
    return;
  }
  var tbodyStart = html.indexOf(">", tbodyOpen) + 1;
  var tbodyEnd = html.indexOf("</tbody>", tbodyStart);
  if (tbodyEnd === -1) tbodyEnd = html.length;

  var tbodyHtml = html.substring(tbodyStart, tbodyEnd);

  // 4. Pecah Baris dengan Split Ringan
  var rawTrList = tbodyHtml.split(/<\/tr>/i);
  var cleanRows = [];

  for (var i = 0; i < rawTrList.length; i++) {
    var tr = rawTrList[i];
    if (tr.indexOf("<td") === -1) continue;

    var rawTdList = tr.split(/<\/td>/i);
    var rowData = [];

    for (var j = 0; j < rawTdList.length - 1; j++) {
      var td = rawTdList[j];
      var tdContentStart = td.indexOf(">") + 1;
      var text = td.substring(tdContentStart)
                   .replace(/<[^>]+>/g, "")
                   .replace(/&nbsp;/g, " ")
                   .replace(/&#39;/g, "'")
                   .replace(/&quot;/g, '"')
                   .trim();
      rowData.push(text);
    }

    if (rowData.length === 0 || !rowData[0]) continue;

    // Filter baris ringkasan/total
    var rowStr = rowData.join(" ").toLowerCase();
    if (rowStr.indexOf("total idr") !== -1 || rowStr.indexOf("no matching") !== -1) continue;

    // 🎯 SANITASI ANGKA & KUNCI BARCODE NOL DI DEPAN
    // Kolom 4: Item Code
    if (/^0\d+/.test(rowData[4])) {
      rowData[4] = "'" + rowData[4];
    }

    // Kolom Numerik (Index 6 s/d 15: Qty, Price, Sub, Disc, DocDisc, Redeem, NetBeforeTax, Tax, Amount, Cost)
    for (var n = 6; n <= 15; n++) {
      if (rowData[n] !== undefined) {
        var rawVal = rowData[n];
        if (rawVal === "" || rawVal === "-") {
          rowData[n] = 0;
        } else {
          var cleanNum = rawVal.replace(/,/g, "");
          var parsed = parseFloat(cleanNum);
          rowData[n] = isNaN(parsed) ? rawVal : parsed;
        }
      }
    }

    cleanRows.push(rowData);
  }

  // 5. Header Resmi 23 Kolom
  var headersUI = [
    "Store", "Date", "Sales No.", "Line No.", "Item Code", "Item Name", 
    "Qty", "Price IDR", "Sub IDR", "Discount IDR", "Doc.Discount IDR", 
    "Redeem Amount IDR", "NetBeforeTax IDR", "Tax IDR", "Amount IDR", 
    "Cost IDR", "Price Type", "Notes", "User", "Customer", "Category", 
    "Payment", "Reference"
  ];

  // 6. Tulis Massal ke Google Sheets
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("salesdetail") || ss.insertSheet("salesdetail");
  sheet.clear();

  sheet.getRange(1, 1, 1, headersUI.length)
       .setValues([headersUI])
       .setFontWeight("bold")
       .setBackground("#cfe2f3");

  if (cleanRows.length > 0) {
    sheet.getRange(2, 1, cleanRows.length, cleanRows[0].length).setValues(cleanRows);
    Logger.log("✅ SUKSES BESAR! " + cleanRows.length + " baris transaksi mendarat sempurna tanpa timeout!");
  } else {
    Logger.log("⚠️ Tidak ada transaksi yang ditemukan untuk filter ini.");
  }
}
