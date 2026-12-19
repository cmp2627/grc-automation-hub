/**
 * Security questionnaire drafting: Claude answers from your approved answer
 * library + policy docs, a human reviews, and approved answers feed back into
 * the library so the next questionnaire is faster.
 */

function draftQuestionnaireAnswers() {
  const started = Date.now();
  const sh = getSheet_(CONFIG.SHEETS.QUESTIONNAIRE);
  const h = headerMap_(sh);
  const data = sh.getDataRange().getValues();

  const pending = [];
  for (let r = 1; r < data.length; r++) {
    if (data[r][h['Question']] && !data[r][h['Draft Answer']]) pending.push(r);
  }
  if (!pending.length) return toast_('No unanswered questions found.');

  const knowledge = buildKnowledgeBase_();
  // The knowledge block is marked for prompt caching, so repeat calls in a run are cheaper.
  const system = [
    {
      type: 'text',
      text: 'You draft answers to customer security and privacy questionnaires for our company. Rules:\n' +
        '1. Answer ONLY from the approved answers and policy excerpts provided. Never invent controls, certifications, tools, or numbers.\n' +
        '2. Prefer an approved library answer when one matches; adapt wording to the exact question.\n' +
        '3. If the sources do not support an answer, set answer to "INSUFFICIENT INFORMATION" and explain in follow_up what is needed and from whom.\n' +
        '4. Write in a confident, concise, customer-facing voice (first-person plural). Lead with Yes/No when the question is yes/no.\n' +
        'Respond with JSON only: {"answer":"...","confidence":"High"|"Medium"|"Low","sources":["source names"],"follow_up":"... or empty"}',
    },
    { type: 'text', text: knowledge, cache_control: { type: 'ephemeral' } },
  ];

  let done = 0;
  for (const r of pending) {
    if (done >= CONFIG.QUESTIONS_PER_RUN || Date.now() - started > CONFIG.RUN_TIME_BUDGET_MS) break;
    const question = data[r][h['Question']];
    let res;
    try {
      res = parseJson_(callClaude_(system, `Question: ${question}`, 1000));
    } catch (e) {
      res = { answer: '', confidence: 'Error', sources: [], follow_up: String(e.message).slice(0, 300) };
    }
    const row = r + 1;
    sh.getRange(row, h['Draft Answer'] + 1).setValue(res.answer || '');
    sh.getRange(row, h['Confidence'] + 1).setValue(res.confidence || '');
    sh.getRange(row, h['Sources Used'] + 1).setValue((res.sources || []).join('; '));
    sh.getRange(row, h['Follow-up Needed'] + 1).setValue(res.follow_up || '');
    sh.getRange(row, h['Review Status'] + 1).setValue('Pending Review');
    sh.getRange(row, h['Drafted At'] + 1).setValue(new Date());
    SpreadsheetApp.flush();
    done++;
  }
  const left = pending.length - done;
  toast_(`Drafted ${done} answer(s).` + (left ? ` ${left} remaining — run again to continue.` : ' All questions drafted.'));
}

/** Copies rows marked "Approved" into the Answer Library (uses Final Answer if filled in, else Draft Answer). */
function saveApprovedAnswers() {
  const q = getSheet_(CONFIG.SHEETS.QUESTIONNAIRE);
  const h = headerMap_(q);
  const data = q.getDataRange().getValues();
  const lib = getSheet_(CONFIG.SHEETS.LIBRARY);
  const user = Session.getActiveUser().getEmail() || 'unknown';
  const sourceName = SpreadsheetApp.getActiveSpreadsheet().getName();

  const toAdd = [];
  for (let r = 1; r < data.length; r++) {
    const row = data[r];
    if (row[h['Review Status']] !== 'Approved' || row[h['In Library']] === 'Yes') continue;
    const answer = row[h['Final Answer']] || row[h['Draft Answer']];
    if (!answer || answer === 'INSUFFICIENT INFORMATION') continue;
    toAdd.push([row[h['Question']], answer, row[h['Sources Used']] || sourceName, new Date(), user]);
    q.getRange(r + 1, h['In Library'] + 1).setValue('Yes');
  }
  if (toAdd.length) lib.getRange(lib.getLastRow() + 1, 1, toAdd.length, toAdd[0].length).setValues(toAdd);
  toast_(`Added ${toAdd.length} approved answer(s) to the Answer Library.`);
}

/** Builds the context Claude answers from: the approved library plus policy docs in the Policies folder. */
function buildKnowledgeBase_() {
  const parts = [];

  const lib = getSheet_(CONFIG.SHEETS.LIBRARY);
  if (lib.getLastRow() > 1) {
    const rows = lib.getRange(2, 1, lib.getLastRow() - 1, 3).getValues().filter(r => r[0] && r[1]);
    parts.push('=== APPROVED ANSWER LIBRARY ===\n' +
      rows.map(r => `Q: ${r[0]}\nA: ${r[1]}\nSource: ${r[2]}`).join('\n\n'));
  }

  const folderId = PropertiesService.getScriptProperties().getProperty('POLICY_FOLDER_ID');
  if (folderId) {
    const files = DriveApp.getFolderById(folderId).getFiles();
    while (files.hasNext()) {
      const f = files.next();
      let text = '';
      if (f.getMimeType() === MimeType.GOOGLE_DOCS) text = DocumentApp.openById(f.getId()).getBody().getText();
      else if (f.getMimeType().startsWith('text/')) text = f.getBlob().getDataAsString();
      else continue; // convert PDFs/Word files with "Open with > Google Docs" to include them
      parts.push(`=== POLICY: ${f.getName()} ===\n${text}`);
    }
  }

  let kb = parts.join('\n\n');
  if (!kb) kb = '(No approved answers or policies loaded yet.)';
  if (kb.length > CONFIG.POLICY_CHAR_LIMIT) kb = kb.slice(0, CONFIG.POLICY_CHAR_LIMIT) + '\n[...truncated]';
  return kb;
}
