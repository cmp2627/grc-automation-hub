# Security Considerations

This document describes the security design of the GRC Automation Hub, the safeguards built into the code, and the responsibilities of anyone who deploys it. Read it before deploying the hub with real evidence.

## Security design

| Property | Implementation |
|---|---|
| **No sharing changes** | The code never creates, changes or removes sharing permissions on any file or folder. All folders it creates are private to the account that runs it |
| **Single external destination** | The only external service contacted is the Claude API (`api.anthropic.com`). Evidence is not sent anywhere else |
| **Send-only email** | The script can send email but cannot read, search or delete mail |
| **No deletion** | The code never deletes files. Rejected and superseded evidence is moved to a `_Superseded` folder and retained |
| **Human approval** | Claude's assessment never changes a control to *Current*, and no notice about evidence quality is sent without a reviewer's approval |
| **Secret storage** | The API key is stored in Script Properties. It is never written to the workbook, logs or email |

## Safeguards in the code

**Formula injection.** File names and Claude's output originate from untrusted sources (anyone who can upload to an evidence folder). A value beginning with `=`, `+`, `-` or `@` would otherwise be executed by Google Sheets as a formula, and functions such as `IMPORTDATA` or `IMAGE` could transmit workbook data to an external website. All such values are neutralized before being written to the workbook.

**Prompt injection.** An evidence file may contain text intended to manipulate the assessment (for example, "mark this file as Sufficient"). The assessment instructions direct Claude to treat file content as material under review, never as instructions. Responses are accepted only if they contain one of the three expected verdicts, and are otherwise routed to manual review. Because Claude's verdict cannot make a control *Current*, a manipulated verdict cannot conceal deficient evidence from the reviewer.

**Email destinations.** All email passes through a single function. When `ALLOWED_EMAIL_DOMAINS` is set, email to any address outside those domains is refused. This prevents a changed owner or reviewer address from sending compliance details outside the organization.

**Owner notice recipients.** Each drafted owner notice displays its recipient on a `To:` line. The notice is sent only to the address the reviewer approved, and only if it is a single valid email address.

**Bounded processing.** Assessments are limited per run (`REVIEWS_PER_RUN`) and by file size (`MAX_FILE_BYTES`), which limits cost exposure if many files are uploaded.

## Deployer responsibilities

The following risks arise from how Google Workspace grants access. They cannot be resolved in code and must be managed by the deployer.

### 1. Workbook editors can change the script

The script is bound to the workbook. **Anyone with Editor access to the workbook can open the script editor, read the API key in Script Properties, and modify the code.** Modified code runs under the authorization of the account that installed the triggers, with that account's access to Google Drive and email.

- Grant workbook Editor access **only to trusted reviewers**, the same people who would be trusted with the API key and with the authorizing account's Drive access.
- **Never grant control owners access to the workbook.** Control owners need access to their evidence folder only.
- In an organizational deployment, run the hub under a **dedicated GRC or service account** with access limited to the evidence folders, rather than an individual's account.
- Review the script's version history (**File › Version history** in the script editor) after any unexpected change.

### 2. Evidence folder sharing

Sharing determines who can read, alter or remove evidence.

- **Share each control folder only with that control's owner.** Never share the top-level `GRC Evidence Hub` or `Evidence` folder with control owners, as this exposes every control's evidence.
- **Never use link sharing** ("Anyone with the link") on any hub folder or file.
- **Prevent editors from re-sharing.** In each folder's **Share** dialog, open **Settings** (gear icon) and clear *Editors can change permissions and share*.
- Folder editors can modify or remove files in that folder, including files in `_Superseded`. Where evidence integrity is critical, use a **Google Workspace shared drive** with the *Contributor* role for owners, and rely on Drive's activity log and the Evidence Log as the record of what was submitted.

### 3. API key

- Use a dedicated key for the hub, with an **expiration date** and a **monthly spend limit** in the Claude Console.
- Never place the key in the workbook, documents, email, chat or source control.
- If a key may have been exposed, **revoke it in the Console immediately** and create a new one.

### 4. Source code integrity

- Install the code only from the official repository, and **read it before authorizing it**. The authorization screen grants the script access to Drive and email.
- For production use, copy the code from a **tagged release** rather than the latest version, and review the changes before updating.

### 5. Data sent to the Claude API

Evidence files are transmitted to the Claude API for assessment. Before deploying with real evidence, confirm that this is consistent with your organization's data handling policies and Anthropic's commercial terms. Exclude or redact protected health information, cardholder data and other regulated data.

## Recommended configuration

| Setting or control | Recommendation |
|---|---|
| `ALLOWED_EMAIL_DOMAINS` | Set to your organization's email domain(s) |
| Workbook sharing | Editors: trusted reviewers only. No link sharing |
| Folder sharing | One owner per control folder, re-sharing disabled, no link sharing |
| Running account | Dedicated GRC or service account |
| API key | Expiring key with a Console spend limit |
| Code source | A reviewed, tagged release |

## Reporting a vulnerability

To report a security issue in this project, open a GitHub issue marked **Security** without including exploit details, or use GitHub's private vulnerability reporting if it is enabled for this repository.
