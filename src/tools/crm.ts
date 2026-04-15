export interface Contact {
  id: number;
  email: string;
  name: string;
  company: string;
}

export interface Deal {
  id: number;
  contactId: number;
  amount: string;
  stage: 'prospect' | 'qualified' | 'negotiation' | 'closed_won' | 'closed_lost';
}

export class CRM {
  private contacts = new Map<number, Contact>();
  private byEmail = new Map<string, number>();
  private deals = new Map<number, Deal>();
  private nextContactId = 1;
  private nextDealId = 1;

  createContact(input: Omit<Contact, 'id'>): Contact {
    if (this.byEmail.has(input.email.toLowerCase())) {
      throw new Error(`contact already exists for ${input.email}`);
    }
    const contact: Contact = { id: this.nextContactId++, ...input };
    this.contacts.set(contact.id, contact);
    this.byEmail.set(contact.email.toLowerCase(), contact.id);
    return contact;
  }

  findContact(email: string): Contact | undefined {
    const id = this.byEmail.get(email.toLowerCase());
    return id ? this.contacts.get(id) : undefined;
  }

  createDeal(input: { contactId: number; amount: string; stage?: Deal['stage'] }): Deal {
    if (!this.contacts.has(input.contactId)) {
      throw new Error(`unknown contact: ${input.contactId}`);
    }
    const deal: Deal = {
      id: this.nextDealId++,
      contactId: input.contactId,
      amount: input.amount,
      stage: input.stage ?? 'prospect',
    };
    this.deals.set(deal.id, deal);
    return deal;
  }

  listDealsByContact(contactId: number): Deal[] {
    return [...this.deals.values()].filter((d) => d.contactId === contactId);
  }

  count(): { contacts: number; deals: number } {
    return { contacts: this.contacts.size, deals: this.deals.size };
  }
}
