import { describe, expect, it } from 'vitest';
import { CRM } from '../src/tools/crm.js';
import { Calendar, CalendarConflictError } from '../src/tools/calendar.js';

describe('CRM tool', () => {
  it('creates and finds a contact', () => {
    const crm = new CRM();
    const c = crm.createContact({ email: 'a@x.com', name: 'Alice', company: 'X' });
    expect(c.id).toBeGreaterThan(0);
    const found = crm.findContact('A@X.com');
    expect(found?.email).toBe('a@x.com');
  });

  it('creates a deal attached to a contact', () => {
    const crm = new CRM();
    const c = crm.createContact({ email: 'b@x.com', name: 'Bob', company: 'X' });
    const d = crm.createDeal({ contactId: c.id, amount: '5000.00' });
    expect(d.contactId).toBe(c.id);
    expect(crm.listDealsByContact(c.id)).toHaveLength(1);
  });

  it('rejects duplicate contact emails', () => {
    const crm = new CRM();
    crm.createContact({ email: 'dup@x.com', name: 'N', company: 'X' });
    expect(() => crm.createContact({ email: 'dup@x.com', name: 'M', company: 'Y' })).toThrow();
  });
});

describe('Calendar tool', () => {
  it('schedules a meeting', () => {
    const cal = new Calendar();
    const evt = cal.scheduleMeeting({
      title: 'Q2 Kickoff',
      attendees: ['am@gr0.dev', 'client@acme.com'],
      startsAt: new Date('2026-04-20T15:00:00Z'),
      durationMin: 30,
    });
    expect(evt.id).toBeGreaterThan(0);
    expect(cal.count()).toBe(1);
  });

  it('detects a conflict when attendees overlap in time', () => {
    const cal = new Calendar();
    cal.scheduleMeeting({
      title: 'First',
      attendees: ['shared@gr0.dev'],
      startsAt: new Date('2026-04-20T15:00:00Z'),
      durationMin: 60,
    });
    expect(() =>
      cal.scheduleMeeting({
        title: 'Second',
        attendees: ['shared@gr0.dev'],
        startsAt: new Date('2026-04-20T15:30:00Z'),
        durationMin: 30,
      }),
    ).toThrow(CalendarConflictError);
  });

  it('allows back-to-back meetings for different attendees', () => {
    const cal = new Calendar();
    cal.scheduleMeeting({
      title: 'A',
      attendees: ['x@gr0.dev'],
      startsAt: new Date('2026-04-20T15:00:00Z'),
      durationMin: 30,
    });
    cal.scheduleMeeting({
      title: 'B',
      attendees: ['y@gr0.dev'],
      startsAt: new Date('2026-04-20T15:00:00Z'),
      durationMin: 30,
    });
    expect(cal.count()).toBe(2);
  });
});
