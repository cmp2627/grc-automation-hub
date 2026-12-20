# Setup

About 15 minutes. You need a Google account (personal Gmail or Google Workspace) and a Claude API key from [console.anthropic.com](https://console.anthropic.com).

## 1. Create the project

1. Create a new Google Sheet, for example "GRC Automation Hub".
2. Open **Extensions › Apps Script**.
3. Create one script file for each `.gs` file in `src/` (`Config`, `Claude`, `Setup`, `Evidence`, `Lifecycle`) and paste in its contents.
4. Optional: under **Project Settings**, turn on *Show "appsscript.json" manifest file in editor* and replace it with [`src/appsscript.json`](../src/appsscript.json). This pins the exact permissions the script asks for. Change `timeZone` to your own (for example `America/Chicago`) so scheduled runs happen at your local 6am.
5. Save.

Prefer the command line? [clasp](https://github.com/google/clasp) can push the `src/` folder straight to the project.

## 2. Add your API key

**Project Settings › Script Properties › Add property**

| Property | Value |
|---|---|
| `ANTHROPIC_API_KEY` | your Claude API key |

The key stays in the script project and never appears in the Sheet. Anyone with edit access to the script can see Script Properties, so limit who can edit it.

## 3. Authorize and test

In the editor, choose `testClaudeConnection` and click **Run**. Google asks you to approve the permissions (Sheets, Drive, Docs, external requests, email, triggers). A pop-up should then say `Claude says: OK`.

## 4. Build the workbook

Reload the Sheet. A **GRC Automation** menu appears. Run **Set up workbook & Drive folders**. This:

- creates the Controls and Evidence Log tabs
- seeds 13 crosswalked controls
- creates `My Drive › GRC Evidence Hub › Evidence` with one folder per control

## 5. Make it yours

- Fill in **Owner Email** for each control.
- Set the **review digest recipients**. In **Config**, enter the reviewers' email addresses in `GRC_REVIEWERS`, separated by commas (for example, `'you@example.com, backup@example.com'`), then save. If left blank, the digest goes to the account that runs the script.
- Rewrite **Evidence Required** as acceptance criteria (see the [crosswalk guide](CONTROL_CROSSWALK.md#adding-controls)).
- Add controls as new rows, then run `addFoldersForNewControls`.

## 6. Turn on the schedule

Run **Install daily/weekly triggers**:

| When | What |
|---|---|
| Daily, 6am | `scanEvidence` |
| Daily, 7am | `reviewNewEvidence` |
| Monday, 8am | `sendReminders` (owner reminders) |
| Monday, 9am | `sendReviewDigest` (reviewer digest) |

Reminders start in **dry-run mode**: the email text is written to **Executions** in the script editor and nothing is sent. The same setting applies to owner notices and the review digest. When the text looks right, set `DRY_RUN_EMAILS: false` in `Config.gs`.

## 7. Replacing and rejecting evidence

1. On the **Evidence Log**, choose a **Disposition** for the file (Accepted, Superseded, Rejected, Uploaded in error) and type a **Disposition Reason**.
2. Run **GRC Automation › Apply evidence dispositions**. Superseded and rejected files move to the control's `_Superseded` folder, which the scan ignores. Nothing is deleted.
3. For rejected files, read and edit the drafted notice in **Owner Notice**, then set **Notice Status** to **Approved** (or **Not needed**).
4. Run **GRC Automation › Send approved owner notices**.

## Settings (`Config.gs`)

| Setting | Default | Meaning |
|---|---|---|
| `MODEL` | `claude-sonnet-5-5` | Claude model used |
| `DUE_SOON_DAYS` | 14 | Days before the due date that a control turns *Due Soon* |
| `GRC_REVIEWERS` | blank | Emails for the weekly review digest, comma-separated. Blank sends it to the script owner. Add a backup reviewer for time off |
| `DRY_RUN_EMAILS` | true | Log reminder, owner-notice and digest emails instead of sending them |
| `REVIEWS_PER_RUN` | 10 | Evidence files reviewed per run (Apps Script stops after 6 minutes) |
| `MAX_FILE_BYTES` | 10 MB | Larger files are flagged for manual review |

## Running it at a company

- **Get approval first.** Evidence files are sent to the Claude API. Use an organization-approved API key and confirm with security and legal.
- **Run it from a dedicated GRC or service account,** not a personal one. Scheduled runs act as the person who installed the triggers, and they stop when that person leaves.
- **Workspace admins can block it.** Admins can turn off Apps Script, block calls to outside services, or apply data loss prevention rules. If setup won't authorize, check with IT.
- **Keep regulated data out.** Keep PHI and cardholder data out of the review step, or redact it first.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `Add ANTHROPIC_API_KEY…` | The Script Property is missing or misspelled |
| `Claude API error 401` | The key is invalid or revoked |
| Status shows **No Access** | The script account can't open that folder; share it or check Drive restrictions |
| Review shows **Error** | The file has *viewers can't download* turned on, or was deleted |
| Review shows **Manual Review** | An unsupported file type (for example, .zip or .xlsx) or a file over the size limit |
| Review stops partway | Time limit reached; run it again to continue |
