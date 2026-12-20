/**
 * Evidence lifecycle: a person decides what happens to each file, bad evidence is set aside
 * (never deleted), and owner notices are drafted for review before anything is sent.
 *
 * Workflow on the Evidence Log:
 *   1. Choose a Disposition (Accepted, Superseded, Rejected, Uploaded in error) and type a reason.
 *   2. Run "Apply evidence dispositions": the file is moved to the control's _Superseded folder,
 *      the decision is stamped, and for Rejected / Uploaded in error a notice to the owner is drafted.
 *   3. Read and edit the draft (including its To: line) in the Owner Notice cell, then set Notice Status to Approved
 *      (or Not needed).
 *   4. Run "Send approved owner notices".
 */

function applyDispositions() {
  const { log, lh } = ensureLogColumns_();
  if (log.getLastRow() < 2) return toast_('The Evidence Log is empty.');
  const width = log.getLastColumn();
  const data = log.getRange(2, 1, log.getLastRow() - 1, width).getValues();
  const controls = controlsById_();
  const who = Session.getActiveUser().getEmail() || Session.getEffectiveUser().getEmail() || 'unknown';
  const now = new Date();

  let applied = 0, needReason = 0, drafted = 0, problems = 0;
  data.forEach((row, i) => {
    const disposition = row[lh['Disposition']];
    if (!disposition || row[lh['Disposition At']]) return; // nothing chosen, or already applied
    const reason = String(row[lh['Disposition Reason']] || '').trim();
    if (disposition !== 'Accepted' && !reason) { needReason++; return; }

    const r = i + 2;
    const control = controls[row[lh['Control ID']]] || {};
    if (disposition !== 'Accepted') {
      try {
        setAside_(row[lh['File ID']], control.folderId);
      } catch (e) {
        log.getRange(r, lh['Disposition Reason'] + 1).setValue(safeCell_(`${reason} [Could not move file: ${String(e.message).slice(0, 120)}]`));
        problems++;
      }
    }
    log.getRange(r, lh['Disposition By'] + 1).setValue(who);
    log.getRange(r, lh['Disposition At'] + 1).setValue(now);

    if (disposition === 'Rejected' || disposition === 'Uploaded in error') {
      log.getRange(r, lh['Owner Notice'] + 1).setValue(draftNotice_(row, lh, control, reason));
      log.getRange(r, lh['Notice Status'] + 1).setValue('Draft');
      drafted++;
    }
    applied++;
  });

  scanEvidence(); // refresh statuses now that set-aside files no longer count
  toast_(`Applied ${applied} disposition(s); ${drafted} owner notice(s) drafted for your review.` +
    (needReason ? ` ${needReason} skipped: add a Disposition Reason first.` : '') +
    (problems ? ` ${problems} file(s) could not be moved; see the reason column.` : ''));
}

function sendApprovedNotices() {
  const { log, lh } = ensureLogColumns_();
  if (log.getLastRow() < 2) return toast_('The Evidence Log is empty.');
  const data = log.getRange(2, 1, log.getLastRow() - 1, log.getLastColumn()).getValues();
  const controls = controlsById_();

  let sent = 0, noOwner = 0, blocked = 0;
  data.forEach((row, i) => {
    if (row[lh['Notice Status']] !== 'Approved') return;
    // The recipient is the "To:" line the reviewer saw and approved, not a value read silently elsewhere.
    const { to, subject, body } = splitNotice_(row[lh['Owner Notice']]);
    if (!/^[^@\s,]+@[^@\s,]+$/.test(to)) { noOwner++; return; }
    if (CONFIG.DRY_RUN_EMAILS) {
      Logger.log(`[DRY RUN] To: ${to}\nSubject: ${subject}\n\n${body}`);
      return;
    }
    try {
      sendMail_(to, subject, body);
    } catch (e) {
      log.getRange(i + 2, lh['Notice Status'] + 1).setValue('Draft');
      log.getRange(i + 2, lh['Disposition Reason'] + 1).setValue(safeCell_(`${row[lh['Disposition Reason']]} [Not sent: ${e.message}]`));
      blocked++;
      return;
    }
    log.getRange(i + 2, lh['Notice Status'] + 1).setValue('Sent');
    log.getRange(i + 2, lh['Notice Sent At'] + 1).setValue(new Date());
    sent++;
  });

  if (CONFIG.DRY_RUN_EMAILS) {
    toast_('[Dry run] Approved notices were written to the execution log, not sent. Set DRY_RUN_EMAILS to false to send.');
  } else {
    toast_(`Sent ${sent} owner notice(s).` + (noOwner ? ` ${noOwner} skipped: the To: line needs one valid email address.` : '') +
      (blocked ? ` ${blocked} blocked by ALLOWED_EMAIL_DOMAINS and returned to Draft.` : ''));
  }
}

// ---------- helpers ----------

function controlsById_() {
  const sh = getSheet_(CONFIG.SHEETS.CONTROLS);
  const h = headerMap_(sh);
  const out = {};
  sh.getDataRange().getValues().slice(1).forEach(r => {
    if (!r[h['Control ID']]) return;
    out[r[h['Control ID']]] = {
      name: r[h['Control']], owner: r[h['Owner Email']], required: r[h['Evidence Required']], folderId: r[h['Folder ID']],
    };
  });
  return out;
}

/** Moves a file into the control's _Superseded subfolder. Never deletes. */
function setAside_(fileId, controlFolderId) {
  if (!fileId || !controlFolderId) throw new Error('Missing file or control folder.');
  const file = DriveApp.getFileById(fileId);
  const parent = DriveApp.getFolderById(controlFolderId);
  const target = findOrCreateFolder_(parent, CONFIG.SUPERSEDED_FOLDER_NAME);
  const parents = file.getParents();
  while (parents.hasNext()) if (parents.next().getId() === target.getId()) return; // already set aside
  file.moveTo(target);
}

function draftNotice_(row, lh, control, reason) {
  const id = row[lh['Control ID']];
  const folderUrl = control.folderId ? `https://drive.google.com/drive/folders/${control.folderId}` : '';
  const details = row[lh['Claude Notes']] ? `\nDetails: ${row[lh['Claude Notes']]}\n` : '';
  return `To: ${control.owner || '(add the owner email address)'}\n` +
    `Subject: Evidence needs to be replaced: ${id} ${control.name || ''}\n\n` +
    `Hi,\n\nThe evidence provided for ${id} (${control.name || 'this control'}), "${row[lh['File Name']]}", ` +
    `can't be used for the audit.\n\nReason: ${reason}\n${details}\n` +
    `What's needed: ${control.required || 'see the control requirements'}\n\n` +
    `Please upload a replacement here: ${folderUrl}\n` +
    `The original file has been set aside and kept on record.\n\nThank you.`;
}

/** Reads the "To:" and "Subject:" lines at the top of a notice; the rest is the body. */
function splitNotice_(text) {
  let s = String(text || '');
  let to = '';
  const t = s.match(/^To:\s*(.*)\n/);
  if (t) { to = t[1].trim(); s = s.slice(t[0].length); }
  const m = s.match(/^Subject:\s*(.*)\n+/);
  return m ? { to, subject: m[1].trim(), body: s.slice(m[0].length) }
    : { to, subject: 'Compliance evidence needs to be replaced', body: s };
}

/**
 * Weekly digest for the GRC reviewer(s): evidence waiting for a person's decision, oldest first,
 * plus owner notices drafted or approved but not yet sent. Goes to CONFIG.GRC_REVIEWERS
 * (or the script owner), never to control owners.
 */
function sendReviewDigest() {
  const { log, lh } = ensureLogColumns_();
  const now = new Date();
  const rows = log.getLastRow() > 1 ? log.getRange(2, 1, log.getLastRow() - 1, log.getLastColumn()).getValues() : [];

  // Latest row per file decides whether it still needs a person.
  const latest = {};
  rows.forEach(r => { if (r[lh['File ID']]) latest[r[lh['File ID']]] = r; });
  const age = d => (d instanceof Date ? Math.floor((now - d) / 864e5) : '?');

  const waiting = Object.values(latest)
    .filter(r => !r[lh['Disposition']]) // every file needs a reviewer's decision, whatever Claude said
    .sort((a, b) => (a[lh['Logged At']] || 0) - (b[lh['Logged At']] || 0))
    .map(r => `• ${r[lh['Control ID']]} — "${r[lh['File Name']]}" — Claude: ${r[lh['Claude Verdict']] || 'not reviewed yet'}` +
      ` — waiting ${age(r[lh['Logged At']])} day(s)${r[lh['Event']] === 'Changed after review' ? ' (edited after review)' : ''}`);
  const drafts = rows.filter(r => r[lh['Notice Status']] === 'Draft')
    .map(r => `• ${r[lh['Control ID']]} — "${r[lh['File Name']]}" — drafted ${age(r[lh['Disposition At']])} day(s) ago`);
  const approved = rows.filter(r => r[lh['Notice Status']] === 'Approved')
    .map(r => `• ${r[lh['Control ID']]} — "${r[lh['File Name']]}"`);

  const to = (CONFIG.GRC_REVIEWERS || Session.getEffectiveUser().getEmail()).split(',').map(s => s.trim()).filter(String);
  if (!to.length) return toast_('No reviewer email found. Set GRC_REVIEWERS in Config.');
  if (!waiting.length && !drafts.length && !approved.length) {
    return toast_('Review digest: nothing is waiting for review, so no email was sent.');
  }

  const section = (title, items) => items.length ? `${title} (${items.length})\n${items.join('\n')}\n\n` : '';
  const subject = `GRC review digest: ${waiting.length} evidence file(s) waiting, ${drafts.length} notice(s) to approve`;
  const body = 'Weekly summary of compliance evidence waiting for a reviewer.\n\n' +
    section('Evidence waiting for a disposition (oldest first)', waiting) +
    section('Owner notices drafted, waiting for approval', drafts) +
    section('Owner notices approved, not yet sent', approved) +
    `Open the workbook: ${SpreadsheetApp.getActiveSpreadsheet().getUrl()}`;

  if (CONFIG.DRY_RUN_EMAILS) {
    Logger.log(`[DRY RUN] To: ${to.join(', ')}\nSubject: ${subject}\n\n${body}`);
    return toast_('[Dry run] Review digest written to the execution log, not sent.');
  }
  sendMail_(to.join(','), subject, body);
  toast_(`Review digest sent to ${to.length} reviewer(s).`);
}
