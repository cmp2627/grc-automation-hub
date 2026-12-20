/**
 * Menu, one-time setup, and scheduled triggers.
 */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('GRC Automation')
    .addItem('Set up workbook & Drive folders', 'setup')
    .addSeparator()
    .addItem('Scan evidence freshness', 'scanEvidence')
    .addItem('Review new evidence with Claude', 'reviewNewEvidence')
    .addItem('Send owner reminders', 'sendReminders')
    .addSeparator()
    .addItem('Apply evidence dispositions', 'applyDispositions')
    .addItem('Send approved owner notices', 'sendApprovedNotices')
    .addItem('Send review digest now', 'sendReviewDigest')
    .addSeparator()
    .addItem('Install daily/weekly triggers', 'installTriggers')
    .addToUi();
}

/**
 * Starter control crosswalk. Verify references against your own control set
 * before relying on it — this is a seed, not an authoritative mapping.
 * [ID, Control, ISO 27001:2022, SOC 2 TSC, HIPAA, PCI DSS v4.0, Evidence Required, Frequency (days)]
 */
const SEED_CONTROLS = [
  ['AC-01', 'User access review', 'A.5.18', 'CC6.2, CC6.3', '164.308(a)(4)', '7.2.4',
    'Completed access review for in-scope systems with reviewer sign-off and remediation of exceptions', 90],
  ['AC-02', 'Multi-factor authentication', 'A.8.5', 'CC6.1', '164.312(d)', '8.4',
    'IdP configuration export or screenshot showing MFA enforced for all users / admin and CDE access', 180],
  ['AC-03', 'Joiner / leaver access changes', 'A.5.11, A.5.18, A.6.5', 'CC6.2', '164.308(a)(3)(ii)(C)', '8.2.5',
    'Sample of terminations with timestamps showing access removed within SLA', 90],
  ['HR-01', 'Security awareness training', 'A.6.3', 'CC2.2', '164.308(a)(5)', '12.6',
    'LMS completion report showing all workforce completed annual training', 365],
  ['RA-01', 'Risk assessment', 'Cl. 6.1.2, 8.2', 'CC3.2', '164.308(a)(1)(ii)(A)', '12.3.1',
    'Current risk assessment / risk register with treatment decisions and approval', 365],
  ['VM-01', 'Vulnerability scanning', 'A.8.8', 'CC7.1', '164.308(a)(1)(ii)(B)', '11.3',
    'Scan reports for the period with remediation tracking of high/critical findings', 90],
  ['LM-01', 'Logging and monitoring', 'A.8.15, A.8.16', 'CC7.2', '164.312(b)', '10.2, 10.4',
    'SIEM/log configuration plus evidence of log review or alert triage', 90],
  ['CM-01', 'Change management', 'A.8.32', 'CC8.1', '', '6.5',
    'Sample of changes showing ticket, approval, testing, and deployment', 90],
  ['CR-01', 'Encryption at rest and in transit', 'A.8.24', 'CC6.1, CC6.7', '164.312(a)(2)(iv), 164.312(e)(2)(ii)', '3.5, 4.2',
    'Configuration evidence of encryption for databases, storage, and TLS endpoints', 365],
  ['BC-01', 'Backup and restore testing', 'A.8.13', 'A1.2, A1.3', '164.308(a)(7)', '',
    'Backup job configuration and most recent successful restore test', 365],
  ['IR-01', 'Incident response plan and testing', 'A.5.24, A.5.25, A.5.26', 'CC7.3, CC7.4, CC7.5', '164.308(a)(6)', '12.10',
    'Approved IR plan and tabletop exercise or incident post-mortem', 365],
  ['TP-01', 'Third-party / vendor risk management', 'A.5.19, A.5.20, A.5.21, A.5.22', 'CC9.2', '164.308(b)(1)', '12.8',
    'Vendor inventory, completed risk assessments for new/critical vendors, BAAs where applicable', 365],
  ['PL-01', 'Policy review and approval', 'A.5.1', 'CC5.3', '164.316', '12.1',
    'Policies with version history showing annual review and management approval', 365],
];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Tabs and headers
  Object.keys(HEADERS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, HEADERS[name].length).setValues([HEADERS[name]])
        .setFontWeight('bold').setBackground('#1f2937').setFontColor('#ffffff');
      sh.setFrozenRows(1);
    }
  });
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(blank);

  // 2. Drive folders
  const props = PropertiesService.getScriptProperties();
  const root = findOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
  const evidence = findOrCreateFolder_(root, CONFIG.EVIDENCE_FOLDER_NAME);
  props.setProperty('ROOT_FOLDER_ID', root.getId());

  // 3. Seed controls and one folder per control
  const controls = ss.getSheetByName(CONFIG.SHEETS.CONTROLS);
  const h = headerMap_(controls);
  if (controls.getLastRow() === 1) {
    const rows = SEED_CONTROLS.map(c => {
      const row = new Array(HEADERS.Controls.length).fill('');
      [row[h['Control ID']], row[h['Control']], row[h['ISO 27001:2022']], row[h['SOC 2 TSC']],
        row[h['HIPAA']], row[h['PCI DSS v4.0']], row[h['Evidence Required']], row[h['Frequency (days)']]] = c;
      return row;
    });
    // Keep framework references as text so Sheets doesn't turn "12.10" into the number 12.1.
    ['ISO 27001:2022', 'SOC 2 TSC', 'HIPAA', 'PCI DSS v4.0'].forEach(col =>
      controls.getRange(2, h[col] + 1, controls.getMaxRows() - 1, 1).setNumberFormat('@'));
    controls.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  }
  ensureControlFolders_(controls, evidence);
  ensureLogColumns_();

  // 4. Formatting: status colors, hidden ID columns
  addStatusFormatting_(controls, h['Status'] + 1);
  controls.hideColumns(h['Folder ID'] + 1);
  controls.hideColumns(h['Latest File ID'] + 1);

  toast_(`Setup complete. Evidence folders live in Drive › ${CONFIG.ROOT_FOLDER_NAME}.`);
}

/** Creates a Drive folder for any control row that doesn't have one yet. Safe to rerun after adding controls. */
function ensureControlFolders_(controls, evidenceFolder) {
  const h = headerMap_(controls);
  const data = controls.getDataRange().getValues();
  for (let r = 1; r < data.length; r++) {
    const id = data[r][h['Control ID']];
    if (!id || data[r][h['Folder ID']]) continue;
    const folder = findOrCreateFolder_(evidenceFolder, `${id} — ${data[r][h['Control']]}`);
    controls.getRange(r + 1, h['Folder ID'] + 1).setValue(folder.getId());
    controls.getRange(r + 1, h['Evidence Folder'] + 1).setFormula(hyperlink_(folder.getUrl(), 'Open folder'));
  }
}

/** Menu-free entry point: run after adding new control rows. */
function addFoldersForNewControls() {
  const rootId = PropertiesService.getScriptProperties().getProperty('ROOT_FOLDER_ID');
  if (!rootId) throw new Error('Run setup() first.');
  const evidence = findOrCreateFolder_(DriveApp.getFolderById(rootId), CONFIG.EVIDENCE_FOLDER_NAME);
  ensureControlFolders_(getSheet_(CONFIG.SHEETS.CONTROLS), evidence);
  toast_('Folders created for new controls.');
}

function findOrCreateFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function addStatusFormatting_(sheet, col) {
  const range = sheet.getRange(2, col, 1000, 1);
  const colors = { Current: '#d1fae5', 'Due Soon': '#fef3c7', Overdue: '#fee2e2', Missing: '#e5e7eb', 'No Access': '#ddd6fe' };
  // "needs review" first, so it wins over the plain Current / Due Soon colors.
  const rules = [SpreadsheetApp.newConditionalFormatRule().whenTextContains('needs review')
    .setBackground('#fed7aa').setRanges([range]).build()].concat(Object.keys(colors).map(status =>
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(status)
      .setBackground(colors[status]).setRanges([range]).build()));
  sheet.setConditionalFormatRules(rules);
}

function installTriggers() {
  const managed = ['scanEvidence', 'reviewNewEvidence', 'sendReminders', 'sendReviewDigest'];
  ScriptApp.getProjectTriggers()
    .filter(t => managed.includes(t.getHandlerFunction()))
    .forEach(t => ScriptApp.deleteTrigger(t));

  ScriptApp.newTrigger('scanEvidence').timeBased().everyDays(1).atHour(6).create();
  ScriptApp.newTrigger('reviewNewEvidence').timeBased().everyDays(1).atHour(7).create();
  ScriptApp.newTrigger('sendReminders').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(8).create();
  ScriptApp.newTrigger('sendReviewDigest').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(9).create();
  toast_('Triggers installed: daily scan (6am), daily Claude review (7am), Monday owner reminders (8am), Monday review digest (9am).');
}
