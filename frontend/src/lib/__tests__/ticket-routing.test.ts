import { describe, expect, it } from 'vitest';
import { getDefaultAssigneeEmail, isValidDeliverableUrl } from '../ticket-routing';

describe('ticket routing & deliverable URL helpers', () => {
  it('maps each service track to its default Penanggung Jawab', () => {
    expect(getDefaultAssigneeEmail('it')).toBe('aryo@gmail.com');
    expect(getDefaultAssigneeEmail('uiux')).toBe('kevin@gmail.com');
    expect(getDefaultAssigneeEmail('dkv')).toBe('didit@gmail.com');
  });

  it('validates Google Drive deliverable URLs safely', () => {
    expect(isValidDeliverableUrl('')).toBe(true);
    expect(isValidDeliverableUrl('https://drive.google.com/drive/folders/abc123')).toBe(true);
    expect(isValidDeliverableUrl('javascript:alert(1)')).toBe(false);
    expect(isValidDeliverableUrl('not-a-url')).toBe(false);
  });
});

