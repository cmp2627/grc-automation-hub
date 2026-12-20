# How to use the GRC Automation Hub

This guide is for the people who run the hub day to day. For first-time installation, see [SETUP.md](SETUP.md).

## Who does what

| Role | What they do |
|---|---|
| **GRC reviewer** (you) | Reviews evidence, decides whether it's acceptable, approves owner notices |
| **Backup reviewer** | Covers reviews while you're away. Needs Editor access to the Sheet |
| **Control owners** | Upload evidence to their control's folder when it's due |
| **The script** | Checks dates, logs files, gets Claude's first-pass review, sends reminders and digests |
| **Claude** | Reads each new file and gives a first-pass verdict: Sufficient, Partial or Insufficient. Never makes the final call |

## What runs on its own

Once triggers are installed (*GRC Automation › Install daily/weekly triggers*):

| When | What happens | Who hears about it |
|---|---|---|
| **Daily, 6am** | Scan: updates every control's status and logs new or edited files | Nobody, it updates the Sheet |
| **Daily, 7am** | Claude reviews new and edited files | Nobody, verdicts go to the Sheet |
| **Monday, 8am** | Owner reminders for due, overdue and missing evidence | Control owners |
| **Monday, 9am** | Review digest: evidence waiting for you, oldest first, plus notices to approve | GRC reviewer(s) |

Nothing is ever sent to an owner about the *quality* of their evidence unless a reviewer approves it.

## Reading the Controls tab

| Status | Meaning | What to do |
|---|---|---|
| **Current** | Fresh evidence, and either Claude found it Sufficient or a reviewer accepted it | Nothing |
| **Current — needs review** | Fresh evidence that no one has signed off on: Claude found gaps, hasn't reviewed it yet, or the file was edited | Review it (below) |
| **Due Soon** / **Due Soon — needs review** | Evidence expires within 14 days | Owner reminders go out automatically; review if flagged |
| **Overdue** | Evidence is past its frequency | Owner reminders go out automatically; follow up if it keeps happening |
| **Missing** | No evidence in the folder | Owner reminders go out automatically |
| **No Access** | The script can't open the folder (moved, unshared or restricted) | Fix the folder's sharing |

Click **Latest Evidence** to open the file and **Open folder** to see its history. The **Claude Review** column shows the latest verdict and notes.

## Your weekly routine

1. **Read the Monday digest.** It lists evidence waiting for your decision, oldest first.
2. **Open the Evidence Log** and work through rows with no **Disposition**. For each one:
   - Open the file (**File URL**) and read Claude's **Notes**.
   - Choose a **Disposition** and, unless you're accepting, type a **Disposition Reason**.
3. Run **GRC Automation › Apply evidence dispositions**.
4. **Review any drafted owner notices** (see below).
5. Run **GRC Automation › Send approved owner notices**.

## Making a decision on a file

| Disposition | Use when | What the script does |
|---|---|---|
| **Accepted** | The evidence meets the requirement | Records your sign-off. The control can show **Current** |
| **Superseded** | A newer file replaces it | Moves it to the control's `_Superseded` folder |
| **Rejected** | Wrong period, missing scope, doesn't meet the requirement | Moves it to `_Superseded` and drafts a notice to the owner |
| **Uploaded in error** | Wrong file entirely | Moves it to `_Superseded` and drafts a notice to the owner |

Nothing is ever deleted. `_Superseded` keeps the file on record, and the scan ignores it. If a file contains data that must be removed, such as cardholder data, delete it yourself in Drive and note why in the **Disposition Reason**.

## Telling an owner their evidence isn't acceptable

1. After **Apply evidence dispositions**, a rejected file's row has a drafted message in **Owner Notice** and **Notice Status** set to *Draft*.
2. Click the cell and edit the text. The first line is the subject (`Subject: …`), and the rest is the email body.
3. Set **Notice Status**:
   - **Approved** to send it
   - **Not needed** if you'll handle it another way
4. Run **Send approved owner notices**. Each sent notice is stamped **Sent** with the time.

Approving doesn't send anything by itself, and you can change *Approved* back to *Draft* any time before sending.

## Before you're out of office

- Make sure your **backup reviewer** has Editor access to the Sheet.
- Add their email to `GRC_REVIEWERS` in **Config** (comma-separated) so they get the Monday digest.
- Clear any notices sitting in *Draft*, or tell your backup they're there.
- Scheduled runs use your account's authorization and keep running while you're away. At a company, run the hub from a shared GRC account so it doesn't depend on one person.

## Instructions to share with control owners

> **How to submit compliance evidence**
> 1. Open your control's folder (link in your reminder email).
> 2. **Upload a new file** each time evidence is due. Don't edit or replace an old file, because the old one is part of the audit history.
> 3. Put the period in the file name if you can, for example `AC-01 2027-Q1 access review.pdf`.
> 4. If the GRC team asks for a replacement, upload the new file to the same folder. They'll take care of the old one.

## Menu reference

| Menu item | What it does |
|---|---|
| Set up workbook & Drive folders | First-time setup. Safe to rerun: it adds missing tabs, folders, columns and colors without touching your data |
| Scan evidence freshness | Updates statuses and logs new or edited files |
| Review new evidence with Claude | First-pass review of unreviewed files (10 per run) |
| Send owner reminders | Due, overdue and missing reminders to owners |
| Apply evidence dispositions | Applies your decisions, sets aside bad files, drafts notices |
| Send approved owner notices | Sends only notices marked *Approved* |
| Send review digest now | Sends the reviewer digest without waiting for Monday |
| Install daily/weekly triggers | Turns on the schedule |

## Common questions

**An owner edited a file after it was reviewed.** The scan logs a *Changed after review* row, Claude reviews it again, and the control shows *needs review* until it's settled. Freshness doesn't reset, because it's based on the upload date.

**Evidence went into the wrong folder.** Move the file to the right control's folder in Drive. The next scan picks it up there.

**A review says Error or Manual Review.** *Error* is retried automatically on the next review run. *Manual Review* means the file type isn't supported (for example .zip or .xlsx) or the file is over 10 MB. Review it yourself and set a disposition.

**Emails aren't arriving.** Check `DRY_RUN_EMAILS` in **Config**. While it's `true`, reminders, notices and digests only go to the execution log.
