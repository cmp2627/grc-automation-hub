# How to Use the GRC Automation Hub

This guide describes the day-to-day operation of the GRC Automation Hub. For first-time installation, refer to [SETUP.md](SETUP.md).

## Governing principle

**Every piece of evidence is reviewed by a person.** Claude provides a first-pass assessment, but its verdict never changes a control's status to *Current*. A control is reported as *Current* only after a reviewer has accepted its evidence.

## Roles and responsibilities

| Role | Responsibilities |
|---|---|
| **GRC reviewer** | Reviews all submitted evidence, records a disposition for each file, and approves notices to control owners |
| **Backup reviewer** | Performs the reviewer's duties during the reviewer's absence; requires Editor access to the workbook |
| **Control owner** | Submits evidence to the designated control folder by the due date |
| **Automation (Apps Script)** | Calculates evidence freshness, logs new and modified files, requests Claude's assessment, and sends scheduled reminders and digests |
| **Claude** | Provides a first-pass assessment of each file (Sufficient, Partial or Insufficient). Claude's assessment informs the reviewer but does not determine status |

## Scheduled activity

Once the schedule is enabled (*GRC Automation › Install daily/weekly triggers*), the following run without manual action:

| Schedule | Activity | Recipients |
|---|---|---|
| **Daily, 6:00 a.m.** | Scan: updates the status of each control and logs new or modified files | No one; results are recorded in the workbook |
| **Daily, 7:00 a.m.** | Claude assessment of new and modified files | No one; results are recorded in the workbook |
| **Monday, 8:00 a.m.** | Reminders for evidence that is due, overdue or missing | Control owners |
| **Monday, 9:00 a.m.** | Review digest: evidence awaiting a disposition, oldest first, and notices awaiting approval | GRC reviewer(s) |

No communication about the quality of a control owner's evidence is sent without a reviewer's approval.

## Control statuses

| Status | Definition | Required action |
|---|---|---|
| **Current** | Evidence is within its required frequency and has been accepted by a reviewer | None |
| **Current — needs review** | Evidence is within its required frequency but has not been accepted by a reviewer. This includes evidence that Claude assessed as Sufficient, evidence not yet assessed, and accepted evidence that was subsequently modified | Review and record a disposition |
| **Due Soon** | Accepted evidence will expire within 14 days | Control owner is reminded automatically |
| **Due Soon — needs review** | Evidence will expire within 14 days and has not been accepted | Review and record a disposition |
| **Overdue** | Evidence has exceeded its required frequency | Control owner is reminded automatically; escalate if the condition persists |
| **Missing** | No evidence has been submitted | Control owner is reminded automatically |
| **No Access** | The automation cannot open the control's folder | Restore the folder's sharing settings |

The **Latest Evidence** link opens the most recent file, and **Open folder** displays the control's full evidence history. The **Claude Review** column shows Claude's most recent assessment for reference.

## Evidence Log reference

The Evidence Log records every file the hub has found, Claude's assessment, and the reviewer's decision. Each file receives a new row when it is first found and again whenever it is modified. In workbooks created with an earlier version, newer columns are added at the right end, so the column order may differ from the order below.

**File details (completed by the automation)**

| Column | Description |
|---|---|
| **Logged At** | Date and time the scan recorded the row |
| **Event** | *New file* when first found; *Changed after review* when a logged file was later modified |
| **Control ID** | The control whose folder contains the file |
| **File Name** | Name of the file as submitted |
| **File URL** | Link to open the file |
| **File ID** | Google Drive identifier used by the automation |
| **Uploaded** | Date the file was added to Google Drive; used to calculate freshness |
| **Modified** | Date the file was last changed when the row was recorded |
| **Owner** | Google account that owns the file |

**Claude's assessment (completed by the automation)**

| Column | Description |
|---|---|
| **Claude Verdict** | *Sufficient*, *Partial* or *Insufficient*; or *Error* or *Manual Review* when no assessment was possible |
| **Period Covered** | The period the evidence appears to cover |
| **Claude Notes** | What the evidence shows, its gaps, and what an auditor would likely request |

**Reviewer decision**

| Column | Completed by | Description |
|---|---|---|
| **Disposition** | Reviewer (dropdown) | *Accepted*, *Superseded*, *Rejected* or *Uploaded in error*. Only *Accepted* allows a control to report as *Current* |
| **Disposition Reason** | Reviewer | The basis for the decision. Required for any disposition other than *Accepted* |
| **Disposition By** | Automation | Account of the reviewer who applied the decision |
| **Disposition At** | Automation | Date and time the decision was applied. Once completed, the decision is not applied again |

**Owner notice**

| Column | Completed by | Description |
|---|---|---|
| **Owner Notice** | Automation drafts; reviewer edits | For *Rejected* and *Uploaded in error* only: the message to the control owner, beginning with `To:` and `Subject:` lines |
| **Notice Status** | Reviewer (dropdown); automation updates | *Draft* (awaiting review), *Approved* (ready to send), *Not needed* (will not be sent) or *Sent* (set by the automation) |
| **Notice Sent At** | Automation | Date and time the notice was sent |

The reviewer completes only **Disposition**, **Disposition Reason**, **Owner Notice** (edits) and **Notice Status**. Together, the reviewer decision and owner notice columns form the audit trail of what was decided, why, by whom, when, and what the control owner was told.

## Weekly review procedure

1. Review the Monday digest, which lists evidence awaiting a disposition in order of age.
2. Open the **Evidence Log** and locate each row without a **Disposition**. For each row:
   1. Open the file using the **File URL** link and read Claude's **Notes**.
   2. Select a **Disposition**. For any disposition other than *Accepted*, enter a **Disposition Reason**.
3. Select **GRC Automation › Apply evidence dispositions**.
4. Review any notices to control owners that were drafted (see *Notifying a control owner*).
5. Select **GRC Automation › Send approved owner notices**.

## Recording a disposition

| Disposition | Use when | Result |
|---|---|---|
| **Accepted** | The evidence satisfies the control requirement | The reviewer's acceptance is recorded, and the control may report as *Current* |
| **Superseded** | A newer file replaces the evidence | The file is moved to the control's `_Superseded` folder |
| **Rejected** | The evidence does not satisfy the requirement (for example, incorrect period or incomplete scope) | The file is moved to `_Superseded`, and a notice to the control owner is drafted |
| **Uploaded in error** | The file is not evidence for this control | The file is moved to `_Superseded`, and a notice to the control owner is drafted |

Files are never deleted by the automation. The `_Superseded` folder retains each file for the record and is excluded from the freshness scan. If a file contains data that must be removed (for example, cardholder data), the reviewer deletes it manually in Google Drive and documents the reason in the **Disposition Reason** field.

## Notifying a control owner

1. After dispositions are applied, each rejected file's row contains a drafted message in **Owner Notice**, with **Notice Status** set to *Draft*.
2. Review and edit the message in the cell. The first line shows the recipient (`To: …`), and the second line shows the subject (`Subject: …`); the remaining text is the message body. Confirm the recipient before approving, because the notice is sent only to the address on the `To:` line.
3. Set **Notice Status** to:
   - **Approved**, to send the notice
   - **Not needed**, if the matter will be handled by other means
4. Select **Send approved owner notices**. Each notice sent is marked **Sent** and time-stamped.

Setting a notice to *Approved* does not send it. Notices are sent only when the reviewer runs *Send approved owner notices*, and an approved notice may be returned to *Draft* at any time before it is sent.

## Planned absences

Before a period of leave, the reviewer should:

- Confirm that the backup reviewer has Editor access to the workbook.
- Add the backup reviewer's email address to `GRC_REVIEWERS` in **Config** (comma-separated) so that the backup receives the Monday digest.
- Resolve any notices in *Draft* status or brief the backup reviewer on them.

Scheduled activity continues during the reviewer's absence under the authorizing account. In an organizational deployment, the automation should run under a shared GRC account so that it does not depend on an individual's access.

## Guidance for control owners

The following instructions may be distributed to control owners:

> **Submitting compliance evidence**
> 1. Open the control's evidence folder using the link provided in the reminder email.
> 2. Upload a new file each time evidence is due. Do not edit or replace previously submitted files, as they form part of the audit record.
> 3. Where possible, include the period in the file name (for example, `AC-01 2027-Q1 access review.pdf`).
> 4. If the GRC team requests a replacement, upload the new file to the same folder. The GRC team will manage the original.

## Menu reference

| Menu item | Function |
|---|---|
| Set up workbook & Drive folders | Initial configuration. May be rerun at any time to add missing tabs, folders, columns and formatting without altering existing data |
| Scan evidence freshness | Updates control statuses and logs new or modified files |
| Review new evidence with Claude | Requests Claude's assessment of files not yet assessed (up to 10 per run) |
| Send owner reminders | Sends reminders for evidence that is due, overdue or missing |
| Apply evidence dispositions | Applies recorded dispositions, sets aside superseded and rejected files, and drafts owner notices |
| Send approved owner notices | Sends only notices with a status of *Approved* |
| Send review digest now | Sends the reviewer digest immediately |
| Install daily/weekly triggers | Enables the scheduled activity |

## Frequently asked questions

**What happens when a control owner modifies a file after it has been accepted?**
The scan records a *Changed after review* entry, Claude assesses the file again, and the control reports *needs review* until a reviewer accepts it again. Evidence freshness is unaffected, because it is based on the original upload date.

**What should be done when evidence is uploaded to the wrong folder?**
Move the file to the correct control's folder in Google Drive. The next scan records it under that control.

**What do the assessment results *Error* and *Manual Review* indicate?**
*Error* indicates that the assessment could not be completed; it is retried automatically on the next run. *Manual Review* indicates that the file type is not supported (for example, .zip or .xlsx) or that the file exceeds 10 MB. In either case, the reviewer assesses the file directly and records a disposition.

**Why are emails not being delivered?**
Confirm the value of `DRY_RUN_EMAILS` in **Config**. While it is set to `true`, reminders, notices and digests are recorded in the execution log and are not sent.
