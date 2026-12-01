import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Button, Input, Select, Textarea } from './controls.jsx';
import { EmptyState, ErrorState, LoadingState } from './feedback.jsx';
import { Tabs } from './navigation.jsx';

afterEach(cleanup);

test('form controls expose names, errors, and disabled behavior', () => {
  const onClick = vi.fn();
  render(<><Input label="Email" error="Enter a valid email" /><Textarea label="Notes" hint="Optional" /><Select label="Preference"><option>Default</option></Select><Button disabled onClick={onClick}>Continue</Button></>);
  expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('Enter a valid email');
  expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAccessibleDescription('Optional');
  expect(screen.getByRole('combobox', { name: 'Preference' })).toHaveValue('Default');
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(onClick).not.toHaveBeenCalled();
});

test('renders empty, loading and error states with retry', () => {
  const retry = vi.fn();
  render(<><EmptyState title="No records" description="Nothing matches" /><LoadingState label="Loading example" /><ErrorState description="Try again later" onRetry={retry} /></>);
  expect(screen.getByRole('heading', { name: 'No records' })).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('Loading example');
  expect(screen.getByRole('alert')).toHaveTextContent('Try again later');
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledOnce();
});

test('tabs move focus and activate with arrow keys', () => {
  render(<Tabs label="Examples" items={[{ label: 'One', content: 'First' }, { label: 'Two', content: 'Second' }]} />);
  const first = screen.getByRole('tab', { name: 'One' });
  first.focus();
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus();
  expect(screen.getByRole('tabpanel', { name: 'Two' })).toHaveTextContent('Second');
});
