/**
 * Google Apps Script for Irya's First Birthday RSVP
 * Attached to Spreadsheet ID: 118k1BoFsOnegm4g6cHtAO6F6hHwTA_PoJxxMu5UEB9U
 *
 * Setup Instructions:
 * 1. Open your Google Sheet: https://docs.google.com/spreadsheets/d/118k1BoFsOnegm4g6cHtAO6F6hHwTA_PoJxxMu5UEB9U/edit
 * 2. Click Extensions -> Apps Script.
 * 3. Replace any existing code in Code.gs with this entire file and save.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 * 5. Set "Execute as": Me (your Google account).
 * 6. Set "Who has access": Anyone.
 * 7. Click Deploy, authorize the script, and copy the resulting Web App URL.
 * 8. Paste that Web App URL into src/config/rsvpConfig.ts in your Next.js project.
 */

var SPREADSHEET_ID = "118k1BoFsOnegm4g6cHtAO6F6hHwTA_PoJxxMu5UEB9U";
var SHEET_NAME = "RSVPs";
var HEADERS = [
  "Timestamp",
  "Guest Name",
  "RSVP Status",
  "Number of Adults",
  "Number of Children",
  "Additional Note"
];

function getOrCreateRsvpSheet_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#e8efe9");
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var payload = {};
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    }

    var guestName = String(payload.guestName || "").trim();
    var attending = String(payload.attending || "").trim();
    var isAttending = attending === "Yes, we'll be there!";

    if (!guestName) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: "Guest name is required." })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (attending !== "Yes, we'll be there!" && attending !== "Sorry, can't make it") {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: "Invalid RSVP status." })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    var adults = isAttending ? Math.max(0, parseInt(payload.adults, 10) || 0) : 0;
    var children = isAttending ? Math.max(0, parseInt(payload.children, 10) || 0) : 0;
    var note = String(payload.note || "").trim();

    var sheet = getOrCreateRsvpSheet_();
    var timestamp = Utilities.formatDate(
      new Date(),
      "America/Phoenix",
      "yyyy-MM-dd HH:mm:ss z"
    );

    sheet.appendRow([
      timestamp,
      guestName,
      attending,
      adults,
      children,
      note
    ]);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, message: "RSVP saved successfully." })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: "Irya First Birthday RSVP Endpoint" })
  ).setMimeType(ContentService.MimeType.JSON);
}
