# Setup Guide

This guide covers installation and first use of the GRC Automation Hub. Allow approximately 30 minutes. For day-to-day operation after setup, refer to [HOW_TO_USE.md](HOW_TO_USE.md). Before deploying with real evidence, read [SECURITY.md](SECURITY.md).

## Prerequisites

| Requirement | Notes |
|---|---|
| **Google account** | A personal Google account is suitable for evaluation. For organizational use, a Google Workspace account is recommended, and the Workspace administrator must permit Apps Script and calls to external services |
| **Claude Console account** | Created at [console.anthropic.com](https://console.anthropic.com). This account is separate from a Claude.ai subscription and is billed per use |
| **Supported browser** | Chrome, Edge or Safari. See *Authorization issues* if the permission screen fails to appear |

**Cost.** The Claude API is billed according to the amount of text processed. Evaluating the hub with the sample data typically costs a few cents. Ongoing costs depend on the number and size of evidence files. Refer to Anthropic's current pricing before budgeting.

## 1. Create a Claude API key

1. Sign in to the [Claude Console](https://console.anthropic.com).
2. Under **Billing**, add a payment method and purchase a small amount of credit.
3. Under **Limits**, set a **monthly spend limit** appropriate for the evaluation (for example, a few dollars). This prevents unexpected charges.
4. Open **API Keys** and select **Create Key**.
   - If the Console asks where the code will run, select **Your own machine** (or the option that issues a standard API key). Options for cloud or workload identity federation are not required for this project.
   - Name the key descriptively (for example, `grc-hub`).
   - Set an **expiration date** in line with your organization's key management practice (for example, 90 days).
5. Copy the key immediately. The Console displays it only once.

**Do not share the API key** in email, chat, documents or source control. It is stored only in the script's settings (step 4).

The Console's screens may change over time. If the wording differs from the above, select the options that produce a standard API key.

## 2. Create the workbook and script project

1. While signed in to the Google account that will own the hub, create a new Google Sheet and name it (for example, **GRC Automation Hub**).
2. Select **Extensions › Apps Script**. A script editor opens with a file named `Code.gs`.
3. **Name the project before doing anything else.** Select **Untitled project** at the top of the editor and rename it (for example, **GRC Automation Hub**). Running an unnamed project can cause an "unknown error" during authorization.

## 3. Add the code

The project requires five script files and one manifest file. For each file below:

1. Open the file's link. It displays plain code only.
2. Select all (**Ctrl/Cmd+A**) and copy (**Ctrl/Cmd+C**).
3. In the script editor, open or create the matching file, select all of its contents, including the default `function myFunction() {}` placeholder, and paste (**Ctrl/Cmd+V**).
4. Save (**Ctrl/Cmd+S**).

| Script file | Source |
|---|---|
| **Config** (rename `Code.gs`) | [src/Config.gs](https://raw.githubusercontent.com/cmp2627/grc-automation-hub/main/src/Config.gs) |
| **Claude** | [src/Claude.gs](https://raw.githubusercontent.com/cmp2627/grc-automation-hub/main/src/Claude.gs) |
| **Setup** | [src/Setup.gs](https://raw.githubusercontent.com/cmp2627/grc-automation-hub/main/src/Setup.gs) |
| **Evidence** | [src/Evidence.gs](https://raw.githubusercontent.com/cmp2627/grc-automation-hub/main/src/Evidence.gs) |
| **Lifecycle** | [src/Lifecycle.gs](https://raw.githubusercontent.com/cmp2627/grc-automation-hub/main/src/Lifecycle.gs) |

To create a new file, select **+** beside **Files**, choose **Script**, and enter the name without the `.gs` extension.

**Manifest (recommended).** Under **Project Settings** (gear icon), enable *Show "appsscript.json" manifest file in editor*. Replace the contents of `appsscript.json` with [src/appsscript.json](https://raw.githubusercontent.com/cmp2627/grc-automation-hub/main/src/appsscript.json), and change `timeZone` from `Etc/UTC` to the local time zone (for example, `America/New_York`) so that scheduled runs occur at local times.

**Verification.** Every file should begin with a comment block (or `{` for the manifest), and no file should contain `myFunction`.

The **Deploy** button is not used. The hub runs from the workbook and the script editor.

Users familiar with the command line may instead use [clasp](https://github.com/google/clasp) to push the `src/` folder to the project.

## 4. Store the API key

1. In the script editor, select **Project Settings** (gear icon).
2. Under **Script Properties**, select **Add script property**.
3. Enter the property name `ANTHROPIC_API_KEY` exactly as shown, and paste the API key as the value.
4. Select **Save script properties**.

The key is stored in the script project only and never appears in the workbook. Anyone with edit access to the script project can view Script Properties; limit edit access accordingly.

## 5. Authorize and test the connection

1. In the script editor, open **Claude**, select **testClaudeConnection** from the function list, and select **Run**.
2. Google requests authorization:
   1. Select **Review permissions** and choose **the same Google account that owns the workbook**.
   2. Google displays *"Google hasn't verified this app."* This is expected for scripts created by the user and not published to others. Select **Advanced**, then **Go to [project name] (unsafe)**.
   3. Review the requested access and select **Allow**.
3. The execution log should show **Execution completed** and the message **Claude says: OK**.

**Requested access**

| Access | Purpose |
|---|---|
| Google Sheets | Read and update the workbook |
| Google Drive | Create evidence folders, read evidence files, move set-aside files |
| Google Docs | Read evidence stored as Google Docs |
| External requests | Send evidence to the Claude API for assessment |
| Send email as the user | Send reminders, owner notices and digests. This permission cannot read the mailbox |
| Run when the user is not present | Run the daily and weekly schedule |
| Display content in Google applications | Show the menu and status messages |

## 6. Build the workbook

1. Return to the workbook and reload it (**F5**).
2. After a few seconds, a **GRC Automation** menu appears beside **Help**.
3. Select **GRC Automation › Set up workbook & Drive folders**. This:
   - creates the **Controls** and **Evidence Log** tabs
   - adds 13 controls crosswalked to ISO 27001, SOC 2, HIPAA and PCI DSS
   - creates `My Drive › GRC Evidence Hub › Evidence`, with one folder per control

This command may be rerun at any time. It adds anything missing without altering existing data.

## 7. Configure the hub

1. **Control owners.** On the Controls tab, enter each control owner's email address in **Owner Email**.
2. **Email domain restriction (recommended).** In **Config**, set `ALLOWED_EMAIL_DOMAINS` to your organization's email domain (for example, `'example.com'`). The script will then refuse to send email to any address outside that domain.
3. **Review digest recipients.** In **Config**, enter the reviewers' email addresses in `GRC_REVIEWERS`, separated by commas (for example, `'reviewer@example.com, backup@example.com'`), then save. If left blank, the digest goes to the account that runs the script.
4. **Evidence requirements.** Rewrite **Evidence Required** for each control as acceptance criteria (see the [crosswalk guide](CONTROL_CROSSWALK.md#adding-controls)).
5. **Additional controls.** Add new rows to the Controls tab, then rerun **Set up workbook & Drive folders** (or run `addFoldersForNewControls`) to create their folders.

## 8. Grant access to others

| Person | Access required | How to grant |
|---|---|---|
| **Control owner** | **Editor** access to their control's folder only | In Google Drive, open `GRC Evidence Hub › Evidence`, right-click the control's folder, select **Share**, and add the owner as an Editor. In the same dialog, open **Settings** (gear icon) and clear *Editors can change permissions and share* |
| **Reviewer or backup reviewer** | **Editor** access to the workbook | In the workbook, select **Share** and add the reviewer as an Editor |

**Security requirements**

- **Never grant control owners access to the workbook.** Workbook editors can open the script, read the API key and change the code, which runs with the authorizing account's access. Grant workbook access to trusted reviewers only.
- **Share individual control folders only.** Never share the `GRC Evidence Hub` or `Evidence` folder itself with control owners.
- **Never use link sharing** ("Anyone with the link") on the workbook or any hub folder.

See [SECURITY.md](SECURITY.md) for the full security guidance.

## 9. Evaluate with the sample data (optional)

The [`sample-data`](../sample-data) folder contains evidence for a fictional company, designed to produce each status and verdict. Follow the instructions in [sample-data/README.md](../sample-data/README.md) to upload the files and compare the results with the expected outcomes.

## 10. What to expect after the first scan

Select **GRC Automation › Scan evidence freshness**, then **Review new evidence with Claude**.

Every control with evidence initially reports **Current — needs review**. This is by design: a control reports **Current** only after a reviewer accepts its evidence. Claude's assessment alone never changes a control to Current. See [HOW_TO_USE.md](HOW_TO_USE.md) for the review procedure.

## 11. Enable the schedule and email

1. Select **GRC Automation › Install daily/weekly triggers**:

   | Schedule | Function |
   |---|---|
   | Daily, 6:00 a.m. | `scanEvidence` |
   | Daily, 7:00 a.m. | `reviewNewEvidence` |
   | Monday, 8:00 a.m. | `sendReminders` (owner reminders) |
   | Monday, 9:00 a.m. | `sendReviewDigest` (reviewer digest) |

2. Email starts in **dry-run mode**. Reminders, owner notices and the review digest are written to the execution log (**Executions** in the script editor) and are not sent.
3. To test real delivery, set every **Owner Email** and `GRC_REVIEWERS` to your own address, set `DRY_RUN_EMAILS: false` in **Config**, save, and run each email function once from the menu.
4. When the content is confirmed, restore the actual owner and reviewer addresses.

## Settings reference (`Config.gs`)

| Setting | Default | Description |
|---|---|---|
| `MODEL` | `claude-sonnet-5-5` | Claude model used for assessments |
| `DUE_SOON_DAYS` | 14 | Days before expiry at which a control reports *Due Soon* |
| `ALLOWED_EMAIL_DOMAINS` | blank | When set, email is sent only to addresses in these domains (comma-separated) |
| `GRC_REVIEWERS` | blank | Review digest recipients, comma-separated. Blank sends the digest to the account that runs the script |
| `DRY_RUN_EMAILS` | true | When true, reminders, owner notices and digests are logged rather than sent |
| `REVIEWS_PER_RUN` | 10 | Maximum files assessed per run (Apps Script runs are limited to 6 minutes) |
| `MAX_FILE_BYTES` | 10 MB | Files above this size are flagged for manual review |

## Maintenance

**Updating to a new version.** Copy the changed files from the repository into the script editor (step 3), save, and rerun **Set up workbook & Drive folders** to add any new columns or menu items. Existing data is preserved.

**API key expiry.** When the key expires, assessments report *Error* with `Claude API error 401`, while freshness scans and reminders continue. Create a new key (step 1), replace the value of `ANTHROPIC_API_KEY` (step 4), and run **Review new evidence with Claude**; errored files are retried automatically. Delete the expired key in the Console.

**Pausing or removing the schedule.** In the script editor, select **Triggers** (clock icon) and delete the triggers. Rerun **Install daily/weekly triggers** to resume.

## Organizational deployment

Read [SECURITY.md](SECURITY.md) before deploying with real evidence. In summary:


- **Obtain approval.** Evidence files are sent to the Claude API for assessment. Confirm the arrangement with security and legal, and use an organization-approved API key.
- **Use a dedicated account.** Run the hub under a shared GRC or service account rather than an individual's account. Scheduled runs use the authorizing account and stop if that account loses access.
- **Administrator controls.** Workspace administrators can disable Apps Script, block external requests or apply data loss prevention rules. If authorization fails, consult the administrator.
- **Regulated data.** Exclude protected health information and cardholder data from the assessment step, or redact it before upload.

## Troubleshooting

**Authorization issues**

| Symptom | Resolution |
|---|---|
| "An unknown error has occurred" when running a function | Name the project (step 2). If the error persists, sign out of other Google accounts in the browser, or use a private window signed in to one account only |
| The permission screen does not appear | Allow pop-ups for `script.google.com`. In Edge, add `script.google.com` and `accounts.google.com` as tracking prevention exceptions. Alternatively, authorize from the workbook by selecting any **GRC Automation** menu item |
| "Google hasn't verified this app" | Expected. Select **Advanced**, then **Go to [project name] (unsafe)** |

**Code issues**

| Symptom | Resolution |
|---|---|
| A function does not appear in the function list | Open the file containing the function and save it. If it still does not appear, the code was not fully pasted; repeat step 3 for that file |
| "Add ANTHROPIC_API_KEY…" | The script property is missing or misspelled (step 4) |
| "Claude API error 401" | The API key is invalid, revoked or expired |
| "Claude API error" mentioning billing or credit | Add credit in the Claude Console |

**Results**

| Symptom | Resolution |
|---|---|
| Status shows **No Access** | The script's account cannot open the folder. Restore sharing or check Drive restrictions |
| Assessment shows **Error** | The run could not complete (for example, a temporary API issue or a file with downloads disabled). Errored files are retried on the next run |
| Assessment shows **Manual Review** | The file type is not supported (for example, .zip or .xlsx) or the file exceeds the size limit. Review the file directly |
| Assessment stops partway | The 6-minute run limit was reached. Run it again to continue |
| Emails are not received | `DRY_RUN_EMAILS` is set to `true`; check **Executions** for the logged messages |
