# Control crosswalk

The 13 starter controls the workbook is seeded with, each mapped to ISO 27001:2022 (Annex A and clauses), SOC 2 Trust Services Criteria, the HIPAA Security Rule (45 CFR) and PCI DSS v4.0.

> **Starting point, not an authoritative mapping.** Check each reference against your organization's control set, scope and framework versions before using it with an auditor. Blank cells mean no direct requirement was mapped.

| ID | Control | ISO 27001:2022 | SOC 2 | HIPAA | PCI DSS v4.0 | Frequency | Evidence required |
|---|---|---|---|---|---|---|---|
| AC-01 | User access review | A.5.18 | CC6.2, CC6.3 | 164.308(a)(4) | 7.2.4 | 90 days | Completed access review for in-scope systems with reviewer sign-off and remediation of exceptions |
| AC-02 | Multi-factor authentication | A.8.5 | CC6.1 | 164.312(d) | 8.4 | 180 days | IdP configuration export or screenshot showing MFA enforced for all users / admin and CDE access |
| AC-03 | Joiner / leaver access changes | A.5.11, A.5.18, A.6.5 | CC6.2 | 164.308(a)(3)(ii)(C) | 8.2.5 | 90 days | Sample of terminations with timestamps showing access removed within SLA |
| HR-01 | Security awareness training | A.6.3 | CC2.2 | 164.308(a)(5) | 12.6 | 365 days | LMS completion report showing all workforce completed annual training |
| RA-01 | Risk assessment | Cl. 6.1.2, 8.2 | CC3.2 | 164.308(a)(1)(ii)(A) | 12.3.1 | 365 days | Current risk assessment / risk register with treatment decisions and approval |
| VM-01 | Vulnerability scanning | A.8.8 | CC7.1 | 164.308(a)(1)(ii)(B) | 11.3 | 90 days | Scan reports for the period with remediation tracking of high/critical findings |
| LM-01 | Logging and monitoring | A.8.15, A.8.16 | CC7.2 | 164.312(b) | 10.2, 10.4 | 90 days | SIEM/log configuration plus evidence of log review or alert triage |
| CM-01 | Change management | A.8.32 | CC8.1 | — | 6.5 | 90 days | Sample of changes showing ticket, approval, testing, and deployment |
| CR-01 | Encryption at rest and in transit | A.8.24 | CC6.1, CC6.7 | 164.312(a)(2)(iv), 164.312(e)(2)(ii) | 3.5, 4.2 | 365 days | Configuration evidence of encryption for databases, storage, and TLS endpoints |
| BC-01 | Backup and restore testing | A.8.13 | A1.2, A1.3 | 164.308(a)(7) | — | 365 days | Backup job configuration and most recent successful restore test |
| IR-01 | Incident response plan and testing | A.5.24, A.5.25, A.5.26 | CC7.3, CC7.4, CC7.5 | 164.308(a)(6) | 12.10 | 365 days | Approved IR plan and tabletop exercise or incident post-mortem |
| TP-01 | Third-party / vendor risk management | A.5.19, A.5.20, A.5.21, A.5.22 | CC9.2 | 164.308(b)(1) | 12.8 | 365 days | Vendor inventory, completed risk assessments for new/critical vendors, BAAs where applicable |
| PL-01 | Policy review and approval | A.5.1 | CC5.3 | 164.316 | 12.1 | 365 days | Policies with version history showing annual review and management approval |

## Adding controls

Add a row to the Controls tab, fill in the framework references, owner, evidence requirement and frequency, then run `addFoldersForNewControls` from the script editor to create its Drive folder.

Write **Evidence Required** as acceptance criteria, not a label. "Access review evidence" gives Claude nothing to test against. "Review covers all production systems, dated within the quarter, reviewer sign-off, exceptions remediated with ticket numbers" gives it four things to check.
