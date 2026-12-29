'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Loader2, Plus, Trash2 } from 'lucide-react';
import { MultiDateCalendar } from '@/components/ui/multi-date-calendar';
import { WizardProgress } from '@/components/tickets/WizardProgress';
import {
  formatMonthLabel,
  nextMonthKey,
  type BlendedDates,
} from '@/lib/multi-date';

export interface FlyerCourseOption {
  id: number;
  name: string;
  certificationBody: string;
  categoryGroup: string | null;
  jp: number;
  days: number;
  defaultMethod: string;
}

export interface FlyerSubmitSuccess {
  ticketNumbers: string[];
  batchId?: string;
  warnings?: string[];
}

interface TrainingFlyerBriefFormProps {
  requesterName: string;
  requesterEmail: string;
  courses: FlyerCourseOption[];
  onSubmitSingle: (formData: FormData) => Promise<FlyerSubmitSuccess>;
  onSubmitBatch: (formData: FormData) => Promise<FlyerSubmitSuccess>;
  onCancel: () => void;
}

type Method = 'Classical' | 'Online' | 'Blended';

interface MonthSchedule {
  monthKey: string;
  dates: string[];
  blended: BlendedDates;
}

function getDefaultMonthKey(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
}

export function TrainingFlyerBriefForm({
  requesterName,
  requesterEmail,
  courses,
  onSubmitSingle,
  onSubmitBatch,
  onCancel,
}: TrainingFlyerBriefFormProps) {
  // 1. Requester
  const [dueDate, setDueDate] = useState('');

  // 2. Logo & photo (ONLY these 2 uploads allowed)
  const [hasClientLogo, setHasClientLogo] = useState(false);
  const [clientLogoFile, setClientLogoFile] = useState<File | null>(null);
  const [mainPhotoFile, setMainPhotoFile] = useState<File | null>(null);

  // 3. Training
  const [trainingType, setTrainingType] = useState('');
  const [trainingCustom, setTrainingCustom] = useState('');
  const [jp, setJp] = useState('');
  const [days, setDays] = useState('');

  // 4. Method, schedule, multi-month, location
  const [method, setMethod] = useState<Method>('Classical');
  const [multiMonth, setMultiMonth] = useState(false);
  const [singleMonthKey, setSingleMonthKey] = useState(getDefaultMonthKey);
  const [singleDates, setSingleDates] = useState<string[]>([]);
  const [singleBlended, setSingleBlended] = useState<BlendedDates>({ online: [], offline: [] });
  const [months, setMonths] = useState<MonthSchedule[]>(() => [
    { monthKey: getDefaultMonthKey(), dates: [], blended: { online: [], offline: [] } },
  ]);
  const [location, setLocation] = useState('Bekasi, TC Delta');

  // 5. Participant requirements (text printed on flyer — NO personal doc uploads)
  const [diplomaLevel, setDiplomaLevel] = useState<'SMP' | 'SMA' | 'D3' | 'S1'>('D3');
  const [diplomaMajor, setDiplomaMajor] = useState('Teknik');
  const [excludeComputer, setExcludeComputer] = useState(true);
  const [excludeOther, setExcludeOther] = useState('');
  const [reqKtp, setReqKtp] = useState(true);
  const [reqPhoto, setReqPhoto] = useState(true);
  const [photoBackground, setPhotoBackground] = useState<'Merah' | 'Biru'>('Merah');
  const [reqWorkLetter, setReqWorkLetter] = useState(true);
  const [min2Years, setMin2Years] = useState(false);
  const [reqStatement, setReqStatement] = useState(true);
  const [reqCv, setReqCv] = useState(true);
  const [reqHealth, setReqHealth] = useState(true);
  const [safetyShoes, setSafetyShoes] = useState(true);
  const [safetyHelmet, setSafetyHelmet] = useState(true);
  const [phone, setPhone] = useState(true);
  const [laptop, setLaptop] = useState(true);

  // 6. Facilities & certificates (preserve lunch choice across Online toggle)
  const [emodul, setEmodul] = useState(true);
  const [ebahanPresentasi, setEbahanPresentasi] = useState(true);
  const [pinAhliK3, setPinAhliK3] = useState(true);
  const [trainingKitSouvenir, setTrainingKitSouvenir] = useState(true);
  const [savedLunchChoice, setSavedLunchChoice] = useState(true);
  const [sertifikat, setSertifikat] = useState(true);
  const [skp, setSkp] = useState(true);
  const [lisensi, setLisensi] = useState(true);
  const [esertifikat, setEsertifikat] = useState(true);

  // 7. Contact & notes
  const [cpMode, setCpMode] = useState<'Dikosongkan' | 'Isi sendiri'>('Dikosongkan');
  const [cpText, setCpText] = useState('');
  const [extraInfo, setExtraInfo] = useState('');

  // Flow (1-screen-per-step questionnaire)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [reviewing, setReviewing] = useState(false);
  const [showLogoPanel, setShowLogoPanel] = useState(false);
  const [showCustomDetails, setShowCustomDetails] = useState(false);
  const [showContactPanel, setShowContactPanel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  const groupedCourses = useMemo(
    () => ({
      kemnaker: courses.filter((c) => c.certificationBody === 'KEMNAKER'),
      bnsp: courses.filter((c) => c.certificationBody === 'BNSP'),
    }),
    [courses]
  );

  const handleTrainingChange = (value: string) => {
    setTrainingType(value);
    if (value === 'Lainnya') {
      setJp('');
      setDays('');
      return;
    }
    const found = courses.find((c) => c.name === value);
    if (found) {
      setJp(String(found.jp));
      setDays(String(found.days));
      if (found.defaultMethod === 'Classical' || found.defaultMethod === 'Online' || found.defaultMethod === 'Blended') {
        setMethod(found.defaultMethod);
      }
    }
  };

  const addMonth = () => {
    if (months.length >= 12) return;
    const lastKey = months[months.length - 1]?.monthKey ?? getDefaultMonthKey();
    const candidate = nextMonthKey(lastKey, 1);
    setMonths((prev) => [
      ...prev,
      { monthKey: candidate, dates: [], blended: { online: [], offline: [] } },
    ]);
  };

  const updateMonth = (index: number, patch: Partial<MonthSchedule>) => {
    setMonths((prev) => prev.map((m, i) => (i === index ? { ...m, ...patch } : m)));
  };

  const removeMonth = (index: number) => {
    if (months.length <= 1) return;
    setMonths((prev) => prev.filter((_, i) => i !== index));
  };

  const effectiveLunch = method === 'Online' ? false : savedLunchChoice;

  const singleSelectedCount =
    method === 'Blended'
      ? new Set([...singleBlended.online, ...singleBlended.offline]).size
      : new Set(singleDates).size;

  const singleDaysMismatch =
    !multiMonth &&
    days !== '' &&
    Number(days) > 0 &&
    singleSelectedCount > 0 &&
    singleSelectedCount !== Number(days);

  const validateVisible = (): boolean => {
    const errs: Record<string, string> = {};
    if (!trainingType) errs.training_type = 'Pilih jenis pelatihan.';
    if (trainingType === 'Lainnya' && !trainingCustom.trim()) {
      errs.training_custom = 'Nama pelatihan wajib diisi.';
    }
    if (!jp || Number(jp) <= 0) errs.jp = 'JP wajib diisi.';
    if (!days || Number(days) <= 0) errs.days = 'Jumlah hari wajib diisi.';
    if (hasClientLogo && !clientLogoFile) errs.client_logo = 'Upload logo klien wajib.';
    if (clientLogoFile && clientLogoFile.size > 5 * 1024 * 1024) errs.client_logo = 'Maksimal 5 MB.';
    if (mainPhotoFile && mainPhotoFile.size > 5 * 1024 * 1024) errs.main_photo = 'Maksimal 5 MB.';

    if (multiMonth) {
      months.forEach((m, idx) => {
        if (method === 'Blended') {
          if (m.blended.online.length === 0 || m.blended.offline.length === 0) {
            errs[`month_${idx}`] = `Pilih tanggal online dan offline untuk ${formatMonthLabel(m.monthKey)}.`;
          }
        } else if (m.dates.length === 0) {
          errs[`month_${idx}`] = `Pilih minimal 1 tanggal untuk ${formatMonthLabel(m.monthKey)}.`;
        }
      });
    } else if (method === 'Blended') {
      if (singleBlended.online.length === 0 || singleBlended.offline.length === 0) {
        errs.schedule = 'Pilih tanggal online dan offline pada kalender.';
      }
    } else if (singleDates.length === 0) {
      errs.schedule = 'Pilih minimal 1 tanggal pada kalender.';
    }

    if (method !== 'Online' && !location.trim()) errs.location = 'Lokasi wajib diisi.';
    if (cpMode === 'Isi sendiri' && !cpText.trim()) errs.cp_text = 'Nama dan nomor WhatsApp wajib diisi.';

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const buildBaseAnswers = () => {
    const base: Record<string, unknown> = {
      due_date: dueDate || null,
      has_client_logo: hasClientLogo,
      training_type: trainingType,
      jp: Number(jp),
      days: Number(days),
      method,
      diploma_level: diplomaLevel,
      diploma_major: diplomaMajor,
      exclude_computer: excludeComputer,
      exclude_other: excludeOther,
      req_ktp: reqKtp,
      req_photo: reqPhoto,
      req_work_letter: reqWorkLetter,
      req_statement: reqStatement,
      req_cv: reqCv,
      req_health: reqHealth,
      safety_shoes: safetyShoes,
      safety_helmet: safetyHelmet,
      phone,
      laptop,
      emodul,
      ebahan_presentasi: ebahanPresentasi,
      pin_ahli_k3: pinAhliK3,
      training_kit_souvenir: trainingKitSouvenir,
      lunch: effectiveLunch,
      sertifikat,
      skp,
      lisensi,
      esertifikat,
      cp_mode: cpMode,
      extra_info: extraInfo,
    };
    if (trainingType === 'Lainnya') base.training_custom = trainingCustom;
    if (method !== 'Online') base.location = location;
    if (reqPhoto) base.photo_background = photoBackground;
    if (reqWorkLetter) base.min_2_years = min2Years;
    if (cpMode === 'Isi sendiri') base.cp_text = cpText;
    return base;
  };

  const handleConfirmSubmit = async () => {
    if (submitting) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      const base = buildBaseAnswers();
      if (hasClientLogo && clientLogoFile) fd.append('client_logo', clientLogoFile);
      if (mainPhotoFile) fd.append('main_photo', mainPhotoFile);

      if (multiMonth) {
        fd.append('answers', JSON.stringify(base));
        fd.append(
          'months',
          JSON.stringify(
            months.map((m) => ({
              monthKey: m.monthKey,
              dates: method === 'Blended' ? [] : m.dates,
              dates_online: method === 'Blended' ? m.blended.online : [],
              dates_offline: method === 'Blended' ? m.blended.offline : [],
            }))
          )
        );
        await onSubmitBatch(fd);
      } else {
        const singlePayload = {
          ...base,
          ...(method === 'Blended'
            ? { dates_online: singleBlended.online, dates_offline: singleBlended.offline }
            : { dates: singleDates }),
        };
        fd.append('service_type', 'dkv');
        fd.append('brief_template_slug', 'training_special');
        fd.append('answers', JSON.stringify(singlePayload));
        await onSubmitSingle(fd);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal mengirim permintaan.');
    } finally {
      setSubmitting(false);
    }
  };

  const validateStep1 = (): boolean => {
    const errs: Record<string, string> = {};
    if (!trainingType) errs.training_type = 'Pilih jenis pelatihan.';
    if (trainingType === 'Lainnya' && !trainingCustom.trim()) {
      errs.training_custom = 'Nama pelatihan wajib diisi.';
    }
    if (!jp || Number(jp) < 1) errs.jp = 'JP minimal 1.';
    if (!days || Number(days) < 1) errs.days = 'Jumlah hari minimal 1.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = (): boolean => {
    const errs: Record<string, string> = {};
    if (multiMonth) {
      months.forEach((m, idx) => {
        if (method === 'Blended') {
          if (m.blended.online.length === 0 || m.blended.offline.length === 0) {
            errs[`month_${idx}`] = `Pilih tanggal online dan offline untuk ${formatMonthLabel(m.monthKey)}.`;
          }
        } else if (m.dates.length === 0) {
          errs[`month_${idx}`] = `Pilih minimal 1 tanggal untuk ${formatMonthLabel(m.monthKey)}.`;
        }
      });
    } else if (method === 'Blended') {
      if (singleBlended.online.length === 0 || singleBlended.offline.length === 0) {
        errs.schedule = 'Pilih tanggal online dan offline pada kalender.';
      }
    } else if (singleDates.length === 0) {
      errs.schedule = 'Pilih minimal 1 tanggal pada kalender.';
    }
    if (method !== 'Online' && !location.trim()) errs.location = 'Lokasi wajib diisi.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep3 = (): boolean => {
    const errs: Record<string, string> = {};
    if (hasClientLogo && !clientLogoFile) {
      errs.client_logo = 'Upload file logo klien (PNG/JPG, maks 5 MB).';
      setShowLogoPanel(true);
    }
    if (cpMode === 'Isi sendiri' && !cpText.trim()) {
      errs.cp_text = 'Nama dan nomor WhatsApp wajib diisi.';
      setShowContactPanel(true);
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const trainingDisplay = trainingType === 'Lainnya' ? trainingCustom : trainingType;
  const inputClass =
    'w-full h-11 px-3.5 bg-white border border-[#DCE1E7] rounded-lg text-base text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F3D6E] focus:ring-2 focus:ring-[#0F3D6E]/15 transition-colors';

  if (reviewing) {
    return (
      <div className="space-y-6 slide-in">
        <WizardProgress steps={['Pelatihan', 'Jadwal', 'Opsi', 'Kirim']} currentStep={4} />
        <div className="pb-4 border-b border-[#DCE1E7]">
          <h2 className="text-lg font-semibold text-[#111827]">Tinjau brief sebelum dikirim</h2>
          <p className="text-sm text-[#4B5563] mt-1">
            {multiMonth
              ? `${months.length} tiket terpisah akan dibuat dalam satu batch untuk tim DKV.`
              : '1 tiket akan dibuat dan masuk ke antrean tim DKV.'}
          </p>
        </div>

        <dl className="divide-y divide-[#EFF2F5] text-sm">
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-[#6B7280]">Pemohon</dt>
            <dd className="text-[#111827] font-medium text-right">{requesterName} ({requesterEmail})</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-[#6B7280]">Pelatihan</dt>
            <dd className="text-[#111827] font-medium text-right tabular">{trainingDisplay} ({jp} JP, {days} hari)</dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-[#6B7280]">Metode</dt>
            <dd className="text-[#111827] font-medium">{method}</dd>
          </div>
          {method !== 'Online' && (
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#6B7280]">Lokasi</dt>
              <dd className="text-[#111827] font-medium text-right">{location}</dd>
            </div>
          )}
          <div className="py-2.5">
            <dt className="text-[#6B7280] mb-1.5">Jadwal dikirim</dt>
            <dd className="space-y-1 tabular text-xs text-[#111827]">
              {multiMonth ? (
                months.map((m) => (
                  <p key={m.monthKey}>
                    <strong>{formatMonthLabel(m.monthKey)}:</strong>{' '}
                    {method === 'Blended'
                      ? `Online (${m.blended.online.join(', ')}) / Offline (${m.blended.offline.join(', ')})`
                      : m.dates.join(', ')}
                  </p>
                ))
              ) : (
                <p>
                  {method === 'Blended'
                    ? `Online (${singleBlended.online.join(', ')}) / Offline (${singleBlended.offline.join(', ')})`
                    : singleDates.join(', ')}
                </p>
              )}
            </dd>
          </div>
          <div className="py-2.5 flex justify-between gap-4">
            <dt className="text-[#6B7280]">CP di flyer</dt>
            <dd className="text-[#111827] font-medium">{cpMode === 'Isi sendiri' ? cpText : 'Dikosongkan'}</dd>
          </div>
        </dl>

        {singleDaysMismatch && (
          <div className="p-3 bg-[#FEF3C7] border border-[#F59E0B]/40 rounded-md text-xs text-[#92400E] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Jumlah tanggal dipilih ({singleSelectedCount}) berbeda dari jumlah hari ({days}). Pengiriman tetap dapat dilanjutkan.</span>
          </div>
        )}

        {submitError && (
          <div className="p-3 bg-[#FEF2F2] border border-[#FCA5A5] rounded-md text-xs text-[#B91C1C]">
            {submitError}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => setReviewing(false)}
            disabled={submitting}
            className="h-10 px-5 rounded-md border border-[#DCE1E7] bg-white text-sm font-medium text-[#374151] hover:bg-[#F6F7F9] transition-colors"
          >
            Kembali ubah
          </button>
          <button
            type="button"
            onClick={handleConfirmSubmit}
            disabled={submitting}
            className="flex-1 h-10 px-5 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
          >
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</> : multiMonth ? `Kirim ${months.length} permintaan` : 'Kirim permintaan'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 slide-in">
      <WizardProgress steps={['Pelatihan', 'Jadwal', 'Opsi', 'Kirim']} currentStep={step} />

      <div className={step === 1 ? 'space-y-6' : 'hidden'}>
        <p className="text-sm text-[#334155] bg-[#EAF1F8] rounded-lg px-4 py-3 leading-relaxed">
          Form ini hanya mengirim <strong>brief</strong> ke tim DKV. Jangan unggah KTP, ijazah, atau CV.
        </p>

        {/* 1. Pemohon */}
        <section className="space-y-4 pb-5 border-b border-[#DCE1E7]">
          <h3 className="text-base font-semibold text-[#111827]">Info pemohon</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="block text-xs text-[#6B7280] mb-1">Nama pemohon</span>
            <span className="text-[#111827] font-medium">{requesterName}</span>
          </div>
          <div>
            <span className="block text-xs text-[#6B7280] mb-1">Email</span>
            <span className="text-[#111827] font-medium">{requesterEmail}</span>
          </div>
          <div>
            <label htmlFor="flyer-due-date" className="block text-xs text-[#6B7280] mb-1">
              Flyer dibutuhkan tanggal
            </label>
            <input
              id="flyer-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* 2. Logo & Foto — moved into Step 3 collapsible row */}
      </div>

      {/* STEP 1 -> PELATIHAN */}
      <div className={step === 1 ? 'space-y-6' : 'hidden'}>
      {/* 3. Pelatihan */}
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-[#111827]">Pilih pelatihan</h3>
        <div>
          <label className="block text-xs text-[#4B5563] mb-1">Jenis pelatihan *</label>
          <select
            value={trainingType}
            onChange={(e) => handleTrainingChange(e.target.value)}
            className={inputClass}
          >
            <option value="">Pilih pelatihan ({courses.length} tersedia)</option>
            <optgroup label="KEMNAKER">
              {groupedCourses.kemnaker.map((c) => (
                <option key={c.id} value={c.name}>{c.name} ({c.jp} JP, {c.days} hari)</option>
              ))}
            </optgroup>
            <optgroup label="BNSP">
              {groupedCourses.bnsp.map((c) => (
                <option key={c.id} value={c.name}>{c.name} ({c.jp} JP, {c.days} hari)</option>
              ))}
            </optgroup>
            <option value="Lainnya">Lainnya (isi manual)</option>
          </select>
          {fieldErrors.training_type && <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.training_type}</p>}
        </div>

        {trainingType === 'Lainnya' && (
          <div>
            <label className="block text-xs text-[#4B5563] mb-1">Nama pelatihan *</label>
            <input
              type="text"
              value={trainingCustom}
              onChange={(e) => setTrainingCustom(e.target.value)}
              placeholder="Contoh: Training K3 Khusus Klien"
              className={inputClass}
            />
            {fieldErrors.training_custom && <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.training_custom}</p>}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 max-w-sm">
          <div>
            <label className="block text-xs text-[#4B5563] mb-1">JP *</label>
            <input type="number" min={1} value={jp} onChange={(e) => setJp(e.target.value)} className={`${inputClass} tabular`} />
            {fieldErrors.jp && <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.jp}</p>}
          </div>
          <div>
            <label className="block text-xs text-[#4B5563] mb-1">Jumlah hari *</label>
            <input type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} className={`${inputClass} tabular`} />
            {fieldErrors.days && <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.days}</p>}
          </div>
        </div>
      </section>
      </div>

      {/* STEP 2 -> JADWAL */}
      <div className={step === 2 ? 'space-y-5' : 'hidden'}>
      {/* 4. Metode, Jadwal & Lokasi */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#111827]">Metode, jadwal, dan lokasi</h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F3D6E] cursor-pointer">
            <input
              type="checkbox"
              checked={multiMonth}
              onChange={(e) => setMultiMonth(e.target.checked)}
              className="w-4 h-4 accent-[#0F3D6E]"
            />
            Ajukan untuk beberapa bulan sekaligus
          </label>
        </div>

        {/* Connected underline segmented control */}
        <div className="flex border-b border-[#DCE1E7] gap-6" role="tablist">
          {(['Classical', 'Online', 'Blended'] as Method[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={method === m}
              onClick={() => setMethod(m)}
              className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
                method === m
                  ? 'border-[#0F3D6E] text-[#0F3D6E] font-semibold'
                  : 'border-transparent text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {multiMonth ? (
          <div className="space-y-6">
            {months.map((m, idx) => {
              const selectedCount =
                method === 'Blended'
                  ? m.blended.online.length + m.blended.offline.length
                  : m.dates.length;
              return (
                <div key={`${m.monthKey}-${idx}`} className="pb-5 border-b border-dashed border-[#DCE1E7] last:border-b-0">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-[#111827] tabular">
                      Tiket {idx + 1}: {formatMonthLabel(m.monthKey)} ({selectedCount} hari dipilih)
                    </span>
                    {months.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMonth(idx)}
                        className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Hapus bulan
                      </button>
                    )}
                  </div>
                  <MultiDateCalendar
                    mode={method === 'Blended' ? 'blended' : 'single'}
                    monthKey={m.monthKey}
                    onMonthChange={(nextKey) => updateMonth(idx, { monthKey: nextKey })}
                    dates={m.dates}
                    onDatesChange={(nextDates) => updateMonth(idx, { dates: nextDates })}
                    blended={m.blended}
                    onBlendedChange={(nextBlended) => updateMonth(idx, { blended: nextBlended })}
                    error={fieldErrors[`month_${idx}`]}
                  />
                </div>
              );
            })}
            <button
              type="button"
              onClick={addMonth}
              disabled={months.length >= 12}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D6E] hover:underline disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah bulan berikutnya
            </button>
          </div>
        ) : (
          <MultiDateCalendar
            mode={method === 'Blended' ? 'blended' : 'single'}
            monthKey={singleMonthKey}
            onMonthChange={setSingleMonthKey}
            dates={singleDates}
            onDatesChange={setSingleDates}
            blended={singleBlended}
            onBlendedChange={setSingleBlended}
            error={fieldErrors.schedule}
          />
        )}

        {singleDaysMismatch && (
          <p className="text-xs text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B]/40 rounded-md px-3 py-2 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Jumlah tanggal dipilih ({singleSelectedCount}) berbeda dari jumlah hari ({days}).
          </p>
        )}

        {method !== 'Online' && (
          <div className="max-w-md">
            <label className="block text-xs text-[#4B5563] mb-1">Lokasi (kota, tempat) *</label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} />
            {fieldErrors.location && <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.location}</p>}
          </div>
        )}
      </section>
      </div>

      {/* STEP 3 -> COLLAPSIBLE OPTIONAL SETTINGS */}
      <div className={step === 3 ? 'space-y-4' : 'hidden'}>
        <p className="text-sm text-[#4B5563]">
          Semua bagian di bawah memakai standar Delta. Klik <strong>Ubah</strong> hanya jika ada permintaan khusus.
        </p>

        {/* Collapsible: Logo & Foto */}
        <section className="rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#111827]">Logo klien &amp; foto utama</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {hasClientLogo
                  ? `Logo klien: ${clientLogoFile ? clientLogoFile.name : 'belum diunggah'}`
                  : 'Tanpa logo tambahan'}
                {mainPhotoFile ? ` · Foto: ${mainPhotoFile.name}` : ' · Tanpa foto khusus'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLogoPanel((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F3D6E] hover:bg-[#EAF1F8] flex-shrink-0"
            >
              {showLogoPanel ? <>Tutup <ChevronUp className="w-3.5 h-3.5" /></> : <>Ubah <ChevronDown className="w-3.5 h-3.5" /></>}
            </button>
          </div>

          {showLogoPanel && (
            <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
              <label className="inline-flex items-center gap-2 text-sm text-[#111827] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasClientLogo}
                  onChange={(e) => setHasClientLogo(e.target.checked)}
                  className="w-4 h-4 accent-[#0F3D6E]"
                />
                Tambahkan logo klien
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {hasClientLogo && (
                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Upload logo klien (PNG/JPG, maks 5 MB) *</label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => setClientLogoFile(e.target.files?.[0] ?? null)}
                      className="w-full text-xs text-[#374151] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#B8CFE6] file:bg-[#EAF1F8] file:text-[#0F3D6E] file:font-medium"
                    />
                    {fieldErrors.client_logo && <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.client_logo}</p>}
                  </div>
                )}
                <div>
                  <label className="block text-xs text-[#4B5563] mb-1">Foto utama (opsional, PNG/JPG, maks 5 MB)</label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={(e) => setMainPhotoFile(e.target.files?.[0] ?? null)}
                    className="w-full text-xs text-[#374151] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#DCE1E7] file:bg-[#EFF2F5] file:text-[#374151] file:font-medium"
                  />
                  {fieldErrors.main_photo && <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.main_photo}</p>}
                </div>
              </div>
            </div>
          )}
        </section>

      {/* 5 & 6. Persyaratan & Fasilitas — Progressive Disclosure for Boomer/Gen X simplicity */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]">
          <div>
            <h3 className="text-sm font-semibold text-[#111827]">
              Syarat peserta &amp; fasilitas
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Standar Delta: minimal <strong>{diplomaLevel}</strong>
              {diplomaMajor ? ` ${diplomaMajor}` : ''}, e-modul, sertifikat &amp; perlengkapan standar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCustomDetails((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F3D6E] hover:bg-[#EAF1F8] transition-colors flex-shrink-0"
          >
            {showCustomDetails ? (
              <>
                Tutup <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Ubah <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        <div className={showCustomDetails ? 'space-y-4 pt-2' : 'hidden'}>
        <h4 className="text-sm font-semibold text-[#111827]">Persyaratan peserta (teks pada flyer)</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
          <div>
            <label className="block text-xs text-[#4B5563] mb-1">Ijazah minimal *</label>
            <select
              value={diplomaLevel}
              onChange={(e) => setDiplomaLevel(e.target.value as 'SMP' | 'SMA' | 'D3' | 'S1')}
              className={inputClass}
            >
              {['SMP', 'SMA', 'D3', 'S1'].map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#4B5563] mb-1">Jurusan (opsional)</label>
            <input type="text" value={diplomaMajor} onChange={(e) => setDiplomaMajor(e.target.value)} className={inputClass} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6 text-sm text-[#374151]">
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={excludeComputer} onChange={(e) => setExcludeComputer(e.target.checked)} /> Kecuali Teknik Komputer</label>
          <input type="text" value={excludeOther} onChange={(e) => setExcludeOther(e.target.value)} placeholder="Kecuali lainnya..." className="h-9 px-3 bg-white border border-[#DCE1E7] rounded-md text-xs text-[#111827]" />
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={reqKtp} onChange={(e) => setReqKtp(e.target.checked)} /> Scan KTP</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={reqPhoto} onChange={(e) => setReqPhoto(e.target.checked)} /> Pasfoto</label>
          {reqPhoto && (
            <div className="sm:col-span-2 pl-6 flex items-center gap-4 text-xs text-[#4B5563]">
              <span>Background pasfoto:</span>
              {(['Merah', 'Biru'] as const).map((bg) => (
                <label key={bg} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" name="photo_bg" className="accent-[#0F3D6E]" checked={photoBackground === bg} onChange={() => setPhotoBackground(bg)} /> {bg}
                </label>
              ))}
            </div>
          )}
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={reqWorkLetter} onChange={(e) => setReqWorkLetter(e.target.checked)} /> Surat keterangan kerja</label>
          {reqWorkLetter && (
            <label className="flex items-center gap-2 cursor-pointer text-[#0F3D6E] font-medium"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={min2Years} onChange={(e) => setMin2Years(e.target.checked)} /> Minimal 2 tahun</label>
          )}
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={reqStatement} onChange={(e) => setReqStatement(e.target.checked)} /> Surat pernyataan kesediaan (bermaterai)</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={reqCv} onChange={(e) => setReqCv(e.target.checked)} /> Curriculum vitae</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={reqHealth} onChange={(e) => setReqHealth(e.target.checked)} /> Surat keterangan sehat</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={safetyShoes} onChange={(e) => setSafetyShoes(e.target.checked)} /> Safety shoes</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={safetyHelmet} onChange={(e) => setSafetyHelmet(e.target.checked)} /> Safety helmet</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={phone} onChange={(e) => setPhone(e.target.checked)} /> Handphone untuk absensi</label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={laptop} onChange={(e) => setLaptop(e.target.checked)} /> Laptop</label>
        </div>

        {/* 6. Fasilitas & Sertifikat */}
        <div className="space-y-4 pt-5 border-t border-[#EFF2F5]">
          <h4 className="text-sm font-semibold text-[#111827]">Fasilitas dan sertifikat</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6 text-sm text-[#374151]">
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={emodul} onChange={(e) => setEmodul(e.target.checked)} /> E-Modul</label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={ebahanPresentasi} onChange={(e) => setEbahanPresentasi(e.target.checked)} /> E-Bahan Presentasi</label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={pinAhliK3} onChange={(e) => setPinAhliK3(e.target.checked)} /> Pin Ahli K3</label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={trainingKitSouvenir} onChange={(e) => setTrainingKitSouvenir(e.target.checked)} /> Training Kit &amp; Souvenir</label>
            <label className={`flex items-center gap-2 sm:col-span-2 ${method === 'Online' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
              <input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={effectiveLunch} disabled={method === 'Online'} onChange={(e) => setSavedLunchChoice(e.target.checked)} />
              {method === 'Blended' ? 'Makan siang & coffee break 2x saat sesi offline' : 'Makan siang & coffee break'}
            </label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={sertifikat} onChange={(e) => setSertifikat(e.target.checked)} /> Sertifikat</label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={skp} onChange={(e) => setSkp(e.target.checked)} /> SKP</label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={lisensi} onChange={(e) => setLisensi(e.target.checked)} /> Lisensi</label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={esertifikat} onChange={(e) => setEsertifikat(e.target.checked)} /> E-Sertifikat</label>
          </div>
        </div>
        </div>
      </section>

      {/* 7. Kontak & Catatan — Collapsible */}
      <section className="rounded-xl bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#111827]">Kontak di flyer &amp; catatan</h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {cpMode === 'Isi sendiri' ? `CP: ${cpText || 'belum diisi'}` : 'CP dikosongkan'}
              {extraInfo.trim() ? ' · Ada catatan tambahan' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowContactPanel((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-semibold text-[#0F3D6E] hover:bg-[#EAF1F8] flex-shrink-0"
          >
            {showContactPanel ? <>Tutup <ChevronUp className="w-3.5 h-3.5" /></> : <>Ubah <ChevronDown className="w-3.5 h-3.5" /></>}
          </button>
        </div>
        {showContactPanel && (
        <div className="space-y-4 pt-2 border-t border-[#E2E8F0]">
        <div className="flex gap-6 text-sm text-[#374151]">
          {(['Dikosongkan', 'Isi sendiri'] as const).map((m) => (
            <label key={m} className="inline-flex items-center gap-2 cursor-pointer">
              <input type="radio" name="cp_mode" className="accent-[#0F3D6E]" checked={cpMode === m} onChange={() => setCpMode(m)} /> {m}
            </label>
          ))}
        </div>
        {cpMode === 'Isi sendiri' && (
          <div className="max-w-md">
            <input
              type="text"
              value={cpText}
              onChange={(e) => setCpText(e.target.value)}
              placeholder="Nama dan nomor WhatsApp (contoh: Budi - 08123456789)"
              className={inputClass}
            />
            {fieldErrors.cp_text && <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.cp_text}</p>}
          </div>
        )}
        <div>
          <label className="block text-xs text-[#4B5563] mb-1">Info tambahan</label>
          <textarea
            value={extraInfo}
            onChange={(e) => setExtraInfo(e.target.value)}
            rows={3}
            placeholder="Catatan warna, referensi, atau permintaan khusus..."
            className="w-full p-3 bg-white border border-[#DCE1E7] rounded-md text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F3D6E] focus:ring-2 focus:ring-[#0F3D6E]/10 resize-none"
          />
        </div>
        </div>
        )}
      </section>
      </div>

      {/* Stepper Navigation Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-[#DCE1E7]">
        <button
          type="button"
          onClick={() => {
            if (step === 1) onCancel();
            else setStep((prev) => (prev - 1) as 1 | 2 | 3);
          }}
          className="h-11 px-6 rounded-lg border border-[#DCE1E7] bg-white text-sm font-medium text-[#374151] hover:bg-[#F6F7F9] transition-colors"
        >
          ← Kembali
        </button>
        <button
          type="button"
          onClick={() => {
            if (step === 1) {
              if (validateStep1()) setStep(2);
            } else if (step === 2) {
              if (validateStep2()) setStep(3);
            } else if (validateStep3() && validateVisible()) {
              setReviewing(true);
            }
          }}
          className="flex-1 h-11 px-6 rounded-lg bg-[#0F3D6E] hover:bg-[#0B2E54] text-sm font-semibold text-white transition-colors"
        >
          {step === 1
            ? 'Lanjut: Pilih tanggal →'
            : step === 2
              ? 'Lanjut: Opsi & catatan →'
              : 'Tinjau permintaan →'}
        </button>
      </div>
    </div>
  );
}
