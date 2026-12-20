# Sample Data

This folder contains evidence for **Brightwater Labs, a fictional company**, for evaluating the GRC Automation Hub. Every file is marked as sample data. No file describes a real organization or person.

The files are designed to produce a range of results, so that each status and assessment outcome can be observed.

## Instructions

1. Complete [SETUP.md](../docs/SETUP.md) through step 6, so that the `GRC Evidence Hub` folders exist in Google Drive.
2. Download this folder. On GitHub, open each file and select **Download raw file**, or download the whole repository with **Code › Download ZIP**.
3. Upload each file in `Evidence/` to the Google Drive folder with the same name, under `GRC Evidence Hub › Evidence`.
4. To test reminders, enter your own email address as the **Owner Email** for several controls. Leave `DRY_RUN_EMAILS` set to `true`.
5. From the **GRC Automation** menu, run:
   1. *Scan evidence freshness*
   2. *Review new evidence with Claude*
   3. *Send owner reminders* (the message appears under **Executions** in the script editor)
   4. *Send review digest now*

## Expected results

Before a reviewer records any disposition, every control with evidence reports **Current — needs review**, because a control reports **Current** only after a reviewer accepts its evidence.

| Control | File | Expected Claude assessment | Purpose of the test |
|---|---|---|---|
| AC-01 | Q4 access review (PDF) | **Partial** | The review lists four systems in scope but reviews three; one exception is pending; the sign-off is blank |
| AC-02 | MFA policy screenshot (PNG) | **Sufficient** | Image assessment: MFA enforced for all users, phishing-resistant authentication for administrators, SMS disabled |
| HR-01 | LMS completion export (CSV) | **Partial** | 38 of 40 employees completed training; 2 are overdue |
| VM-01 | Q4 scan summary (PDF) | **Partial** | Monthly scans are present, but critical findings remain open with no remediation tracking |
| CM-01 | Q4 change tickets (CSV) | **Partial** | One change was deployed without approval or testing; one emergency change was approved after deployment, which the policy permits |
| IR-01 | Incident Response Plan v1.2 (PDF) | **Insufficient** or **Partial** | The plan was last approved in March 2024, its review is overdue, and no tabletop exercise is evidenced |
| BC-01 | Restore test log (TXT) | **Sufficient** | A dated, scoped and signed restore test that met its recovery time objective |
| AC-03, RA-01, LM-01, CR-01, TP-01, PL-01 | None | Not applicable | Status **Missing**: no evidence was uploaded |

Claude's wording varies between runs, and borderline cases (such as IR-01) may receive either adjacent verdict. Treat the assessment column as the expected direction rather than an exact result.

## Exercising the evidence lifecycle

After the results above are in place:

1. **Accept** AC-02 on the Evidence Log and run *Apply evidence dispositions*. AC-02 reports **Current**.
2. **Reject** IR-01 with a reason (for example, "Plan last approved 2024; annual review overdue") and run *Apply evidence dispositions*. The file moves to the control's `_Superseded` folder, IR-01 reports **Missing**, and a notice to the owner is drafted.
3. Edit the drafted notice, set **Notice Status** to **Approved**, and run *Send approved owner notices*. In dry-run mode, the notice appears under **Executions**.
