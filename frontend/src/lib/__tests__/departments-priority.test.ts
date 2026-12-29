import { describe, expect, it } from 'vitest';
import { derivePriorityFromDepartment } from '../queue';

describe('department-to-priority mapping', () => {
  it('assigns highest priority (critical) to Management regardless of default', () => {
    expect(derivePriorityFromDepartment('Management', 'medium')).toBe('critical');
    expect(derivePriorityFromDepartment('management', 'low')).toBe('critical');
    expect(derivePriorityFromDepartment('Direksi / Management', 'high')).toBe('critical');
  });

  it('preserves department default priority for all other departments', () => {
    expect(derivePriorityFromDepartment('Operasional', 'high')).toBe('high');
    expect(derivePriorityFromDepartment('Marketing', 'medium')).toBe('medium');
    expect(derivePriorityFromDepartment('Finance', 'medium')).toBe('medium');
    expect(derivePriorityFromDepartment('DNP', 'medium')).toBe('medium');
    expect(derivePriorityFromDepartment('PIC', 'medium')).toBe('medium');
    expect(derivePriorityFromDepartment('BSI', 'medium')).toBe('medium');
    expect(derivePriorityFromDepartment('Other', 'low')).toBe('low');
  });
});

