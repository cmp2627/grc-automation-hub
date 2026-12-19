/**
 * GRC Automation Hub — audit evidence collection. Configuration and shared helpers.
 * Stack: Google Apps Script + Google Drive/Sheets + Claude API.
 */
const CONFIG = {
  MODEL: 'claude-sonnet-5-5',          // Claude model used for reviews and drafts
  MAX_TOKENS: 2000,
  ROOT_FOLDER_NAME: 'GRC Evidence Hub', // created in My Drive by setup()
  EVIDENCE_FOLDER_NAME: 'Evidence',
  DUE_SOON_DAYS: 14,                    // "Due Soon" window before evidence goes stale
  DRY_RUN_EMAILS: true,                 // true = log reminder emails instead of sending them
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
  'Evidence Log': ['Logged At', 'Control ID', 'File Name', 'File URL', 'File ID', 'Modified',
    'Owner', 'Claude Verdict', 'Period Covered', 'Claude Notes'],
};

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
