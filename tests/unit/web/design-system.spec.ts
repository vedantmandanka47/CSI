import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/field';
import { Pagination, TableRegion } from '@/components/ui/data-view';
import { Notice } from '@/components/ui/feedback';

describe('Shared UI semantics', () => {
  it('links the field label, hint and error without losing existing descriptions', () => {
    const markup = renderToStaticMarkup(createElement(Input, {
      id: 'email', label: 'Email', type: 'email', required: true, hint: 'Use your GCET email',
      error: 'Check the address', 'aria-describedby': 'instructions',
    }));
    expect(markup).toContain('for="email"');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="instructions email-hint email-error"');
    expect(markup).toContain('id="email-error" role="alert"');
  });

  it('labels selects and textareas with native controls', () => {
    const props = { id: 'reason', label: 'Reason' };
    const select = renderToStaticMarkup(createElement(Select, props));
    const textarea = renderToStaticMarkup(createElement(Textarea, { ...props, rows: 3 }));
    expect(select).toContain('for="reason"');
    expect(select).toContain('<select id="reason"');
    expect(textarea).toContain('rows="3"');
    expect(textarea).toContain('id="reason"');
  });

  it('prevents duplicate submissions while pending', () => {
    const markup = renderToStaticMarkup(createElement(Button, {
      isLoading: true, loadingText: 'Saving', type: 'submit',
    }, 'Save'));
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('disabled=""');
    expect(markup).toContain('Saving');
  });

  it('keeps a wide table keyboard accessible', () => {
    const markup = renderToStaticMarkup(createElement(TableRegion, { label: 'Members', children: 'Table' }));
    expect(markup).toContain('tabindex="0"');
    expect(markup).toContain('aria-label="Members"');
  });

  it('hides redundant pagination and disables the previous control on page one', () => {
    const props = { page: 1, disabled: false, onChange: () => undefined };
    expect(renderToStaticMarkup(createElement(Pagination, { ...props, totalPages: 1 }))).toBe('');
    const pages = renderToStaticMarkup(createElement(Pagination, { ...props, totalPages: 2 }));
    expect(pages.match(/disabled=""/g)).toHaveLength(1);
    expect(pages).toMatch(/disabled="">Previous/);
  });

  it('announces errors and success messages separately', () => {
    const notice = (error: boolean) => renderToStaticMarkup(createElement(Notice, { error, children: 'Message' }));
    expect(notice(true)).toContain('role="alert"');
    expect(notice(false)).toContain('role="status"');
  });
});
