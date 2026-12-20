# Running a Version 1 membership drive

## Before opening

1. Apply the membership migration. If existing enrollment numbers differ only by case or surrounding spaces, resolve those records manually before retrying. The migration never combines accounts.
2. In President settings, appoint a Treasurer for the drive. The President or VP must also hold a current Treasurer appointment to confirm money themselves. Officers must complete two-factor setup.
3. In **Membership**, choose the allowed payment methods and whether leadership may invite applicants. Both methods and invitations start enabled. Preview the change, give a reason and apply it. Restoring a settings revision includes these switches.
4. In **Drive windows**, set opening and closing times and leave the window disabled while preparing it. In **Payments**, set one positive INR fee per duration and the Treasurer’s UPI ID. No fee or ID is supplied by default. The UPI ID is required for setup even when only cash is enabled. Verify the recipient in GPay before collecting money.
5. Enable the window. Registration requires a configured payment destination, an enabled window and current dates. The site generates an amount-specific UPI QR. It does not initiate transfers or read bank statements.

## During the drive

- Applicants verify their email, then submit an enrollment number, duration and payment method from the dashboard. The fee and years are fixed at submission. A manual invitation requires a reason and sends password setup after verification. Existing accounts stay separate in **Member records**.
- The Treasurer checks the transaction or cash receipt and records a unique reference. The applicant can download a text receipt. The fee is reserved.
- The President or VP approves with the last valid date in India or rejects with a reason. Only approval grants membership and releases the fee. A corrected expiry requires a reason. The ledger shows membership income only.
- Filter **Payments** by **refund due**. Return the full amount offline, then record the method and refund reference. Rejected applicants may reapply during an open window. Each attempt has its own record.

## Closing and corrections

Pending applications continue by default. With that switch off, closing pauses new payment confirmations. Re-enable processing to reconcile money already received but still unconfirmed. Confirmed payments still need approval or rejection. Refunds remain available.

Use payment settings history to restore a previous fee schedule, UPI destination and closure rule. A new UPI ID changes the instructions on unpaid applications when refreshed. Reset clears the fee schedule and UPI ID and restores the default closure rule. Resolve unpaid applications first. Payment history and submitted fees survive these changes.

## Dashboard renewals

An existing member with an enrollment number and an approved membership or active member appointment can select **Renew membership** on the dashboard even when recruitment is closed. The current fees and payment options apply. Only one unpaid or paid request can be open at a time. The Treasurer confirms receipt, then the President or VP chooses a date later than the current expiry. Approval extends the existing account. Earlier receipts remain available. Correct the latest approval if a date needs changing.

Under **President settings → Communications**, renewals, VP publishing and both announcement channels start enabled. Changes require a reason and preview. Restoring an earlier settings revision restores those defaults. Pausing renewals leaves submitted requests intact.

## Private announcements

The President or an authorized VP can publish from **Dashboard → Manage announcements**. Select Heads or Executives separately for interview notices. Only people with the current audience role see the message. Publishers can see active titles and withdraw a notice. Withdrawn and expired notices leave the feed. Email alerts contain a sign-in link and omit interview details.

Under **Account security → Notification preferences**, members can hide notices on Home, mute optional email or restore branch defaults. Hidden notices remain available in the announcements inbox. These choices do not affect essential account or membership mail.

## Mobile installation

Serve the web app over HTTPS or localhost. Open the dashboard and use Install app in Chromium or Share → Add to Home Screen on iPhone. Private pages require a network connection. The service worker keeps no offline copies of pages, API results, files or QR passes. The scanner's existing offline attendance queue remains separate.

For a release check, install on a phone, open the ID, sign out, switch to airplane mode and reopen the dashboard. Verify that no member details or QR code appear. Check that the scanner still prompts for camera access when online.
