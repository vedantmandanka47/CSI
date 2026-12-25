# Version 1 · Signed participation certificates

## Run an event

1. Open **Certificate tasks** from the dashboard. The President can enable certificates for a planned event before or after attendance. Events start with certificates off. Starting issuance requires verified attendance and locks the switch.
2. Each verified person gets one task, even across multiple sessions. The queue includes earlier check-ins. A later verified check-in creates a task marked **Late check-in** and a dashboard notice for active Graphics appointments and the President. Event notices follow email preferences.
3. Design prepares each finished recipient PDF externally. Use unsigned, unencrypted artwork without form fields. Select the matching task and upload the PDF. The President can also upload. Every upload restarts review. No visible marks are added.
4. Download and inspect the draft before approving it. The Design Head reviews first. If the committee has no active Head, the President covers that review. The President or VP then approves and releases that version. A person holding both appointments can perform both actions. A reviewer can return a draft with a reason.
5. The queue shows signing and email progress. Approval triggers signing immediately. Pending items are retried at 15-minute intervals while the API runs. Use **Retry** after correcting a configuration problem. Email retries reuse the signed bytes. SMTP delivery means the mail server accepted the message. An interruption after acceptance and before acknowledgement can cause a repeated email.
6. Members receive the PDF by email and through **My certificates**. Guests receive it by email. A correction leaves the previous PDF active until the replacement is signed. The President, VP or Design Head can revoke a PDF with a logged reason. Withdrawing attendance alone does not revoke an issued certificate.

## Controls and records

President settings include upload and email switches, both initially enabled, and a PDF upload limit of 1–8 MB, initially 8 MB. Pausing delivery queues email. Committee upload restrictions also apply. Settings support preview, history and restore.

The public detector at `/verify` checks the complete file against issued fingerprints and verifies the detached CMS signature with the configured CSI signer certificates. Submit the original PDF. Editing or reprinting changes the file. The detector does not return personal details. Legacy code verification stays available for older documents.

Signed files and pending artwork are private database records. The current signed copy goes into the membership recovery ZIP. Erasure removes the personal task and files. Guest cleanup removes guest tasks and files. Only an opaque file fingerprint and status remain in the verification registry. Keep this registry and the public trust bundle across deployments and leadership changes.

## Deployment

- Apply `20261226000000_signed_awards` with the migration account and regenerate Prisma before deploying the API and web builds. The attendance trigger uses the same transaction as check-in.
- Install OpenSSL with CMS support on the API host. The API needs a writable private temporary directory for short-lived verification files. Configure absolute paths in the API environment.
- `CSI_PDF_KEY` points to the private PEM signing key readable by the service account. Use a noninteractive key provisioned through protected storage. Keep it outside Git.
- `CSI_PDF_CERT` points to the matching PEM signer certificate. `CSI_PDF_TRUST` points to a PEM bundle containing the exact current and previous trusted signer certificates. The verifier uses this explicit signer list independently of the operating system trust store. Never include development signers in production.
- Configure SMTP and permit PDF attachments. Check the proxy request limit for base64 uploads and the mail provider's attachment limits. Test signing, verification, downloads and email delivery with a test recipient before opening issuance.
- To pause release, stop approving drafts and pause uploads and email. Already approved signing jobs can still finish. Preserve all tables and signing history during rollback. Do not run old attendance writers while the new workflow is in use.
