# Version 1 · Committee work

Open **Workspaces** and choose a committee. The Tasks tab shows assignments and comments. Heads and branch leadership can filter by contributor from the workload summary. The Events tab links to recent branch events.

## Assign and finish work

1. The President or VP selects **New task**, chooses an assignee and optionally adds a deadline, priority and event. Select **Require official submission and approval** for a deliverable.
2. An assignee can complete routine work from the task status menu. For official work, choose **Submissions → New submission**, select the assignment and save a draft. A standalone submission does not close a task.
3. Submit the draft. A current committee Head sends that version to leadership. If there is no Head, the President covers the first review. The President or VP makes the final decision. A dual-role officer must still perform both steps.
4. Either reviewer can send the work back with a reason. Revise it and submit the new version. Only publication closes the official task. A Head or branch officer can reopen a completed task.

Comments accept one attachment each. Tasks with comments or linked versions keep their history. Use cancellation for those tasks after any pending review has been returned.

## Publish a guide or template

Heads and the President can write Markdown and choose a committee section. Use one `{{file}}` between paragraphs for an inline attachment. PNG, JPEG, WebP, MP3 and WAV can display inline. Other supported files are downloads. Without the marker, the file appears at the end. The library checks access on each download.

Each save creates a new draft with fresh approvals. Readers keep the published version until a replacement is approved, an editor retires it or leadership withdraws it. Restoring a version copies it to a new draft. Download Markdown and its attachment separately for manual archival.

The Assets tab retains existing downloads. Motion contributors use Submissions for new uploads. A Head reviews the draft before leadership can approve it. Use Submissions for version history and task completion.

## Event documents and media

Open **Submissions → New submission** in the relevant workspace and choose a deliverable and planned event. Attach the finished file. The same Head and leadership reviews apply to every new version.

- **Content and Documentation** prepares event reports, proposals and letters externally and uploads PDFs. Download approved photos and artwork from **Event documents** and use Attendance for the permitted spreadsheet columns.
- **Design and Media** uploads PNG, JPEG or WebP artwork. After approval, the President or VP chooses **Publish on event page**. The selected image appears on the event page and event cards when the event is public. Removing, withdrawing or superseding it disables its public link. A replacement needs a new publication decision.
- **Motion and Cinematography** uploads event photos in those image formats and reels or videos as MP4. Approved photos are shared with active Design and Documentation appointments when photo sharing is enabled. Reels stay in the Motion workspace and leadership library.

Open **Event documents** from the dashboard to search approved files by event, title or type. Faculty can download approved reports, letters, proposals and artwork. The President can grant all active Mentors access to an individual approved report version. A new version starts without this grant. Withdrawal or removal of access disables the shared link immediately. Authorized committee reviewers retain internal history. Restoring a prior version makes a draft and requires both reviews again.

Motion image and video attachments, including comments, expire seven days after upload by default. Reviews, downloads and restores never extend that deadline. Links stop working at expiry. The API removes expired bytes and file references at startup and every minute while running. Inline previews use the same protected file. Download required originals before expiry and manually archive them in CSI Drive. Separately uploaded reports and banners follow the normal document lifecycle. Existing legacy assets are unchanged.

## President settings and operations

**Settings → Documents** controls sharing approved photos, displaying public artwork and the deadline for new Motion uploads (1–7 days). Both switches start enabled. A shorter deadline applies only to new uploads. Review the preview and record a reason before applying changes.

**Settings → Committee work** controls guides, templates, required submission files, the attachment limit (1–10 MB) and overdue email per committee. Preview and apply changes with a reason. The existing committee upload switch also applies to library files and comments.

The dashboard marks overdue assignments. The [lifecycle worker](V1_LIFECYCLE.md) checks every 15 minutes when `CSI_LIFECYCLE_DIR` is configured. A pending or in-progress task receives one successful reminder per assignee and deadline. The worker respects optional email preferences and current committee appointments. Delivery requires configured email transport.

Apply the Prisma migration before starting the updated API. Apply `20261227000000_event_documents` for event documents. Both project backup commands exclude the temporary bytes in `motion_payloads`. The cleanup job removes dangling links after a restore. Apply the same exclusion to any external database dumps. Ordinary library files remain in PostgreSQL backups. Account erasure anonymizes authors and decision makers while preserving shared committee documents. Review shared content for personal details before publishing.
