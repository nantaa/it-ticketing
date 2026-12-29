import { describe, expect, it } from 'vitest';
import {
  canDeleteTicket,
  canPostInternalNote,
  canUpdateTicket,
  canViewTicket,
  filterVisibleMessages,
} from '../ticket-access';

describe('ticket access & message visibility', () => {
  it('allows owner, agent, and admin to view a ticket, denying other users', () => {
    expect(canViewTicket({ id: 10, role: 'user' }, 10)).toBe(true);
    expect(canViewTicket({ id: 11, role: 'user' }, 10)).toBe(false);
    expect(canViewTicket({ id: 2, role: 'agent' }, 10)).toBe(true);
    expect(canViewTicket({ id: 1, role: 'admin' }, 10)).toBe(true);
  });

  it('restricts updates to agent/admin and deletes to admin only', () => {
    expect(canUpdateTicket('user')).toBe(false);
    expect(canUpdateTicket('agent')).toBe(true);
    expect(canUpdateTicket('admin')).toBe(true);

    expect(canDeleteTicket('user')).toBe(false);
    expect(canDeleteTicket('agent')).toBe(false);
    expect(canDeleteTicket('admin')).toBe(true);
  });

  it('hides internal notes from regular users and blocks them from posting internal notes', () => {
    const messages = [
      { id: 1, body: 'Public reply', isInternal: false },
      { id: 2, body: 'Secret internal note', isInternal: true },
    ];

    expect(canPostInternalNote('user')).toBe(false);
    expect(canPostInternalNote('agent')).toBe(true);
    expect(canPostInternalNote('admin')).toBe(true);

    expect(filterVisibleMessages(messages, 'user')).toEqual([
      { id: 1, body: 'Public reply', isInternal: false },
    ]);
    expect(filterVisibleMessages(messages, 'agent')).toHaveLength(2);
    expect(filterVisibleMessages(messages, 'admin')).toHaveLength(2);
  });
});

