# Version 1 route baseline

Snapshot of main at 19ddaf4. Paths come from Next page files and Nest controller and method decorators with the API prefix. This lists declarations, without assuming runtime access.

## Web pages (27)

```text
/
/about
/admin/attendance
/admin/drives
/admin/members
/admin/terms
/admin/venues
/dashboard
/events
/events/[slug]
/forgot-password
/health
/id-card
/login
/passport
/privacy
/register
/reset-password
/scanner
/team
/terms
/verify
/verify-email
/verify/[code]
/verify/passport/[code]
/workspaces
/workspaces/[code]
```

## API operations (117)

```text
/api/admin/drives GET
/api/admin/drives POST
/api/admin/drives/:id PUT
/api/admin/drives/:type POST
/api/admin/maintenance/retention-purge POST
/api/admin/members/applications GET
/api/admin/members/applications/:id/approve POST
/api/admin/members/applications/:id/reject POST
/api/admin/rollover/execute POST
/api/admin/rollover/history GET
/api/admin/rollover/preview POST
/api/admin/terms GET
/api/admin/terms POST
/api/admin/terms/:id DELETE
/api/admin/terms/:id GET
/api/admin/terms/:id PATCH
/api/admin/terms/:id/snapshot GET
/api/attendance/check-in/manual POST
/api/attendance/check-in/qr POST
/api/attendance/check-in/totp POST
/api/attendance/sessions GET
/api/attendance/sessions/:sessionId GET
/api/attendance/sessions/:sessionId/toggle POST
/api/attendance/sync POST
/api/audit-logs GET
/api/auth/csrf GET
/api/auth/forgot-password POST
/api/auth/login POST
/api/auth/logout POST
/api/auth/me GET
/api/auth/resend-verification POST
/api/auth/reset-password POST
/api/auth/signup POST
/api/auth/verify-email POST
/api/calendar/feed.ics GET
/api/certificates GET
/api/certificates/:id/download GET
/api/certificates/:id/revoke POST
/api/certificates/batches GET
/api/certificates/batches POST
/api/certificates/batches/:id GET
/api/certificates/batches/:id/certificates GET
/api/certificates/batches/:id/retry POST
/api/certificates/fonts GET
/api/certificates/my GET
/api/certificates/preview POST
/api/certificates/render POST
/api/certificates/templates/default GET
/api/certificates/templates/validate POST
/api/certificates/verify/:code GET
/api/committees GET
/api/committees/:code GET
/api/dashboard GET
/api/events GET
/api/events POST
/api/events/:eventId/attendance-sessions GET
/api/events/:eventId/attendance-sessions POST
/api/events/:id PUT
/api/events/:id/cancel POST
/api/events/:id/guests POST
/api/events/:id/ics GET
/api/events/:id/register POST
/api/events/:slug GET
/api/events/calendar.ics GET
/api/events/check-conflicts POST
/api/health GET
/api/health/ready GET
/api/id-card/me GET
/api/id-card/verify POST
/api/me/certificates GET
/api/me/dashboard GET
/api/me/id-card GET
/api/me/passport GET
/api/me/passport/download GET
/api/me/passport/export POST
/api/me/workspaces GET
/api/passports/:id/revoke POST
/api/passports/download/:id GET
/api/passports/user/:userId GET
/api/passports/user/:userId/export POST
/api/passports/verify/:code GET
/api/public/status GET
/api/roles GET
/api/roles/:code GET
/api/users GET
/api/users/:id GET
/api/users/:id/photo-consent PATCH
/api/users/:id/status PATCH
/api/venues GET
/api/venues POST
/api/venues/:id GET
/api/venues/:id PUT
/api/verify/:code GET
/api/workspaces/:committeeCode GET
/api/workspaces/:committeeCode/assets GET
/api/workspaces/:committeeCode/assets POST
/api/workspaces/:committeeCode/assets/:assetId DELETE
/api/workspaces/:committeeCode/assets/:assetId GET
/api/workspaces/:committeeCode/assets/:assetId/download GET
/api/workspaces/:committeeCode/assets/:assetId/review POST
/api/workspaces/:committeeCode/checklist-runs GET
/api/workspaces/:committeeCode/checklist-runs POST
/api/workspaces/:committeeCode/checklist-runs/:runId/items/:itemId PATCH
/api/workspaces/:committeeCode/checklist-runs/:runId/sign-off POST
/api/workspaces/:committeeCode/checklists GET
/api/workspaces/:committeeCode/checklists POST
/api/workspaces/:committeeCode/checklists/:checklistId GET
/api/workspaces/:committeeCode/checklists/:checklistId/items POST
/api/workspaces/:committeeCode/checklists/:checklistId/items/:itemId DELETE
/api/workspaces/:committeeCode/checklists/:checklistId/items/:itemId PATCH
/api/workspaces/:committeeCode/events GET
/api/workspaces/:committeeCode/members GET
/api/workspaces/:committeeCode/tasks GET
/api/workspaces/:committeeCode/tasks POST
/api/workspaces/:committeeCode/tasks/:taskId DELETE
/api/workspaces/:committeeCode/tasks/:taskId GET
/api/workspaces/:committeeCode/tasks/:taskId PATCH
```
