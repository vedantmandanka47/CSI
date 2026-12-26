# Version 1 Beta · before opening recruitment

Keep Join closed until the owners below record approvals and test results. A merge does not configure the host. Record the date, responsible person and evidence for each gate in a restricted branch record. Keep private data and credentials out of GitHub.

## 1. Take this list to the Faculty Advisor and college administration

- [ ] **TODO(owner): official contact**. Assign a monitored institutional mailbox, primary and backup responders for privacy, corrections, erasure, consent withdrawal, grievances and payment disputes. Approve escalation and response times. Set NEXT_PUBLIC_CSI_CONTACT at web build time and verify the address and mail links on the footer, privacy and terms pages. Blank leaves links hidden. Students may still use any verified email.
- [ ] **TODO(owner): privacy and consent**. Confirm the responsible institution, processor agreements, purposes, lawful grounds, required languages, grievance route and notice wording with counsel. Review the real data inventory on /privacy including email, storage, guest attendance, photos and external event forms. Confirm rules for minors before collecting data from anyone under 18. If guardian verification is required, implement and test it before enabling that intake.
- [ ] Decide which forms need affirmative consent. For each required form, implement an unchecked control, enforce it on the API and record notice version, scope and time with the subject. Handle withdrawal and test it before launch. Keep optional media permissions separate. Existing registration links do not record consent.
- [ ] **TODO(owner): fees, receipts and refunds**. Confirm CSI and college collection authority, payee, UPI account, remittance, receipt numbering and format, approval records, disputes, cancellations, duplicates and refund timelines. Rejected paid applications require full offline refunds. The research draft conflicts with that rule. Obtain written approval before publishing additional terms.
- [ ] Agree retention and exceptions for member records, certificates, payment evidence, logs, backups and manually exported Drive copies. Review seven-day deletion, Mentor and paid-renewal holds, guest anonymization, media expiry and handover archives. Assign someone to remove expired Drive copies. Confirm required annual accounts, member lists, handover reports, logo permission, institutional sponsorship and CSI reporting formats.
- [ ] Name the privacy incident lead and deputy. Rehearse restricting access, preserving minimal evidence, identifying affected people, contacting the institution and documenting any notices and deadlines with counsel. Check current commencement dates against the [official Gazette notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf#page=2). It phases commencement, including an 18-month interval for many provisions. The research report alone cannot settle applicability or deadlines.

**Faculty review only · unpublished consent draft**

> I have read the membership privacy notice. I agree to the use of my account, enrollment and payment information to process my membership application and manage my membership. I understand how to request a correction or withdraw consent through the contact in the notice.

For a request, verify the requester through a known account channel, log the minimum case details, route to the assigned owner, check retention exceptions and copies, record the decision and notify the requester. Never ask for passwords or verification codes. An email request does not trigger automatic deletion.

## 2. Assign a hosting operator

- [ ] Choose hosting, domain and DNS. Enable two-factor authentication on hosting, DNS, GitHub, mail and recovery accounts. Transfer ownership to institution-controlled accounts with recovery access and an outgoing-access removal plan.
- [ ] Follow [deployment and rollback](V1_RELEASE.md) and the [operations runbook](OPERATIONS_RUNBOOK.md). Set PUBLIC_APP_URL before building, configure API origin, TLS, HTTP redirect, HSTS and proxy headers. Generate fresh database, session, encryption, QR, signing and mail credentials outside the repo. Separate runtime and migration roles, protect file storage, configure the signer and one lifecycle worker. Check health and readiness through HTTPS. Rehearse rollback.
- [ ] Configure SMTP and SPF, DKIM and DMARC for MAIL_FROM. Test real inbox delivery of signup, verification, password reset, privileged MFA, alerts and expiry archives including oversized links.
- [ ] **TODO(owner): off-site backup provider**. Compare location, terms, storage and retrieval cost, access controls and deletion of versions. Configure [encrypted copies](PREDEPLOY.md), daily scheduling, isolated key custody, independent erasure journal and seven-day rotation. Restore a downloaded copy including files into a disposable target, replay deletions and record recovery time. Archive verification alone is insufficient.
- [ ] **TODO(owner): monitoring provider**. Configure a separate probe host and private webhook receiver per [alert setup](PREDEPLOY.md). Test alert delivery, escalation and recovery. Monitor job failures, stale backups, disk, failed mail and certificate queues. Check that reports exclude personal data. No vendor has been provisioned.

## 3. Leadership sign-off

- [ ] Validate existing accounts manually. Confirm the first production President and appointments, privileged MFA, current permissions and holds before enabling deletion jobs. Test annual handover, unfinished events, statements and restricted Drive exports. Rotate credentials and revoke outgoing access at transition.
- [ ] Configure drive dates, fees, validity, closure behavior and Treasurer QR. Rehearse a payment, confirmation, final approval, receipt, rejection, full refund, reconciliation, renewal and emergency closure with test records. Test campus Wi-Fi at expected volume and tune IP ceilings while preserving account limits.
- [ ] Verify scanning, offline sync, native sharing and installation on physical phones. Walk keyboard and screen reader flows, test certificate verification and confirm private routes stay inaccessible. Resolve remaining audit gaps in the [report](PREDEPLOY_REPORT.md).
- [ ] Check crawler access and bot settings if using Cloudflare. Verify public canonical URLs, robots and sitemap on the intended domain. Submit /sitemap.xml to Google Search Console when public. Only open recruitment after the above sign-offs.
