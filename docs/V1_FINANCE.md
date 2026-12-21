# Version 1 · Branch finances

Open **Dashboard → Branch finances** at `/admin/finance`. The API checks current appointments on every operation, including statement and receipt downloads.

| Appointment | Access |
| --- | --- |
| Treasurer | Submit requests, attach receipts and view entries and reports |
| President or VP | Approve or reject requests and separately authorize overruns |
| President | Control carry-forward and close financial periods |
| Faculty Advisor | Read entries, receipts and reports |
| Mentor | View summary totals only |

A dual-role officer may use both appointments. Each decision is recorded separately. The additional overrun step requires an explicit reason and the exact excess. Either leadership officer can take that step.

## Operating the ledger

1. Enter amounts in INR with up to two decimal places. All accounting calculations use integer paise. Submit income or a sponsorship commitment for approval. Record payments against an approved commitment as funds arrive. A pledge does not release funds.
2. In **Budgets**, choose the event occurrence. Submit the total requested limit and describe its purpose. A revision links to the last approved budget and replaces the limit after approval. Leadership can see the request in Event planning.
3. Submit an expense against an approved budget with a PDF, PNG or JPEG receipt up to 10 MB. Reviewers can download the original receipt. Insufficient available funds block approval even when the event has budget remaining.
4. In **Review**, approve or reject a request. Spending above an event limit stays pending until a second explicit authorization. A change in the excess requires a fresh confirmation.
5. Use **Adjustment** to correct an approved entry. A negative value reduces the original amount. Reducing an expense returns funds. Increasing an expense requires another receipt. Keep names and personal data out of descriptions. They form part of permanent annual records.

Available funds equal opening balance plus approved membership fees, other income and sponsor receipts, minus approved spending, plus net adjustments. Fees awaiting final approval and unpaid refunds remain reserved. Completed refunds never become income. The membership ledger remains the source of fee status. The event filter scopes request lists, while the top totals and statements cover the entire branch.

## Annual statements

The President closes a period manually after resolving outstanding requests. Review the closing amount and the next opening amount first. The default carries the entire available balance. To change it, use **President settings → Finance**, preview the change and apply it with a reason. The choice applies at the next close. Earlier statements keep their original values. Reserved fees remain separate across closes.

Use **Statements** for PDF, Excel and CSV downloads. The PDF is a compact print summary with abbreviated descriptions and Latin text. Use Excel or CSV for full text. Download receipts from individual entries. Archive these files manually in CSI’s official Drive.

## Migration and recovery

Apply `20261224000000_branch_finance` with Prisma migrate deploy and regenerate the client before starting the API. The migration adds the ledger and statement tables without copying fees. Back up PostgreSQL before rollout. The first period includes all approved fees already in the system. Reconcile historical spending before using the displayed balance for a live handover.

To roll back the application, pause finance writes, export statements, and redeploy the previous API and web versions together. Keep both new tables. If a carry-forward policy has been saved, restore a compatible settings revision before downgrading the shared policy parser. Never drop live receipts or closed statements during a code rollback.

The isolated integration suite checks approval order, receipt access, repeat submissions, sponsor limits, balances, exports and period close. Browser coverage includes mobile submissions, VP overrun approval and Mentor privacy.
