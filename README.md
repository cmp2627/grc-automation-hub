# GRC Automation Hub

**Concept, control design and workflow by Christine Portieles**, CISA, CISM · Built with AI assistance

Audit evidence collection, built on Google Workspace and the Claude API. It runs inside a Google Sheet and:

- **Tracks evidence freshness** for every control across **ISO 27001:2022, SOC 2, HIPAA and PCI DSS v4.0**, using a folder per control in Google Drive
- **Has Claude review each new evidence file** against the control's requirement and return a verdict (Sufficient, Partial or Insufficient), the period the evidence covers, and the gaps an auditor would raise
- **Emails control owners** a weekly digest of what's overdue, due soon or missing, with a link to the folder to upload to
- **Drafts security questionnaire answers** as a companion workflow, using only approved answers and policy documents. Answers a reviewer approves go into a library for the next questionnaire.

![Architecture](docs/images/architecture.svg)

## Why I built it

Evidence collection takes up much of a GRC team's time before every audit, and most of it is chasing: finding out which evidence is stale, chasing owners to upload it, then reading each file to see whether it actually satisfies the control. GRC platforms automate part of this, but they're expensive for small and mid-size companies, and they still leave the judgment call to a person: *does this evidence actually satisfy the control?*

This project shows a lightweight version a small team can run on tools it already has. Automation handles the chasing, AI does the first-pass review, and a person keeps every decision that reaches an auditor or a customer.

## Design principles

1. **Date math where date math works, AI where judgment is needed.** Freshness is calculated, never guessed. Claude only does what needs reading and reasoning: comparing evidence to a requirement, and drafting answers from sources.
2. **Answers come only from approved sources.** Claude drafts from the answer library and the policies folder. When the sources don't support an answer, it says *INSUFFICIENT INFORMATION* and names what's missing rather than inventing a control.
3. **A person approves everything that leaves the team.** Evidence verdicts are triage for the GRC team; questionnaire drafts go to a customer only after someone marks them Approved.
4. **Map once, satisfy many.** Each control is crosswalked to all four frameworks, so one piece of evidence supports ISO, SOC 2, HIPAA and PCI at once.
5. **Failures are visible, not silent.** A folder the script can't open shows as *No Access* rather than stopping the run, which also flags evidence that was moved or locked down.

## How it works

### Evidence workflow

![Evidence workflow](docs/images/evidence-flow.svg)

1. **Upload.** Each control has its own Drive folder. Owners drop evidence there: PDFs, screenshots, Google Docs or Sheets.
2. **Daily scan (6am).** The script finds the newest file in each folder and compares its date to the control's frequency (for example, 90 days for access reviews). Status: Current, Due Soon (within 14 days), Overdue, Missing or No Access. New files are logged in the Evidence Log.
3. **Claude review (7am).** Each new file goes to Claude along with the control name, framework references and the *Evidence Required* text. Claude reviews as an IT auditor would and returns structured JSON:

   ```json
   {
     "verdict": "Partial",
     "period_covered": "Q3 2026 (Jul 1 – Sep 30)",
     "notes": "Review covers 3 of 4 in-scope systems; the data warehouse is not included. No reviewer sign-off is visible. An auditor would ask for the complete system list and approval evidence."
   }
   ```

4. **Dashboard.** The status, latest file and Claude's notes are written to the Controls tab.
5. **Reminders (Monday 8am).** Each owner gets one email listing their items, what's needed and where to upload it.

![Example Controls tab](docs/images/controls-dashboard.svg)

### Questionnaire workflow (companion)

![Questionnaire workflow](docs/images/questionnaire-flow.svg)

The same sources that back the evidence also back customer questionnaires. Questions are pasted into the Questionnaire tab (see [`sample/sample-questionnaire.csv`](sample/sample-questionnaire.csv)). For each one, Claude receives the approved answer library and the policy documents. The policy text is sent with prompt caching, so repeat calls in a run cost less. For each question Claude returns:

| Field | Example |
|---|---|
| Answer | "Yes. Customer data is encrypted at rest using AES-256…" |
| Confidence | High / Medium / Low |
| Sources | Encryption Policy v3 |
| Follow-up | "Confirm key rotation frequency with Infrastructure" |

A reviewer approves or edits each draft. *Save approved answers to library* adds the approved answers back to the library for the next questionnaire.

## Control crosswalk

The workbook starts with 13 common controls mapped to all four frameworks: access review, MFA, joiner/leaver, training, risk assessment, vulnerability scanning, logging, change management, encryption, backups, incident response, vendor risk and policy review. See [`docs/CONTROL_CROSSWALK.md`](docs/CONTROL_CROSSWALK.md). The crosswalk is a starting point, meant to be tailored to an organization's own control set.

## Limitations

- **First-pass review, not an audit opinion.** Claude sees one file at a time. It can't confirm a population is complete, that a sample was chosen properly, or that a screenshot is authentic.
- **The quality of a verdict depends on the requirement text.** Vague *Evidence Required* text gets vague verdicts. Specific acceptance criteria get specific ones.
- **Data handling.** Evidence and policies are sent to the Claude API. Use it with an organization-approved API key and with security and legal sign-off, and keep PHI and cardholder data out of the review step or redact it first.
- **Google Workspace only.** Microsoft 365 organizations would rebuild the plumbing in Power Automate (see the enhancements catalog).
- **Apps Script limits.** Runs stop after about 5 minutes. Larger batches continue on the next run.

## Tech

- Google Apps Script (V8), with permissions listed in [`appsscript.json`](src/appsscript.json)
- Google Sheets (dashboard and data), Google Drive (evidence and policies), Gmail (reminders)
- Claude API (Messages API) with PDF and image input, prompt caching and JSON responses
- No servers, no database, nothing to host

| File | Purpose |
|---|---|
| `src/Config.gs` | Settings, sheet headers, shared helpers |
| `src/Claude.gs` | Claude API wrapper with retry and backoff |
| `src/Setup.gs` | Menu, workbook and folder setup, control crosswalk seed, triggers |
| `src/Evidence.gs` | Freshness scan, Claude evidence review, owner reminders |
| `src/Questionnaire.gs` | Answer drafting, knowledge pack, answer library loop |

**Setup:** [`docs/SETUP.md`](docs/SETUP.md) (about 15 minutes)
**What's next:** [`docs/ENHANCEMENTS.md`](docs/ENHANCEMENTS.md), a catalog of optional improvements, led by evidence collection: acceptance criteria, direct API collection, Jira, a summary dashboard and a PBC export

## Related projects

- **[AI Use Case Risk Assessment](https://github.com/cmp2627/ai-use-case-risk-assessment)**: a rules-based intake and risk-tiering tool for AI use cases.
- **AI vendor assessment** (planned): a separate third-party risk project for AI vendors. Completed assessments become evidence for control TP-01 in this hub.

## Author

**Christine Portieles**, CISA, CISM · Juris Master, Cybersecurity, Privacy & Technology Risk Management (FSU College of Law)

## How this was built

I set the direction and made the design decisions: which workflows to automate, the split between calculated freshness and AI judgment, the auditor-style review standard, the rule that drafts come only from approved sources, the human approval step, and the control crosswalk. I built it with Claude as an AI coding assistant, and I review and approve every change.

## Credit and use

Free to use and adapt. If you reference or build on this work, please credit **Christine Portieles** and link back to this repository.
