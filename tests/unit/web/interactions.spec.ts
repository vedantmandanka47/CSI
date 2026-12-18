// @vitest-environment jsdom
import { createElement as h } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PasswordInput } from '@/components/auth/password-input';
import { PasswordChecklist } from '@/components/auth/password-checklist';
import { Button } from '@/components/ui/button';
import { CardSkeletons, EmptyState, RetryPanel } from '@/components/ui/feedback';
import { OperationsPage } from '@/components/operations';
import { PermissionCode } from '@csi/shared';

const session = vi.hoisted(() => ({
  isLoading: true,
  user: { id: 'test', roles: [], permissions: [] as string[] },
}));
vi.mock('@/components/auth-context', () => ({ useAuth: () => session }));
afterEach(cleanup);

describe('Interactive feedback', () => {
  it('toggles password visibility without changing the value or field association', () => {
    render(h(PasswordInput, { id: 'password', label: 'Password', error: 'Too short' }));
    const input = screen.getByLabelText('Password') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(input.type).toBe('password');
    expect(input.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle.getAttribute('aria-controls')).toBe(input.id);
    fireEvent.click(toggle);
    expect(input.type).toBe('text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input.type).toBe('password');
    expect(input.value).toBe('abc');
  });
  it('announces password rules and includes both length boundaries', () => {
    const view = render(h(PasswordChecklist, { password: '' }));
    expect(screen.getAllByText('required')).toHaveLength(5);
    for (const length of [9, 10, 128, 129]) {
      view.rerender(h(PasswordChecklist, { password: 'Aa1!' + 'b'.repeat(length - 4) }));
      expect(screen.getAllByText('met')).toHaveLength(length === 9 || length === 129 ? 4 : 5);
    }
  });
  it('exposes loading, retry and empty results and blocks duplicate submits', () => {
    const retry = vi.fn();
    const view = render(h(CardSkeletons, { label: 'Loading records' }));
    expect(screen.getByRole('status').textContent).toContain('Loading records');
    view.rerender(h(RetryPanel, { message: 'Unavailable', onRetry: retry }));
    expect(screen.getByRole('alert').textContent).toContain('Unavailable');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    view.rerender(h(Button, { onClick: retry, isLoading: true, loadingText: 'Retrying' }));
    fireEvent.click(screen.getByRole('button', { name: 'Retrying' }));
    expect(retry).toHaveBeenCalledTimes(1);
    view.rerender(h(EmptyState, { title: 'No results' }));
    expect(screen.getByRole('status').textContent).toContain('No results');
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('withholds protected actions until a session has the required permission', () => {
    const page = () =>
      h(OperationsPage, {
        title: 'Applications',
        permission: PermissionCode.ROSTER_MANAGE,
        children: h('button', null, 'Approve'),
      });
    const view = render(page());
    expect(screen.queryByText('Approve')).toBeNull();
    session.isLoading = false;
    view.rerender(page());
    expect(screen.getByRole('alert').textContent).toContain('do not have access');
    expect(screen.queryByText('Approve')).toBeNull();
    session.user.permissions = [PermissionCode.ROSTER_MANAGE];
    view.rerender(page());
    expect(screen.getByRole('button', { name: 'Approve' })).toBeTruthy();
  });
});
