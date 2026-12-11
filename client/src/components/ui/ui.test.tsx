import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderUI } from '@/test/render';
import { Button } from './Button';
import { ChipGroup } from './ChipGroup';
import { ConfirmDialog } from './Dialog';
import { Field } from './Field';
import { Input } from './Input';
import { ResponsiveTable } from './ResponsiveTable';
import { Tabs } from './Tabs';
import { useToast } from './Toast';
import { Switch } from './Toggle';

describe('Button', () => {
  it('is disabled and busy while loading', async () => {
    const onClick = vi.fn();
    renderUI(
      <Button loading onClick={onClick}>
        Save
      </Button>,
    );
    const btn = await screen.findByRole('button', { name: /save/i });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
  });
});

describe('Field', () => {
  it('links label, error and translates validation keys', async () => {
    renderUI(
      <Field label="Phone" error="validation.phone" required>
        {(p) => <Input {...p} />}
      </Field>,
      { locale: 'ru' },
    );
    const input = await screen.findByLabelText(/phone/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-required', 'true');
    const error = screen.getByRole('alert');
    expect(error).toHaveTextContent('Введите номер в формате +996 XXX XXX XXX');
    expect(input.getAttribute('aria-describedby')).toContain(error.id);
  });
});

describe('ConfirmDialog', () => {
  function Harness({ onConfirm }: { onConfirm: () => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open</Button>
        <ConfirmDialog open={open} onClose={() => setOpen(false)} onConfirm={onConfirm} destructive />
      </>
    );
  }

  it('opens as an alertdialog in Kyrgyz and confirms', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    renderUI(<Harness onConfirm={onConfirm} />);
    await user.click(await screen.findByRole('button', { name: 'Open' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveAccessibleName('Ишенимиңиз барбы?');
    await user.click(screen.getByRole('button', { name: 'Ырастоо' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('closes on the safe “Back” action of a destructive confirmation', async () => {
    const user = userEvent.setup();
    renderUI(<Harness onConfirm={() => {}} />, { locale: 'en' });
    await user.click(await screen.findByRole('button', { name: 'Open' }));
    await user.click(await screen.findByRole('button', { name: 'Back' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });
});

describe('Tabs', () => {
  it('supports arrow-key navigation', async () => {
    const user = userEvent.setup();
    renderUI(
      <Tabs
        label="Sections"
        items={[
          { id: 'a', label: 'One', content: 'Panel one' },
          { id: 'b', label: 'Two', content: 'Panel two' },
        ]}
      />,
    );
    const first = await screen.findByRole('tab', { name: 'One' });
    first.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus();
    expect(screen.getByText('Panel two')).toBeVisible();
  });
});

describe('ChipGroup', () => {
  function Harness() {
    const [v, setV] = useState<string | null>(null);
    return (
      <ChipGroup
        label="Time"
        value={v}
        onChange={setV}
        options={[
          { value: '10:00', label: '10:00' },
          { value: '10:30', label: '10:30', disabled: true },
          { value: '11:00', label: '11:00' },
        ]}
      />
    );
  }

  it('skips disabled options with arrow keys', async () => {
    const user = userEvent.setup();
    renderUI(<Harness />);
    const first = await screen.findByRole('radio', { name: '10:00' });
    await user.click(first);
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: '11:00' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: '10:30' })).toBeDisabled();
  });
});

describe('Switch', () => {
  it('toggles aria-checked', async () => {
    const user = userEvent.setup();
    function Harness() {
      const [on, setOn] = useState(false);
      return <Switch label="Reminders" checked={on} onCheckedChange={setOn} />;
    }
    renderUI(<Harness />);
    const sw = await screen.findByRole('switch', { name: 'Reminders' });
    await user.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'true');
  });
});

describe('Toast', () => {
  it('announces messages', async () => {
    const user = userEvent.setup();
    function Harness() {
      const toast = useToast();
      return <Button onClick={() => toast.success('Saved!')}>Go</Button>;
    }
    renderUI(<Harness />, { locale: 'en' });
    await user.click(await screen.findByRole('button', { name: 'Go' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Saved!');
  });
});

describe('ResponsiveTable', () => {
  it('renders a captioned table and a mobile list from the same rows', async () => {
    renderUI(
      <ResponsiveTable
        caption="Appointments"
        rows={[{ id: '1', name: 'Азамат' }]}
        getRowId={(r) => r.id}
        columns={[{ key: 'name', header: 'Client', cell: (r) => r.name }]}
      />,
    );
    expect(await screen.findByRole('table', { name: 'Appointments' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Appointments' })).toBeInTheDocument();
  });
});
