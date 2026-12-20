/**
 * Evidence lifecycle: a person decides what happens to each file, bad evidence is set aside
 * (never deleted), and owner notices are drafted for review before anything is sent.
 *
 * Workflow on the Evidence Log:
 *   1. Choose a Disposition (Accepted, Superseded, Rejected, Uploaded in error) and type a reason.
 *   2. Run "Apply evidence dispositions": the file is moved to the control's _Superseded folder,
 *      the decision is stamped, and for Rejected / Uploaded in error a notice to the owner is drafted.
 *   3. Read and edit the draft in the Owner Notice cell, then set Notice Status to Approved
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
        log.getRange(r, lh['Disposition Reason'] + 1).setValue(`${reason} [Could not move file: ${String(e.message).slice(0, 120)}]`);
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

  let sent = 0, noOwner = 0;
  data.forEach((row, i) => {
    if (row[lh['Notice Status']] !== 'Approved') return;
    const to = (controls[row[lh['Control ID']]] || {}).owner;
    if (!to) { noOwner++; return; }
    const { subject, body } = splitNotice_(row[lh['Owner Notice']]);
    if (CONFIG.DRY_RUN_EMAILS) {
      Logger.log(`[DRY RUN] To: ${to}\nSubject: ${subject}\n\n${body}`);
      return;
    }
    MailApp.sendEmail(to, subject, body);
    log.getRange(i + 2, lh['Notice Status'] + 1).setValue('Sent');
    log.getRange(i + 2, lh['Notice Sent At'] + 1).setValue(new Date());
    sent++;
  });

  if (CONFIG.DRY_RUN_EMAILS) {
    toast_('[Dry run] Approved notices were written to the execution log, not sent. Set DRY_RUN_EMAILS to false to send.');
  } else {
    toast_(`Sent ${sent} owner notice(s).` + (noOwner ? ` ${noOwner} skipped: no Owner Email on the control.` : ''));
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
  return `Subject: Evidence needs to be replaced: ${id} ${control.name || ''}\n\n` +
    `Hi,\n\nThe evidence provided for ${id} (${control.name || 'this control'}), "${row[lh['File Name']]}", ` +
    `can't be used for the audit.\n\nReason: ${reason}\n${details}\n` +
    `What's needed: ${control.required || 'see the control requirements'}\n\n` +
    `Please upload a replacement here: ${folderUrl}\n` +
    `The original file has been set aside and kept on record.\n\nThank you.`;
}

/** Reads "Subject: ..." from the first line of a notice; the rest is the body. */
function splitNotice_(text) {
  const s = String(text || '');
  const m = s.match(/^Subject:\s*(.*)\n+/);
  return m ? { subject: m[1].trim(), body: s.slice(m[0].length) }
    : { subject: 'Compliance evidence needs to be replaced', body: s };
}
