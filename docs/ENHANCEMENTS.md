# Enhancements catalog

Optional changes and improvements to consider beyond v1, ordered with audit evidence collection first. Each entry says what it adds, roughly how much work it takes, and what to watch for.

**Effort:** S = an afternoon · M = a few days · L = a week or more

## Evidence collection and review

| # | Enhancement | What it adds | Effort | Considerations |
|---|---|---|---|---|
| Q-1 | **Structured acceptance criteria** | Replaces the free-text *Evidence Required* with a numbered checklist per control. Claude returns pass or fail for each criterion. | M | More consistent verdicts that are easier to defend. |
| Q-2 | **Multi-file review** | Reviews a population file and a sample file together (for example, the terminations list plus the access-removal tickets). | M | Larger requests and higher cost per review. |
| Q-3 | **Evidence period metadata** | Records the period each file covers (taken from Claude's *period covered*), so freshness is based on the period, not the upload date. | S–M | Closes the gap where an old report uploaded today looks current. |
| Q-4 | **File integrity record** | Stores each file's checksum and version at review time, so later changes to reviewed evidence can be detected. | S | Uses the Drive advanced service. |
| Q-5 | **Redaction pre-step** | Masks patterns like card numbers, SSNs and medical record numbers in text-based evidence before it's sent for review. | M | Pattern matching misses some cases; it doesn't replace keeping regulated data out. |
| Q-6 | **Prompt version logging** | Records which prompt version produced each verdict. | S | Supports explaining or re-running a review later. |

## Integrations

| # | Enhancement | What it adds | Effort | Considerations |
|---|---|---|---|---|
| I-1 | **Jira tickets for overdue evidence** | Opens a ticket assigned to the control owner when a control turns Overdue or Missing, saves the issue key in the Sheet to avoid duplicates, and comments on and closes the ticket when new evidence arrives. Email stays as a fallback. | M | Every follow-up becomes timestamped and assigned, which is evidence that the monitoring control works. Needs Jira Cloud, an API token from a service account, and owner emails that match Jira users. |
| I-2 | **Jira as an evidence source** | A scheduled search (for example, changes deployed this quarter with approvers) saves the export into CM-01's folder, where Claude reviews it like any other file. Also useful for access requests and incidents. | M | Gives full-population exports, not a sample. Jira Data Center must be reachable from Google. |
| I-3 | **Jira tickets for questionnaire gaps** | An INSUFFICIENT INFORMATION answer opens a ticket for the owner of that topic, and the link goes in the Follow-up column. | S | Builds on I-1. |
| I-4 | **Slack or Teams alerts** | Posts to a GRC channel when a control turns Overdue, or when Claude marks evidence Insufficient. | S | Webhook URL stored in Script Properties. |
| I-5 | **Zapier intake** | No-code connections to systems outside Google: questionnaire attachments from Gmail or a vendor portal into Drive, and scheduled exports from Okta, an LMS or a cloud console into evidence folders. | S | Billed per task. Good for teams without someone to maintain code. |
| I-6 | **Direct evidence collection by API** | Pulls configuration evidence straight from the source: the MFA policy from an identity provider, the Google Workspace admin password policy, encryption settings from AWS Config. Each result is saved as a dated JSON file. | L | Moves toward continuous control monitoring. Each source needs read-only credentials. |
| I-7 | **Microsoft 365 version** | The same design rebuilt in Power Automate: SharePoint folders, the Claude API through the HTTP action, a SharePoint list as the dashboard, and Outlook or Teams for reminders. | L | The HTTP action is a premium connector. The prompts and data design carry over unchanged. |
| I-8 | **Sync with a GRC platform** | Pushes statuses to or pulls them from Vanta, Drata or AuditBoard, so the hub covers only what the platform doesn't automate. | M–L | Depends on each platform's API access and plan level. |

## Dashboard and reporting

| # | Enhancement | What it adds | Effort | Considerations |
|---|---|---|---|---|
| D-1 | **Summary tab** | Counts by status, a breakdown by framework (ISO, SOC 2, HIPAA, PCI), and the overdue list on one front page. | S | Formulas only; no extra API calls. |
| D-2 | **Reminder audit trail** | A *Last Reminded* column and a reminder log, so the Sheet shows who was chased and when. | S | Documents the follow-up step of the monitoring control. |
| D-3 | **Looker Studio dashboard** | Charts and trends over time (percentage current by month, time to remediate), shareable with leadership. | S–M | Reads the Sheet directly. |
| D-4 | **Audit-period view and PBC export** | Filters evidence to an audit period and exports a PBC (provided-by-client) list with file links for the auditor. | M | Needs period start and end per file (see Q-3). |
| D-5 | **Run-failure alerts** | Emails the GRC owner when a scheduled run errors, instead of failing quietly in the execution log. | S | |

## Questionnaires

| # | Enhancement | What it adds | Effort | Considerations |
|---|---|---|---|---|
| A-1 | **Import and export in the customer's format** | Reads questions from an uploaded .xlsx or .csv and writes approved answers back in the customer's layout. | M | Customer formats vary widely; start with column mapping. |
| A-2 | **Link answers to evidence** | Each answer cites the matching control and links to its current evidence folder. | S–M | Connects the two halves of the hub. |
| A-3 | **Answer expiry** | Library answers older than 12 months, or tied to a changed policy, are flagged for re-review and not reused automatically. | S | Keeps stale answers from going out. |
| A-4 | **Batch drafting** | Drafts several questions per request to cut cost and runtime on long questionnaires. | S | Slightly harder to handle errors per question. |
| A-5 | **Search instead of the full policy set** | For large policy libraries, sends only the relevant sections for each question instead of all policy text. | L | Needs a search index, for example embeddings stored in the Sheet or an external store. |

## Related modules

| # | Enhancement | What it adds | Effort | Considerations |
|---|---|---|---|---|
| M-1 | **Policy review tracker** | Tracks each policy's owner, last approval and next review date, with Claude summarizing changes between versions. | M | Supports control PL-01. |

## Operations and security

| # | Enhancement | What it adds | Effort | Considerations |
|---|---|---|---|---|
| O-1 | **Service account ownership** | Runs triggers from a dedicated GRC account with only the access it needs. | S | Prevents silent failure when a person leaves. |
| O-2 | **Version control and deployment** | Manages the code in this repo with clasp and deploys with GitHub Actions, so changes go through pull requests. | M | Change management for the tool itself. |
| O-3 | **Cost tracking** | Logs token usage per run and per month. | S | The API returns usage with every response. |
| O-4 | **Tests** | Local tests for the date math and JSON parsing, using mocked Google services. | M | |
| O-5 | **Least-privilege Drive access** | Narrows Drive permissions to files the script creates or the user selects. | M | Narrower Drive permissions can't scan folders owners upload to, so it needs a different design. |

## Out of scope

**AI vendor assessment** is a separate effort (third-party and AI governance, not control evidence). Completed vendor assessments would feed this hub as evidence for control TP-01. See *Related projects* in the README.
