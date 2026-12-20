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

The Assets tab remains available for media files. A Head reviews the draft before leadership can approve it. Use Submissions for version history and task completion.

## President settings and operations

**Settings → Committee work** controls guides, templates, required submission files, the attachment limit (1–10 MB) and overdue email per committee. Preview and apply changes with a reason. The existing committee upload switch also applies to library files and comments.

The dashboard marks overdue assignments. The [lifecycle worker](V1_LIFECYCLE.md) checks every 15 minutes when `CSI_LIFECYCLE_DIR` is configured. A pending or in-progress task receives one successful reminder per assignee and deadline. The worker respects optional email preferences and current committee appointments. Delivery requires configured email transport.

Apply the Prisma migration before starting the updated API. Library files are stored in PostgreSQL and included in database backups. Account erasure anonymizes authors and decision makers while preserving shared committee documents. Review shared content for personal details before publishing.
