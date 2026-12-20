# GRC Automation Hub

**Concept, control design and workflow by Christine Portieles**, CISA, CISM · Built with AI assistance

Audit evidence collection, built on Google Workspace and the Claude API. It runs inside a Google Sheet and:

- **Tracks evidence freshness** for every control across **ISO 27001:2022, SOC 2, HIPAA and PCI DSS v4.0**, using a folder per control in Google Drive
- **Has Claude review each new evidence file** against the control's requirement and return a verdict (Sufficient, Partial or Insufficient), the period the evidence covers, and the gaps an auditor would raise
- **Emails control owners** a weekly digest of what's overdue, due soon or missing, with a link to the folder to upload to

![Architecture](docs/images/architecture.svg)

## Why I built it

Evidence collection takes up much of a GRC team's time before every audit, and most of it is chasing: finding out which evidence is stale, chasing owners to upload it, then reading each file to see whether it actually satisfies the control. GRC platforms automate part of this, but they're expensive for small and mid-size companies, and they still leave the judgment call to a person: *does this evidence actually satisfy the control?*

This project shows a lightweight version a small team can run on tools it already has. Automation handles the chasing, AI does the first-pass review, and a person keeps every decision that reaches an auditor.

## Design principles

1. **Date math where date math works, AI where judgment is needed.** Freshness is calculated, never guessed. Claude only does what needs reading and reasoning: comparing evidence to a requirement.
2. **Judge only what's visible.** Claude is told to assess what the evidence actually shows and never assume facts it can't see, and every verdict names the gaps behind it.
3. **A reviewer approves every piece of evidence.** Claude's verdicts are a first pass for the GRC team, not an audit opinion. A control shows *Current* only after a reviewer accepts its evidence.
4. **Map once, satisfy many.** Each control is crosswalked to all four frameworks, so one piece of evidence supports ISO, SOC 2, HIPAA and PCI at once.
5. **Nothing reaches an owner unreviewed, and nothing is deleted.** Rejections are a person's decision, owner notices are approved before sending, and bad evidence is set aside with a recorded reason.
6. **Freshness can't be faked by editing.** Freshness is based on when a file was uploaded, so editing or renaming an old file doesn't make it look current.
7. **Secure by default.** The script never changes sharing, never deletes files, contacts only the Claude API, can send but not read email, and neutralizes file names and AI output before writing them to the workbook.
8. **Failures are visible, not silent.** A folder the script can't open shows as *No Access* rather than stopping the run, which also flags evidence that was moved or locked down.

## How it works

### Evidence workflow

![Evidence workflow](docs/images/evidence-flow.svg)

1. **Upload.** Each control has its own Drive folder. Owners drop evidence there: PDFs, screenshots, Google Docs or Sheets.
2. **Daily scan (6am).** The script finds the most recently uploaded file in each folder and compares its upload date to the control's frequency (for example, 90 days for access reviews). Status: Current (accepted by a reviewer), Current — needs review, Due Soon (within 14 days), Overdue, Missing or No Access. New and edited files are logged in the Evidence Log.
3. **Claude review (7am).** Each new file goes to Claude along with the control name, framework references and the *Evidence Required* text. Claude reviews as an IT auditor would and returns structured JSON:

   ```json
   {
     "verdict": "Partial",
     "period_covered": "Q3 2026 (Jul 1 – Sep 30)",
     "notes": "Review covers 3 of 4 in-scope systems; the data warehouse is not included. No reviewer sign-off is visible. An auditor would ask for the complete system list and approval evidence."
   }
   ```

4. **Reviewer decision.** A reviewer reads each file and Claude's notes, then accepts it or sets it aside. Only accepted evidence makes a control *Current*.
5. **Reminders (Monday 8am).** Each owner gets one email listing their items, what's needed and where to upload it.

![Example Controls tab](docs/images/controls-dashboard.svg)

### Evidence lifecycle: replacing, rejecting and notifying owners

Evidence gets replaced, and sometimes it's simply wrong. The hub handles that without losing history:

- **Replacement evidence is a new upload.** Owners add the new file to the same folder. It becomes the latest evidence and gets its own review. Older files stay as the history of the control.
- **Edits are detected.** If a logged file is edited later, the scan adds a *Changed after review* row and Claude reviews it again. Freshness still uses the upload date, so an edit can't make stale evidence look current.
- **A person decides what happens to each file.** On the Evidence Log, the reviewer sets a disposition (*Accepted*, *Superseded*, *Rejected* or *Uploaded in error*) with a reason. Claude's verdict informs that decision but never makes it.
- **Bad evidence is set aside, never deleted.** *Apply evidence dispositions* moves superseded and rejected files into the control's `_Superseded` folder, which the scan ignores, and records who decided, when and why.
- **Unreviewed evidence never looks finished.** A control with fresh evidence shows *Current — needs review* until a reviewer accepts it. Claude's verdict alone never marks evidence as Current.
- **Reviewers get a weekly digest.** Every Monday, the GRC reviewer (and a backup, for time off) gets a list of evidence waiting for a decision, oldest first, plus notices waiting for approval.
- **Owner notices are reviewed before they're sent.** For rejected evidence, the script drafts a notice to the control owner (the reason, Claude's notes and what's needed). The reviewer edits it and marks it *Approved*, and only then does *Send approved owner notices* email it.

## Control crosswalk

The workbook starts with 13 common controls mapped to all four frameworks: access review, MFA, joiner/leaver, training, risk assessment, vulnerability scanning, logging, change management, encryption, backups, incident response, vendor risk and policy review. See [`docs/CONTROL_CROSSWALK.md`](docs/CONTROL_CROSSWALK.md). The crosswalk is a starting point, meant to be tailored to an organization's own control set.

## Limitations

- **First-pass review, not an audit opinion.** Claude sees one file at a time. It can't confirm a population is complete, that a sample was chosen properly, or that a screenshot is authentic.
- **The quality of a verdict depends on the requirement text.** Vague *Evidence Required* text gets vague verdicts. Specific acceptance criteria get specific ones.
- **Data handling.** Evidence files are sent to the Claude API. Use it with an organization-approved API key and with security and legal sign-off, and keep PHI and cardholder data out of the review step or redact it first.
- **Google Workspace only.** Microsoft 365 organizations would rebuild the plumbing in Power Automate (see the enhancements catalog).
- **Apps Script limits.** Runs stop after about 5 minutes. Larger batches continue on the next run.

## Tech

- Google Apps Script (V8), with permissions listed in [`appsscript.json`](src/appsscript.json)
- Google Sheets (dashboard and data), Google Drive (evidence and policies), Gmail (reminders)
- Claude API (Messages API) with PDF and image input and JSON responses
- No servers, no database, nothing to host

| File | Purpose |
|---|---|
| `src/Config.gs` | Settings, sheet headers, shared helpers |
| `src/Claude.gs` | Claude API wrapper with retry and backoff |
| `src/Setup.gs` | Menu, workbook and folder setup, control crosswalk seed, triggers |
| `src/Evidence.gs` | Freshness scan, change detection, Claude evidence review, owner reminders |
| `src/Lifecycle.gs` | Dispositions, setting aside bad evidence, owner notices you approve before sending |

**Setup:** [`docs/SETUP.md`](docs/SETUP.md) (about 30 minutes)
**Sample data:** [`sample-data`](sample-data) (evidence for a fictional company, with expected results)
**Security:** [`docs/SECURITY.md`](docs/SECURITY.md) (security design, safeguards and deployment requirements)
**How to use it:** [`docs/HOW_TO_USE.md`](docs/HOW_TO_USE.md) (roles, statuses, the weekly routine, and instructions to share with control owners)
**What's next:** [`docs/ENHANCEMENTS.md`](docs/ENHANCEMENTS.md), a catalog of optional improvements, led by evidence collection: acceptance criteria, direct API collection, Jira, a summary dashboard and a PBC export

## Related projects

- **[AI Use Case Risk Assessment](https://github.com/cmp2627/ai-use-case-risk-assessment)**: a rules-based intake and risk-tiering tool for AI use cases.
- **AI vendor assessment** (planned): a separate third-party risk project for AI vendors. Completed assessments become evidence for control TP-01 in this hub.

## Author

**Christine Portieles**, CISA, CISM · Juris Master, Cybersecurity, Privacy & Technology Risk Management (FSU College of Law)

## How this was built

I set the direction and made the design decisions: what to automate, the split between calculated freshness and AI judgment, the auditor-style review standard, the human review step, and the control crosswalk. I built it with Claude as an AI coding assistant, and I review and approve every change.

## Credit and use

Free to use and adapt. If you reference or build on this work, please credit **Christine Portieles** and link back to this repository.
