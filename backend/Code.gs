/**
 * Wiz Auto Shop – booking system backend (Google Apps Script)
 *
 * Paste this whole file into Extensions > Apps Script of a Google Sheet,
 * then follow README.md (section 2). Bookings are saved as rows in the "Bookings" tab,
 * and an email goes to NOTIFY_EMAIL for every new booking.
 */

var SHEET_NAME = 'Bookings';
var NOTIFY_EMAIL = 'wizautoshop@gmail.com'; // set to '' to turn off emails
var HEADERS = ['ID', 'Created', 'Name', 'Phone', 'Vehicle', 'Service', 'Preferred date', 'Preferred time', 'Notes', 'Status'];
var STATUSES = ['New', 'Confirmed', 'Done', 'Cancelled'];

function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }

  if (body.action === 'book') return book_(body);

  // Everything else is admin-only.
  var adminKey = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!adminKey) return json_({ ok: false, error: 'admin_key_not_set' });
  if (body.key !== adminKey) { Utilities.sleep(800); return json_({ ok: false, error: 'unauthorized' }); }

  if (body.action === 'list') return json_({ ok: true, bookings: list_() });
  if (body.action === 'update') return update_(body.id, body.status);
  return json_({ ok: false, error: 'unknown_action' });
}

function doGet() {
  return json_({ ok: true, service: 'Wiz Auto Shop bookings' });
}

// --- Actions --------------------------------------------------------

function book_(b) {
  if (b.company) return json_({ ok: true, id: 'WZ-0000' }); // bot trap: pretend it worked
  var name = clean_(b.name, 80);
  var phone = clean_(b.phone, 20);
  var digits = String(b.phone || '').replace(/\D/g, '');
  if (!name || digits.length < 9 || digits.length > 13) return json_({ ok: false, error: 'missing_fields' });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  var id;
  try {
    var sh = sheet_();
    id = 'WZ-' + ('000' + sh.getLastRow()).slice(-4); // header is row 1, so first booking is WZ-0001
    var row = [id, new Date(), name, phone, clean_(b.vehicle, 80), clean_(b.service, 60),
               clean_(b.date, 10), clean_(b.time, 20), clean_(b.notes, 1000), 'New'];
    // Plain text everywhere (so phone numbers and dates are not reformatted), real date in "Created".
    var formats = row.map(function (_, i) { return i === 1 ? 'yyyy-mm-dd hh:mm' : '@'; });
    sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormats([formats]).setValues([row]);
  } finally {
    lock.releaseLock();
  }

  if (NOTIFY_EMAIL) {
    try {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        subject: 'New booking ' + id + ': ' + name + ' – ' + (b.service || 'service'),
        body: [
          'A new booking came in from the website.', '',
          'Reference: ' + id,
          'Name: ' + name,
          'Phone: ' + phone,
          'Vehicle: ' + (b.vehicle || '-'),
          'Service: ' + (b.service || '-'),
          'Preferred: ' + ([b.date, b.time].filter(String).join(' ') || 'Any time'),
          'Notes: ' + (b.notes || '-'), '',
          'Open the admin page to reply or update the status.'
        ].join('\n')
      });
    } catch (err) { /* email quota or permission issue: the booking is still saved */ }
  }
  return json_({ ok: true, id: id });
}

function list_() {
  var sh = sheet_();
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  var range = sh.getRange(2, 1, n, HEADERS.length);
  var values = range.getValues();
  var shown = range.getDisplayValues();
  return values.map(function (r, i) {
    var d = shown[i];
    return {
      id: d[0],
      created: r[1] instanceof Date ? r[1].toISOString() : d[1],
      name: d[2], phone: d[3], vehicle: d[4], service: d[5],
      date: r[6] instanceof Date ? Utilities.formatDate(r[6], Session.getScriptTimeZone(), 'yyyy-MM-dd') : d[6],
      time: d[7], notes: d[8], status: d[9] || 'New'
    };
  }).filter(function (b) { return b.id; });
}

function update_(id, status) {
  if (STATUSES.indexOf(status) < 0) return json_({ ok: false, error: 'bad_status' });
  var sh = sheet_();
  var n = sh.getLastRow() - 1;
  if (n < 1) return json_({ ok: false, error: 'not_found' });
  var ids = sh.getRange(2, 1, n, 1).getDisplayValues();
  for (var i = 0; i < ids.length; i++) {
    if (ids[i][0] === id) {
      sh.getRange(i + 2, HEADERS.indexOf('Status') + 1).setValue(status);
      return json_({ ok: true });
    }
  }
  return json_({ ok: false, error: 'not_found' });
}

// --- Helpers --------------------------------------------------------

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

// Trims text and stops anything that looks like a spreadsheet formula.
function clean_(v, max) {
  var s = String(v == null ? '' : v).trim().slice(0, max || 500);
  return s.charAt(0) === '=' ? ' ' + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run this once from the editor to check the sheet and email permission are working. */
function setupTest() {
  sheet_();
  if (NOTIFY_EMAIL) MailApp.sendEmail(NOTIFY_EMAIL, 'Wiz Auto Shop bookings connected', 'Your booking system can send emails.');
  Logger.log('Sheet ready. Admin key set: ' + !!PropertiesService.getScriptProperties().getProperty('ADMIN_KEY'));
}
