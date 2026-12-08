function appendToSheet(ar) {
  var ss = SpreadsheetApp.openById("1SnjG8pGZHTnr_9wv0wJ9IR71MAfAwbNzm7ywd5CO6aM");
  var SHEET__NAME = ar[0];
  var sheet = ss.getSheetByName(SHEET__NAME);

  // new game -> make its tab (only if missing, existing tabs untouched)
  if (!sheet) {
    if (!/^[a-z0-9]+in$/i.test(SHEET__NAME)) return;
    sheet = ss.insertSheet(SHEET__NAME);
    sheet.appendRow(["Name", "Score", "Extra", "timestamp"]);
  }

  var timeZone = Session.getScriptTimeZone();
  var date = Utilities.formatDate(new Date(), timeZone, "MM-dd-yyyy HH:mm:ss");

  var row = [];
  for (var i = 1; i < ar.length; i++) {
    row.push(decodeURI(ar[i]));
  }
  row.push(date);

  sheet.appendRow(row);
}

function doGet(e) {
  appendToSheet(e.queryString.split("&"));
  return HtmlService.createHtmlOutput("ok");
}
