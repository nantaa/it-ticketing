import { describe, expect, it } from 'vitest';
import { processTrainingFlyer } from '../training-flyer';

const requester = { name: 'Rifai', email: 'rifai@delta.co.id' };
const courseLookup = [
  { name: 'Ahli K3 Elevator & Eskalator', jp: 120, days: 12 },
  { name: 'Ahli K3 Umum', jp: 120, days: 12 },
];

describe('processTrainingFlyer', () => {
  it('creates exact title, blended lunch text, and day mismatch warning without blocking', () => {
    const result = processTrainingFlyer(
      {
        training_type: 'Ahli K3 Elevator & Eskalator',
        method: 'Blended',
        dates_online: ['2027-01-11', '2027-01-12'],
        dates_offline: ['2027-01-18', '2027-01-19'],
        location: 'Bekasi, TC Delta',
        lunch: true,
        cp_mode: 'Dikosongkan',
      },
      requester,
      courseLookup,
      { hasClientLogoFile: false }
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.title).toBe('Request flyer: Ahli K3 Elevator & Eskalator (2027-01-11 to 2027-01-19)');
    expect(result.answersJson.training.jp).toBe(120);
    expect(result.answersJson.cp).toBeNull();
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.summaryText).toContain('Makan siang & coffee break 2x saat sesi offline');
  });

  it('rejects overlapping dates in Blended mode', () => {
    const result = processTrainingFlyer(
      {
        training_type: 'Ahli K3 Umum',
        method: 'Blended',
        dates_online: ['2027-01-11', '2027-01-12'],
        dates_offline: ['2027-01-12', '2027-01-15'],
      },
      requester,
      courseLookup,
      { hasClientLogoFile: false }
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors['answers.dates_offline']).toBeDefined();
  });

  it('omits location and forces lunch off for Online mode', () => {
    const result = processTrainingFlyer(
      {
        training_type: 'Ahli K3 Umum',
        method: 'Online',
        dates: ['2027-02-01', '2027-02-02'],
        location: 'Should Be Stripped',
        lunch: true,
      },
      requester,
      courseLookup,
      { hasClientLogoFile: false }
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect('location' in result.answersJson.schedule).toBe(false);
    expect(result.answersJson.facilities).not.toContain('lunch');
  });

  it('requires training_custom, jp, and days when training_type is Lainnya', () => {
    const result = processTrainingFlyer(
      {
        training_type: 'Lainnya',
        method: 'Classical',
        dates: ['2027-02-01'],
      },
      requester,
      courseLookup,
      { hasClientLogoFile: false }
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors['answers.training_custom']).toBeDefined();
    expect(result.errors['answers.jp']).toBeDefined();
    expect(result.errors['answers.days']).toBeDefined();
  });

  it('requires client_logo file only when has_client_logo is true', () => {
    const missing = processTrainingFlyer(
      {
        training_type: 'Ahli K3 Umum',
        has_client_logo: true,
        method: 'Classical',
        dates: ['2027-02-01'],
      },
      requester,
      courseLookup,
      { hasClientLogoFile: false }
    );
    expect(missing.ok).toBe(false);
    if (!missing.ok) {
      expect(missing.errors['client_logo']).toBeDefined();
    }
  });

  it('omits photo_background and min_2_years when parent checkboxes are off', () => {
    const result = processTrainingFlyer(
      {
        training_type: 'Ahli K3 Umum',
        method: 'Classical',
        dates: ['2027-02-01'],
        req_photo: false,
        photo_background: 'Biru',
        req_work_letter: false,
        min_2_years: true,
      },
      requester,
      courseLookup,
      { hasClientLogoFile: false }
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect('photo_background' in result.answersJson.requirements).toBe(false);
    expect('min_2_years' in result.answersJson.requirements).toBe(false);
  });
});

