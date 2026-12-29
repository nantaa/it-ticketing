import { describe, expect, it } from 'vitest';
import { validateBriefSchema, type BriefSchema } from '../brief-validator';

const bannerSchema: BriefSchema = {
  variants: ['standard', 'custom'],
  sections: [
    {
      key: 'standard',
      label: 'Checklist Standar',
      fields: [
        {
          key: 'checklist',
          label: 'Elemen Standar',
          type: 'checkbox_group',
          options: ['logo_delta', 'judul_event', 'tanggal_event'],
          show_when: { variant: 'standard' },
        },
      ],
    },
    {
      key: 'custom',
      label: 'Checklist Custom',
      fields: [
        {
          key: 'dimensions',
          label: 'Ukuran Custom',
          type: 'text',
          required: true,
          show_when: { variant: 'custom' },
        },
      ],
    },
  ],
};

describe('validateBriefSchema', () => {
  it('accepts standard banner without custom dimensions and strips hidden keys', () => {
    const result = validateBriefSchema(
      bannerSchema,
      { checklist: ['logo_delta'], dimensions: 'should-be-stripped' },
      'standard'
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.answers).toEqual({ checklist: ['logo_delta'] });
  });

  it('requires dimensions for custom banner variant', () => {
    const result = validateBriefSchema(bannerSchema, {}, 'custom');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors['answers.dimensions']).toBeDefined();
  });

  it('rejects invalid dropdown option', () => {
    const schema: BriefSchema = {
      sections: [
        {
          key: 'zoom',
          label: 'Zoom',
          fields: [
            {
              key: 'format',
              label: 'Format',
              type: 'dropdown',
              options: ['standard_16_9', 'mirror_friendly'],
            },
          ],
        },
      ],
    };
    const result = validateBriefSchema(schema, { format: 'BAD_VALUE' });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors['answers.format']).toBeDefined();
  });
});

