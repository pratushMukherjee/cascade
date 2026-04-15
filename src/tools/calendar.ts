export interface CalendarEvent {
  id: number;
  title: string;
  attendees: readonly string[];
  startsAt: Date;
  durationMin: number;
}

export class CalendarConflictError extends Error {
  constructor(title: string, conflicting: string) {
    super(`event "${title}" conflicts with existing event "${conflicting}"`);
    this.name = 'CalendarConflictError';
  }
}

export class Calendar {
  private events = new Map<number, CalendarEvent>();
  private nextId = 1;

  scheduleMeeting(input: {
    title: string;
    attendees: readonly string[];
    startsAt: Date;
    durationMin: number;
  }): CalendarEvent {
    const inputEnd = new Date(input.startsAt.getTime() + input.durationMin * 60_000);
    for (const existing of this.events.values()) {
      const existingEnd = new Date(
        existing.startsAt.getTime() + existing.durationMin * 60_000,
      );
      const overlap = input.startsAt < existingEnd && existing.startsAt < inputEnd;
      const sharedAttendee = existing.attendees.some((a) => input.attendees.includes(a));
      if (overlap && sharedAttendee) {
        throw new CalendarConflictError(input.title, existing.title);
      }
    }
    const event: CalendarEvent = { id: this.nextId++, ...input };
    this.events.set(event.id, event);
    return event;
  }

  listEvents(): CalendarEvent[] {
    return [...this.events.values()].sort(
      (a, b) => a.startsAt.getTime() - b.startsAt.getTime(),
    );
  }

  count(): number {
    return this.events.size;
  }
}
