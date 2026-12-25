# Version 1 · Attendance

## Before the event

1. In President settings, open Attendance. Guest passes, offline sync, registration imports and attendee exports start enabled. Preview changes, supply a reason and apply. Restoring a policy revision restores its switches. It leaves existing records and event settings intact. Disabling imports keeps the current list in use. Disabling guest passes blocks previously issued codes too.
2. In Event planning, the President chooses open check-in or an external list for each event. Registration stays with the organizer. A registration or list entry by itself never counts as attendance.
3. For list verification, the President or VP opens Attendance and selects the event. Preview a CSV or the first sheet of an XLSX workbook, up to 2 MB and 5,000 data rows. Use an email column, an enrollment column or both. Store enrollment numbers as text to preserve leading zeroes. Duplicate identifiers block import. If both values are present on a row, both must match. For guests use email alone.
4. Check the sample and row count before replacing the list. Only event-specific hashes of the identifiers are saved. Importing another list leaves past check-ins unchanged. A missing or unmatched entry goes to review.
5. Open a session and choose its audience. A postponement or cancellation closes sessions, invalidates guest codes and clears the list. Prepare fresh sessions and reimport the list for the new date.

## At the door

Members show their digital ID. Guests without a CSI account request a private link on the public event page. Configure PUBLIC_APP_URL and outgoing email before use. Requesting another pass before attendance rotates the code. The pass is scoped to one event and expires 30 minutes after its scheduled end. Guest check-in is available for all-attendee and participant sessions.

Use the scanner for QR or member codes. Manual member entries require a reason. Sync offline scans within 24 hours while the session remains open. Keep the device signed in until the queue clears. A queued scan still needs server verification.

| Highest active appointment | May check in | May resolve mismatches |
| --- | --- | --- |
| President or VP | Anyone else | Anyone else |
| Head or Treasurer | Executives, members and guests | Executives, members and guests |
| Executive or volunteer | Members and guests | Nobody |
| Others | Nobody | Nobody |

No self-checks. Appointments across all committees count. Offline checks consider both capture and sync time. Current permission overrides also apply. Reviewers must verify the attendee, choose a decision and record a reason. Rejected or pending records do not count toward verified totals.

## Records and downloads

Faculty can inspect named attendance. Mentors see aggregate counts only. The President selects permitted fields per event, initially just name. Leadership, Graphics and Documentation can download a subset as CSV or Excel subject to access settings. Each verified person appears once, with the earliest check-in and combined session names when selected. Downloads and decisions are audited. Upload official records to CSI Drive manually.

The guest retention job removes pass credentials and clears imported identifiers for concluded events at the configured cutoff. Protect downloaded spreadsheets separately.

## Personal reports and corrections

The dashboard shows each event with at least one verified member check-in, newest first. Dates use India time. Entries span renewals and list the skills announced for the event. Attendance alone cannot establish proficiency. Older events without skill labels show “None announced”. The expiry ZIP includes this history in Achievements.txt alongside any available certificate PDFs.

In Attendance, open Verified check-ins to withdraw an incorrect entry or Rejected check-ins to restore one. Confirm the attendee and session and give a reason. Review rank and self-check restrictions still apply. Refresh if someone has already changed the record.

Withdrawing the last verified session removes the event from the next dashboard refresh, newly built reports and verified-attendance eligibility checks. Restoring a session adds it back. Previously delivered or stored ZIPs and issued certificates stay unchanged.

Under President settings, Achievements controls dashboard visibility and corrections. Both start enabled and support preview, audit and policy restore. Hiding the dashboard report preserves the member’s expiry archive. Phase 10 requires no new database migration.

## Deployment

Apply migration `20261225000000_attendance_policy` before deploying the API. Generate the Prisma client and rebuild shared, API and web packages. For rollback, pause check-ins and restore the previous application with attendance writes disabled. Preserve the additive columns and roster table until outstanding reviews are reconciled. Older versions do not enforce the new rules.
