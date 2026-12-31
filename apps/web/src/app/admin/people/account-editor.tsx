'use client';

import { PasswordSchema } from '@csi/shared';
import { ActionDialog } from '@/components/operations';
import { Input } from '@/components/ui/field';
import { apiClient } from '@/lib/api-client';

export type Account = {
  id: string;
  name: string;
  email: string;
  enrollment_no?: string | null;
  phone?: string | null;
  branch?: string | null;
  year?: number | null;
  status: string;
  applicant?: boolean;
  membership_expires_at?: string | null;
};
export type Editor = { kind: 'create' } | { kind: 'edit' | 'password' | 'erase'; account: Account };
const labels = {
  create: 'Create account',
  edit: 'Save details',
  password: 'Update password',
  erase: 'Delete account',
};
export function AccountEditor({
  editor,
  close,
  onSaved,
}: {
  editor: Editor;
  close: () => void;
  onSaved: (message: string) => void;
}) {
  const { kind } = editor;
  const account = editor.kind === 'create' ? undefined : editor.account;
  const create = kind === 'create';
  const details = create || kind === 'edit';
  const changePassword = create || kind === 'password';
  return (
    <ActionDialog
      motion
      title={account ? labels[kind] + ' · ' + account.name : labels[kind]}
      confirm={
        kind === 'erase'
          ? 'Permanently delete account'
          : kind === 'password'
            ? 'Change password and sign out sessions'
            : labels[kind]
      }
      onDismiss={close}
      onSubmit={async (form) => {
        const value = (key: string) => String(form.get(key) ?? '').trim();
        const reason = value('reason');
        const email = value('email');
        const password = String(form.get('password') ?? '');
        if (changePassword) {
          const valid = PasswordSchema.safeParse(password);
          if (!valid.success) throw Error(valid.error.issues[0]?.message);
          if (password !== form.get('confirm')) throw Error('Passwords do not match.');
        }
        const enrollment_no = value('enrollment') || null;
        const phone = value('phone') || null;
        const path = '/users/' + account?.id;
        if (create) {
          const result = await apiClient.post<{ preview?: boolean }>('/auth/president-create', {
            branch: value('branch') || null,
            year: value('year') ? Number(value('year')) : null,
            full_name: value('name'),
            email,
            enrollment_no,
            password,
            phone,
            reason,
          });
          onSaved(
            result.preview
              ? 'Preview account created. No email sent or password saved.'
              : 'Account created. Email verification and membership approval are still required.',
          );
        } else if (kind === 'edit') {
          const result = await apiClient.patch<{ verificationRequired: boolean }>(
            path + '/profile',
            {
              name: value('name'),
              email,
              enrollment_no,
              phone,
              branch: value('branch') || null,
              year: value('year') ? Number(value('year')) : null,
              reason,
            },
          );
          onSaved(
            result.verificationRequired
              ? 'Updated. The new email must be verified before sign-in.'
              : 'Account details updated.',
          );
        } else if (kind === 'password') {
          const result = await apiClient.post<{ preview?: boolean }>(path + '/password', {
            password,
            reason,
          });
          onSaved(
            result.preview
              ? 'Password change simulated. No password saved.'
              : 'Password updated and existing sessions revoked.',
          );
        } else {
          if (email.toLowerCase() !== account?.email.toLowerCase())
            throw Error('Email does not match the selected account.');
          await apiClient.post(path + '/erase', { email, reason });
          onSaved('Account deleted.');
        }
      }}
    >
      {create && (
        <p className="text-sm">
          The new applicant must verify their email. Membership and payments are reviewed
          separately.
        </p>
      )}
      {details && (
        <>
          <Input
            id="account-name"
            name="name"
            label="Full name"
            defaultValue={account?.name}
            required
            minLength={2}
            maxLength={100}
          />
          <Input
            id="account-email"
            name="email"
            label="Email address"
            type="email"
            defaultValue={account?.email}
            required
            hint={create ? undefined : 'Changing email revokes sessions and requires verification.'}
          />
          <Input
            id="account-enrollment"
            name="enrollment"
            label="Enrollment number"
            defaultValue={account?.enrollment_no ?? ''}
            required={create || !!account?.enrollment_no}
            pattern="[a-zA-Z0-9]{6,20}"
            hint="6–20 letters or digits"
          />
          <Input
            id="account-phone"
            name="phone"
            label="Phone"
            type="tel"
            defaultValue={account?.phone ?? ''}
            maxLength={20}
          />
        </>
      )}
      {details && (
        <div className="grid grid-cols-2 gap-3">
          <Input
            id="account-branch"
            name="branch"
            label="Branch"
            defaultValue={account?.branch ?? ''}
            maxLength={50}
          />
          <Input
            id="account-year"
            name="year"
            label="Year"
            type="number"
            min={1}
            max={4}
            defaultValue={account?.year ?? ''}
          />
        </div>
      )}
      {changePassword && (
        <>
          <Input
            id="account-password"
            name="password"
            label="New password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
            hint="10–128 characters with uppercase, lowercase, a digit and a symbol."
          />
          <Input
            id="account-confirm"
            name="confirm"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
          />
          {!create && (
            <p className="text-sm">
              This signs the user out on every device. Two-factor authentication stays enabled.
            </p>
          )}
        </>
      )}
      {kind === 'erase' && (
        <>
          <p className="font-semibold">
            This permanently removes this account and its personal records. Shared documents and
            required financial records remain. This cannot be undone.
          </p>
          <Input
            id="erase-email"
            name="email"
            label={'Type ' + account?.email + ' to confirm'}
            autoComplete="off"
            type="email"
            required
          />
        </>
      )}
      <Input
        id="account-reason"
        name="reason"
        label="Reason for change"
        hint="Recorded in the audit log. Do not enter passwords or personal details."
        minLength={3}
        maxLength={255}
        required
      />
    </ActionDialog>
  );
}
