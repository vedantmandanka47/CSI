# Version 1 · Event planning

Open **Dashboard → Event planning** at `/admin/event-planning`. Dates in the planner use Indian Standard Time. The venue calendar includes temporary holds and confirmed reservations.

## Propose and approve

1. A Head, Faculty Advisor, President or VP starts a proposal. Heads choose from their own committees. The Advisor or branch leadership can enter a professor’s request on their behalf.
2. Include the venue, start and end, public description, event skills, sponsors, guest needs, workshop questions and workflow. For a weekly series choose the number of occurrences and seven days apart. A series supports up to 26 dates.
3. The responsible Head sends the proposal to leadership. The President covers a vacant Head appointment. The President or VP approves the proposal in a separate action. Either reviewer can return it with a reason.
4. **Use as template** copies a proposal and workflow into a fresh submission. Choose new dates and update the details. The original remains in the list. Approval never carries over. **Download proposal** saves the submitted details in JSON.

## Reserve and publish

The President or VP reserves all dates together. A conflict on any date rolls back the entire reservation. Back-to-back bookings are allowed. Each reserved date gets its own workflow, tasks, venue confirmation and registration window.

Prepare permission letters through [committee submissions](V1_COMMITTEE.md). Send the approved letter to the college outside the website. Once permission arrives, record its reference against the correct occurrence. Confirmation keeps the date private.

The President configures the external HTTPS link, eligibility, capacity, registration window, walk-ins and attendance mode for each occurrence. The organizer manages individual and team signups and waitlists. Attendance mode is stored for the later check-in phase. The website cannot report live external seat counts.

The President or VP selects **Publish event** after confirmation and registration setup. Only public dates appear in event discovery, details and calendar feeds. The external link appears during the registration window.

## Schedule changes

Postponement releases the old time, reserves the new time and returns that date to private status. Obtain fresh confirmation, check registration settings and publish again. Cancellation releases the booking. Neither action changes sibling dates.

A change queues notices for active task assignees and known registered or waitlisted contacts for that occurrence. Signed-in recipients have a 30-day dashboard history. Optional email preferences apply. Failed mail attempts are retried by the [lifecycle worker](V1_LIFECYCLE.md). The organizer must also contact external participants through the registration platform and acknowledge that follow-up in the planner. CSI has no automatic access to external registration rosters.

## Upgrade notes

Apply the event planning Prisma migration before deploying the API. Existing events without a plan retain their original registration behavior and do not appear as new proposals. There is no automatic conversion of old events. The previous direct event creation and update HTTP endpoints return 410 to prevent bypassing the review process. The planning interface uses authenticated GET and POST requests to `/api/event-planning`.
