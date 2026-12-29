export interface BriefFieldSchema {
  key: string;
  label?: string;
  type?: 'text' | 'number' | 'date' | 'checkbox' | 'checkbox_group' | 'dropdown' | 'radio';
  options?: string[];
  required?: boolean;
  show_when?: Record<string, string | string[] | boolean>;
}

export interface BriefSchema {
  variants?: string[];
  sections?: Array<{
    key: string;
    label: string;
    fields?: BriefFieldSchema[];
  }>;
}

export function validateBriefSchema(
  schema: BriefSchema,
  rawAnswers: Record<string, unknown>,
  variant?: string | null
): { ok: true; answers: Record<string, unknown> } | { ok: false; errors: Record<string, string[]> } {
  const context: Record<string, unknown> = { ...rawAnswers, variant: variant ?? null };
  const errors: Record<string, string[]> = {};
  const clean: Record<string, unknown> = {};

  for (const section of schema.sections ?? []) {
    for (const field of section.fields ?? []) {
      if (!isVisible(field, context)) continue;

      const value = rawAnswers[field.key];
      const type = field.type ?? 'text';

      if (field.required && isEmpty(value)) {
        errors[`answers.${field.key}`] = [`Field ${field.label ?? field.key} wajib diisi.`];
        continue;
      }

      if (value === undefined || value === null || value === '') continue;

      const options = field.options ?? [];
      if ((type === 'dropdown' || type === 'radio') && options.length > 0) {
        if (typeof value !== 'string' || !options.includes(value)) {
          errors[`answers.${field.key}`] = [`Pilihan tidak valid untuk ${field.key}.`];
          continue;
        }
      }

      if (type === 'checkbox_group' && options.length > 0) {
        if (!Array.isArray(value)) {
          errors[`answers.${field.key}`] = [`Field ${field.key} harus berupa daftar pilihan.`];
          continue;
        }
        const invalid = value.filter((item) => typeof item !== 'string' || !options.includes(item));
        if (invalid.length > 0) {
          errors[`answers.${field.key}`] = [`Terdapat pilihan tidak valid pada ${field.key}.`];
          continue;
        }
      }

      if (type === 'number' && Number.isNaN(Number(value))) {
        errors[`answers.${field.key}`] = [`Field ${field.key} harus berupa angka.`];
        continue;
      }

      clean[field.key] = value;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }
  return { ok: true, answers: clean };
}

export function buildBriefSummary(
  templateName: string,
  answers: Record<string, unknown>,
  variant?: string | null
): string {
  const lines = [`Brief: ${templateName}`];
  if (variant) lines.push(`Varian: ${variant}`);
  for (const [key, value] of Object.entries(answers)) {
    const rendered = Array.isArray(value)
      ? value.join(', ')
      : typeof value === 'boolean'
        ? value
          ? 'Ya'
          : 'Tidak'
        : String(value);
    lines.push(`- ${key}: ${rendered}`);
  }
  return lines.join('\n');
}

function isVisible(field: BriefFieldSchema, context: Record<string, unknown>): boolean {
  if (!field.show_when) return true;
  for (const [depKey, expected] of Object.entries(field.show_when)) {
    const actual = context[depKey];
    if (Array.isArray(expected)) {
      if (!expected.includes(String(actual))) return false;
    } else if (actual !== expected) {
      return false;
    }
  }
  return true;
}

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}

