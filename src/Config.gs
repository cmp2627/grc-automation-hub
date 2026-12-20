/**
 * GRC Automation Hub — audit evidence collection. Configuration and shared helpers.
 * Stack: Google Apps Script + Google Drive/Sheets + Claude API.
 */
const CONFIG = {
  MODEL: 'claude-sonnet-5-5',          // Claude model used for reviews and drafts
  MAX_TOKENS: 2000,
  ROOT_FOLDER_NAME: 'GRC Evidence Hub', // created in My Drive by setup()
  EVIDENCE_FOLDER_NAME: 'Evidence',
  SUPERSEDED_FOLDER_NAME: '_Superseded', // set-aside evidence goes here; the scan ignores it
  DUE_SOON_DAYS: 14,                    // "Due Soon" window before evidence goes stale
  ALLOWED_EMAIL_DOMAINS: '',            // e.g. 'example.com'; when set, email is only ever sent to these domains
  GRC_REVIEWERS: '',                    // emails for the weekly review digest, comma-separated (blank = the script owner); add a backup for PTO
  DRY_RUN_EMAILS: true,                 // true = log reminder, owner-notice and digest emails instead of sending them
  REVIEWS_PER_RUN: 10,                  // Apps Script has a 6-minute limit; rerun to continue
  MAX_FILE_BYTES: 10 * 1024 * 1024,     // skip evidence files larger than this for Claude review
  RUN_TIME_BUDGET_MS: 5 * 60 * 1000,
  SHEETS: {
    CONTROLS: 'Controls',
    LOG: 'Evidence Log',
  },
};

const HEADERS = {
  Controls: ['Control ID', 'Control', 'ISO 27001:2022', 'SOC 2 TSC', 'HIPAA', 'PCI DSS v4.0',
    'Owner Email', 'Evidence Required', 'Frequency (days)', 'Evidence Folder', 'Folder ID',
    'Latest Evidence', 'Latest File ID', 'Evidence Date', 'Days Until Due', 'Status',
    'Claude Review', 'Last Scanned'],
  'Evidence Log': ['Logged At', 'Event', 'Control ID', 'File Name', 'File URL', 'File ID', 'Uploaded',
    'Modified', 'Owner', 'Claude Verdict', 'Period Covered', 'Claude Notes',
    'Disposition', 'Disposition Reason', 'Disposition By', 'Disposition At',
    'Owner Notice', 'Notice Status', 'Notice Sent At'],
};

// Set by a person on the Evidence Log, never automatically.
const DISPOSITIONS = ['Accepted', 'Superseded', 'Rejected', 'Uploaded in error'];
const NOTICE_STATUSES = ['Draft', 'Approved', 'Sent', 'Not needed'];

function getApiKey_() {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!key) throw new Error('Add ANTHROPIC_API_KEY under Project Settings > Script Properties.');
  return key;
}

function getSheet_(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error(`Sheet "${name}" not found. Run setup() first.`);
  return sh;
}

/** Returns { headerName: zeroBasedColumnIndex } for row 1 of a sheet. */
function headerMap_(sheet) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  return headers.reduce((m, h, i) => { m[h] = i; return m; }, {});
}

function toast_(msg) {
  Logger.log(msg);
  try { SpreadsheetApp.getActiveSpreadsheet().toast(msg, 'GRC Automation', 8); } catch (e) { /* trigger context */ }
}

function hyperlink_(url, label) {
  return `=HYPERLINK("${url}","${String(label).replace(/"/g, '""')}")`;
}

/**
 * Adds any missing columns to a sheet's header row (safe on sheets created by older versions)
 * and returns the refreshed header map.
 */
function ensureHeaders_(sheet, headers) {
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const current = sheet.getRange(1, 1, 1, lastCol).getValues()[0].filter(String);
  const missing = headers.filter(name => !current.includes(name));
  if (missing.length) {
    sheet.getRange(1, current.length + 1, 1, missing.length).setValues([missing])
      .setFontWeight('bold').setBackground('#1f2937').setFontColor('#ffffff');
  }
  return headerMap_(sheet);
}

/** Makes sure the Evidence Log has every column plus the Disposition and Notice Status dropdowns. */
function ensureLogColumns_() {
  const log = getSheet_(CONFIG.SHEETS.LOG);
  const lh = ensureHeaders_(log, HEADERS['Evidence Log']);
  const rows = Math.max(log.getMaxRows() - 1, 1);
  log.getRange(2, lh['Disposition'] + 1, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(DISPOSITIONS, true).build());
  log.getRange(2, lh['Notice Status'] + 1, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(NOTICE_STATUSES, true).build());
  log.getRange(2, lh['Owner Notice'] + 1, rows, 1).setWrap(true);
  return { log, lh };
}

/**
 * Makes text from untrusted sources (file names, evidence content, Claude's output) safe to put in a cell.
 * A value starting with = + - @ would otherwise be run by Sheets as a formula, and a formula such as
 * IMPORTDATA or IMAGE could send workbook data to an outside website.
 */
function safeCell_(value) {
  const s = String(value == null ? '' : value);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

/**
 * The only place the script sends email. Refuses any recipient outside ALLOWED_EMAIL_DOMAINS (when set),
 * so a changed Owner Email or reviewer address can't send compliance details outside the organization.
 */
function sendMail_(to, subject, body) {
  const recipients = String(to).split(',').map(s => s.trim()).filter(String);
  const allowed = CONFIG.ALLOWED_EMAIL_DOMAINS.split(',').map(s => s.trim().toLowerCase()).filter(String);
  if (allowed.length) {
    const blocked = recipients.filter(r => !allowed.includes(r.split('@').pop().toLowerCase()));
    if (blocked.length) throw new Error('Email blocked: ' + blocked.join(', ') + ' is outside ALLOWED_EMAIL_DOMAINS.');
  }
  MailApp.sendEmail(recipients.join(','), subject, body);
}
