export type UserRole = 'user' | 'agent' | 'admin';

export function canViewTicket(
  actor: { id: number; role: UserRole },
  ticketOwnerId: number
): boolean {
  if (actor.role === 'agent' || actor.role === 'admin') return true;
  return actor.id === ticketOwnerId;
}

export function canUpdateTicket(role: UserRole): boolean {
  return role === 'agent' || role === 'admin';
}

export function canDeleteTicket(role: UserRole): boolean {
  return role === 'admin';
}

export function canPostInternalNote(role: UserRole): boolean {
  return role === 'agent' || role === 'admin';
}

export function filterVisibleMessages<T extends { isInternal: boolean }>(
  messages: T[],
  role: UserRole
): T[] {
  if (role === 'agent' || role === 'admin') return messages;
  return messages.filter((m) => !m.isInternal);
}

