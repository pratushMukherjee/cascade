import { z } from 'zod';
import { Calendar } from '../tools/calendar.js';
import { CRM } from '../tools/crm.js';
import { Money, money } from '../money.js';

export interface Tool<S extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  schema: S;
  execute: (args: z.infer<S>) => Promise<unknown>;
}

export function buildToolRegistry(opts: {
  crm: CRM;
  calendar: Calendar;
  getBudget: (campaignId: number) => Money;
  updateBid: (campaignId: number, bid: Money) => void;
  pauseCampaign: (campaignId: number) => void;
}): Record<string, Tool> {
  const findContactTool: Tool<z.ZodObject<{ email: z.ZodString }>> = {
    name: 'callCRM',
    description: 'Look up a contact by email in the agency CRM.',
    schema: z.object({ email: z.string().email() }),
    execute: async ({ email }) => {
      const contact = opts.crm.findContact(email);
      return contact ?? { found: false };
    },
  };

  const scheduleTool: Tool<
    z.ZodObject<{
      title: z.ZodString;
      attendees: z.ZodArray<z.ZodString>;
      startsAt: z.ZodString;
      durationMin: z.ZodNumber;
    }>
  > = {
    name: 'scheduleMeeting',
    description: 'Schedule a meeting on the account manager calendar.',
    schema: z.object({
      title: z.string().min(1),
      attendees: z.array(z.string()).min(1),
      startsAt: z.string(),
      durationMin: z.number().int().positive(),
    }),
    execute: async ({ title, attendees, startsAt, durationMin }) => {
      return opts.calendar.scheduleMeeting({
        title,
        attendees,
        startsAt: new Date(startsAt),
        durationMin,
      });
    },
  };

  const getBudgetTool: Tool<z.ZodObject<{ campaignId: z.ZodNumber }>> = {
    name: 'getBudget',
    description: 'Return the remaining budget for a campaign.',
    schema: z.object({ campaignId: z.number().int().positive() }),
    execute: async ({ campaignId }) => {
      return { budget: opts.getBudget(campaignId).toString() };
    },
  };

  const updateBidTool: Tool<z.ZodObject<{ campaignId: z.ZodNumber; bid: z.ZodString }>> = {
    name: 'updateBid',
    description: 'Raise or lower the bid on a campaign.',
    schema: z.object({ campaignId: z.number().int().positive(), bid: z.string() }),
    execute: async ({ campaignId, bid }) => {
      opts.updateBid(campaignId, money(bid));
      return { ok: true };
    },
  };

  const pauseTool: Tool<z.ZodObject<{ campaignId: z.ZodNumber }>> = {
    name: 'pauseCampaign',
    description: 'Pause a running campaign.',
    schema: z.object({ campaignId: z.number().int().positive() }),
    execute: async ({ campaignId }) => {
      opts.pauseCampaign(campaignId);
      return { ok: true };
    },
  };

  return {
    callCRM: findContactTool,
    scheduleMeeting: scheduleTool,
    getBudget: getBudgetTool,
    updateBid: updateBidTool,
    pauseCampaign: pauseTool,
  };
}
