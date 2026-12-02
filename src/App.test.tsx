// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

/** UI behavior checks (AC6, F4, F5) — the component tree rendered with jsdom. */
describe('App integration', () => {
  beforeEach(() => cleanup());

  it('UI1 room switching: 10:00–11:00 is Unavailable in Seminar Room B and Available in Study Lounge D (F5)', async () => {
    const user = userEvent.setup();
    render(<App />);

    const select = screen.getByLabelText(/^Room/);
    await user.selectOptions(select, 'room-102');
    await user.type(screen.getByLabelText('Start time'), '10:00');
    await user.type(screen.getByLabelText('End time'), '11:00');
    await user.click(screen.getByRole('button', { name: 'Check Availability' }));
    expect(screen.getByRole('status')).toHaveTextContent('Unavailable');
    expect(screen.getByRole('status')).toHaveTextContent('Dr. Patel');

    // Changing the room clears the previous result (F5) ...
    await user.selectOptions(select, 'room-104');
    expect(screen.queryByRole('status')).toBeNull();

    // ... and re-checking uses the new room's own bookings.
    await user.click(screen.getByRole('button', { name: 'Check Availability' }));
    expect(screen.getByRole('status')).toHaveTextContent('Available');
    expect(within(screen.getByRole('status')).queryByText(/Dr. Patel/)).toBeNull();
  });

  it('UI2 empty state: 200 attendees shows the no-match message and disables the check button (F4)', async () => {
    const user = userEvent.setup();
    render(<App />);

    const attendees = screen.getByLabelText('Attendees');
    await user.clear(attendees);
    await user.type(attendees, '200');

    expect(screen.getByText(/No rooms match the selected requirements/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Room/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Check Availability' })).toBeDisabled();
  });

  it('UI3 equipment filter narrows the dropdown to rooms with ALL items (F2)', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByLabelText('Projector'));
    await user.click(screen.getByLabelText('Computers'));
    const options = within(screen.getByLabelText(/^Room/)).getAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(['Computer Lab C — IT Center · 40 seats (Blocked)']);
  });
});

describe('Explain availability (UI)', () => {
  beforeEach(() => cleanup());

  it('UI4 explanation appears only after the deterministic status, is labelled, and the status stays unchanged (AC5)', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.queryByRole('button', { name: /Explain availability/ })).toBeNull();

    await user.type(screen.getByLabelText('Start time'), '09:30');
    await user.type(screen.getByLabelText('End time'), '10:30');
    await user.click(screen.getByRole('button', { name: 'Check Availability' }));
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Unavailable');

    await user.click(screen.getByRole('button', { name: /Explain availability/ }));
    const note = await screen.findByRole('note', { name: 'AI-generated explanation' }, { timeout: 3000 });
    expect(note).toHaveTextContent(/AI-generated explanation/);
    expect(note).toHaveTextContent(/overlaps/i);
    expect(screen.getByRole('status')).toHaveTextContent('Unavailable');
    expect(screen.getByRole('status')).toHaveTextContent('Prof. Chen');
  });

  it('UI5 changing an input clears the explanation (no stale AI text)', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Start time'), '10:00');
    await user.type(screen.getByLabelText('End time'), '11:00');
    await user.click(screen.getByRole('button', { name: 'Check Availability' }));
    await user.click(screen.getByRole('button', { name: /Explain availability/ }));
    await screen.findByRole('note', {}, { timeout: 3000 });
    await user.selectOptions(screen.getByLabelText(/^Room/), 'room-102');
    expect(screen.queryByRole('note')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
