'use client';

import { useState, useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Plus, X } from 'lucide-react';

export interface FlyerCourseOption {
  id: number;
  name: string;
  certificationBody: string;
  categoryGroup: string | null;
  jp: number;
  days: number;
  defaultMethod: string;
}

interface TrainingFlyerBriefFormProps {
  requesterName: string;
  requesterEmail: string;
  courses: FlyerCourseOption[];
  onSubmitTicket: (formData: FormData) => Promise<{
    ticketNumber: string;
    queueNumber: number | null;
    warnings?: string[];
  }>;
  onCancel: () => void;
}

type Method = 'Classical' | 'Online' | 'Blended';

function DateListInput({
  label,
  dates,
  onChange,
  error,
}: {
  label: string;
  dates: string[];
  onChange: (next: string[]) => void;
  error?: string;
}) {
  const [picker, setPicker] = useState('');

  const addDate = () => {
    if (!picker || dates.includes(picker)) return;
    onChange([...dates, picker].sort());
    setPicker('');
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-slate-300">{label} *</label>
      <div className="flex gap-2">
        <input
          type="date"
          value={picker}
          onChange={(e) => setPicker(e.target.value)}
          className="flex-1 h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
        />
        <button
          type="button"
          onClick={addDate}
          className="h-10 px-3 bg-white/10 hover:bg-white/15 border border-white/10 rounded-lg text-xs font-medium text-white flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Tambah
        </button>
      </div>
      {dates.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {dates.map((d) => (
            <span
              key={d}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-xs font-medium text-sky-800"
            >
              {d}
              <button
                type="button"
                onClick={() => onChange(dates.filter((item) => item !== d))}
                className="hover:text-white"
                aria-label={`Hapus ${d}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

export function TrainingFlyerBriefForm({
  requesterName,
  requesterEmail,
  courses,
  onSubmitTicket,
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

  // 4. Method, schedule, location
  const [method, setMethod] = useState<Method>('Classical');
  const [dates, setDates] = useState<string[]>([]);
  const [datesOnline, setDatesOnline] = useState<string[]>([]);
  const [datesOffline, setDatesOffline] = useState<string[]>([]);
  const [location, setLocation] = useState('Bekasi, TC Delta');

  // 5. Participant requirements (text printed on flyer — NO uploads)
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

  // Flow state
  const [reviewing, setReviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  const groupedCourses = useMemo(() => {
    const kemnaker = courses.filter((c) => c.certificationBody === 'KEMNAKER');
    const bnsp = courses.filter((c) => c.certificationBody === 'BNSP');
    return { kemnaker, bnsp };
  }, [courses]);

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

  const selectedDayCount = useMemo(() => {
    if (method === 'Blended') return new Set([...datesOnline, ...datesOffline]).size;
    return new Set(dates).size;
  }, [method, dates, datesOnline, datesOffline]);

  const daysMismatch =
    days !== '' && Number(days) > 0 && selectedDayCount > 0 && selectedDayCount !== Number(days);

  const effectiveLunch = method === 'Online' ? false : savedLunchChoice;

  const validateVisible = (): boolean => {
    const errs: Record<string, string> = {};
    if (!trainingType) errs.training_type = 'Pilih jenis pelatihan.';
    if (trainingType === 'Lainnya' && !trainingCustom.trim()) {
      errs.training_custom = 'Nama pelatihan wajib diisi.';
    }
    if (!jp || Number(jp) <= 0) errs.jp = 'JP wajib diisi.';
    if (!days || Number(days) <= 0) errs.days = 'Jumlah hari wajib diisi.';
    if (hasClientLogo && !clientLogoFile) errs.client_logo = 'Upload logo klien wajib.';
    if (clientLogoFile && clientLogoFile.size > 5 * 1024 * 1024) {
      errs.client_logo = 'Ukuran maksimal 5 MB.';
    }
    if (mainPhotoFile && mainPhotoFile.size > 5 * 1024 * 1024) {
      errs.main_photo = 'Ukuran maksimal 5 MB.';
    }
    if (method === 'Blended') {
      if (datesOnline.length === 0) errs.dates_online = 'Pilih minimal 1 tanggal online.';
      if (datesOffline.length === 0) errs.dates_offline = 'Pilih minimal 1 tanggal offline.';
      const overlap = datesOnline.filter((d) => datesOffline.includes(d));
      if (overlap.length > 0) {
        errs.dates_offline = `Tanggal tidak boleh sama: ${overlap.join(', ')}`;
      }
    } else if (dates.length === 0) {
      errs.dates = 'Pilih minimal 1 tanggal pelatihan.';
    }
    if (method !== 'Online' && !location.trim()) errs.location = 'Lokasi wajib diisi.';
    if (cpMode === 'Isi sendiri' && !cpText.trim()) errs.cp_text = 'Nama dan nomor WhatsApp wajib diisi.';

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const buildAnswers = () => {
    const answers: Record<string, unknown> = {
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
      esertifikat: esertifikat,
      cp_mode: cpMode,
      extra_info: extraInfo,
    };

    if (trainingType === 'Lainnya') answers.training_custom = trainingCustom;
    if (method === 'Blended') {
      answers.dates_online = datesOnline;
      answers.dates_offline = datesOffline;
      answers.location = location;
    } else if (method === 'Online') {
      answers.dates = dates;
    } else {
      answers.dates = dates;
      answers.location = location;
    }
    if (reqPhoto) answers.photo_background = photoBackground;
    if (reqWorkLetter) answers.min_2_years = min2Years;
    if (cpMode === 'Isi sendiri') answers.cp_text = cpText;

    return answers;
  };

  const handleConfirmSubmit = async () => {
    if (submitting) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('service_type', 'dkv');
      fd.append('brief_template_slug', 'training_special');
      fd.append('answers', JSON.stringify(buildAnswers()));
      if (hasClientLogo && clientLogoFile) fd.append('client_logo', clientLogoFile);
      if (mainPhotoFile) fd.append('main_photo', mainPhotoFile);
      await onSubmitTicket(fd);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Gagal mengirim permintaan. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const trainingDisplay = trainingType === 'Lainnya' ? trainingCustom : trainingType;

  if (reviewing) {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-xl bg-sky-50 border border-sky-200">
          <h3 className="text-sm font-semibold text-sky-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-sky-600" /> Ringkasan Brief Flyer Pelatihan K3
          </h3>
          <p className="text-xs text-slate-600 mt-1">Periksa kembali data sebelum dikirim ke tim DKV.</p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs text-slate-700">
          <p><span className="text-slate-500">Pemohon:</span> {requesterName} ({requesterEmail})</p>
          <p><span className="text-slate-500">Dibutuhkan tanggal:</span> {dueDate || '-'}</p>
          <p><span className="text-slate-500">Pelatihan:</span> {trainingDisplay} — {jp} JP / {days} hari</p>
          <p><span className="text-slate-500">Metode:</span> {method}</p>
          {method === 'Blended' ? (
            <p><span className="text-slate-500">Jadwal:</span> Online ({datesOnline.join(', ')}) | Offline ({datesOffline.join(', ')})</p>
          ) : (
            <p><span className="text-slate-500">Jadwal:</span> {dates.join(', ')}</p>
          )}
          {method !== 'Online' && <p><span className="text-slate-500">Lokasi:</span> {location}</p>}
          <p><span className="text-slate-500">Logo klien:</span> {hasClientLogo ? (clientLogoFile?.name ?? 'Wajib') : 'Tidak'}</p>
          <p><span className="text-slate-500">Foto utama:</span> {mainPhotoFile?.name ?? 'Opsional (tidak ada)'}</p>
          <p><span className="text-slate-500">Makan siang:</span> {method === 'Online' ? 'Tidak (Online)' : effectiveLunch ? (method === 'Blended' ? 'Makan siang & coffee break 2x saat sesi offline' : 'Ya') : 'Tidak'}</p>
          <p><span className="text-slate-500">CP di flyer:</span> {cpMode === 'Isi sendiri' ? cpText : 'Dikosongkan'}</p>
        </div>

        {daysMismatch && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>Jumlah tanggal dipilih ({selectedDayCount}) berbeda dari jumlah hari ({days}). Anda tetap dapat mengirim permintaan ini.</span>
          </div>
        )}

        {submitError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {submitError}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => setReviewing(false)}
            disabled={submitting}
            className="flex-1 h-10 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm font-medium text-slate-300"
          >
            Kembali Edit
          </button>
          <button
            type="button"
            onClick={handleConfirmSubmit}
            disabled={submitting}
            className="flex-1 h-10 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 rounded-lg text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</> : 'Kirim permintaan'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900 leading-relaxed">
        Form ini hanya mengirim <strong>brief</strong> ke tim DKV (tidak membuat preview/export flyer). Item <em>Persyaratan peserta</em> hanya teks untuk dicetak — <strong>jangan upload KTP, ijazah, atau CV</strong>.
      </div>

      {/* 1. Pemohon */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-white border-b border-white/[0.06] pb-1.5">1. Pemohon</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
            <span className="text-slate-500 block">Nama pemohon</span>
            <span className="text-slate-200 font-medium">{requesterName}</span>
          </div>
          <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
            <span className="text-slate-500 block">Email</span>
            <span className="text-slate-200 font-medium">{requesterEmail}</span>
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Flyer dibutuhkan tanggal</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full sm:w-60 h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
          />
        </div>
      </section>

      {/* 2. Logo & Foto */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-white border-b border-white/[0.06] pb-1.5">2. Logo dan Foto</h3>
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={hasClientLogo}
            onChange={(e) => setHasClientLogo(e.target.checked)}
            className="rounded border-white/20"
          />
          Tambahkan logo klien
        </label>
        {hasClientLogo && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Upload logo klien (PNG/JPG, maks 5 MB) *</label>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => setClientLogoFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-sky-200 file:bg-sky-50 file:text-sky-700 file:font-medium hover:file:bg-sky-100"
            />
            {fieldErrors.client_logo && <p className="text-xs text-red-400 mt-1">{fieldErrors.client_logo}</p>}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Foto utama (opsional, PNG/JPG, maks 5 MB)</label>
          <input
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => setMainPhotoFile(e.target.files?.[0] ?? null)}
            className="w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-slate-300 file:bg-slate-100 file:text-slate-700 file:font-medium hover:file:bg-slate-200"
          />
          {fieldErrors.main_photo && <p className="text-xs text-red-400 mt-1">{fieldErrors.main_photo}</p>}
        </div>
      </section>

      {/* 3. Pelatihan */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-white border-b border-white/[0.06] pb-1.5">3. Pelatihan</h3>
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Jenis pelatihan *</label>
          <select
            value={trainingType}
            onChange={(e) => handleTrainingChange(e.target.value)}
            className="w-full h-10 px-3 bg-[#1a2029] border border-white/10 rounded-lg text-sm text-white"
          >
            <option value="">-- Pilih pelatihan ({courses.length} tersedia) --</option>
            <optgroup label="KEMNAKER">
              {groupedCourses.kemnaker.map((c) => (
                <option key={c.id} value={c.name}>{c.name} ({c.jp} JP / {c.days} hari)</option>
              ))}
            </optgroup>
            <optgroup label="BNSP">
              {groupedCourses.bnsp.map((c) => (
                <option key={c.id} value={c.name}>{c.name} ({c.jp} JP / {c.days} hari)</option>
              ))}
            </optgroup>
            <option value="Lainnya">Lainnya (isi manual)</option>
          </select>
          {fieldErrors.training_type && <p className="text-xs text-red-400 mt-1">{fieldErrors.training_type}</p>}
        </div>

        {trainingType === 'Lainnya' && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Nama pelatihan *</label>
            <input
              type="text"
              value={trainingCustom}
              onChange={(e) => setTrainingCustom(e.target.value)}
              placeholder="Contoh: Training K3 Khusus Klien"
              className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
            />
            {fieldErrors.training_custom && <p className="text-xs text-red-400 mt-1">{fieldErrors.training_custom}</p>}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">JP *</label>
            <input
              type="number"
              min={1}
              value={jp}
              onChange={(e) => setJp(e.target.value)}
              className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
            />
            {fieldErrors.jp && <p className="text-xs text-red-400 mt-1">{fieldErrors.jp}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Jumlah hari *</label>
            <input
              type="number"
              min={1}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
            />
            {fieldErrors.days && <p className="text-xs text-red-400 mt-1">{fieldErrors.days}</p>}
          </div>
        </div>
      </section>

      {/* 4. Metode, Jadwal & Lokasi */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-white border-b border-white/[0.06] pb-1.5">4. Metode, Jadwal & Lokasi</h3>
        <div className="grid grid-cols-3 gap-2">
          {(['Classical', 'Online', 'Blended'] as Method[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`h-10 rounded-lg text-xs font-semibold border transition-colors ${
                method === m
                  ? 'bg-sky-600 border-sky-600 text-white shadow-sm'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {method === 'Blended' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DateListInput label="Tanggal online" dates={datesOnline} onChange={setDatesOnline} error={fieldErrors.dates_online} />
            <DateListInput label="Tanggal offline" dates={datesOffline} onChange={setDatesOffline} error={fieldErrors.dates_offline} />
          </div>
        ) : (
          <DateListInput label="Tanggal pelatihan" dates={dates} onChange={setDates} error={fieldErrors.dates} />
        )}

        <p className="text-xs text-slate-400">Total tanggal dipilih: <strong className="text-white">{selectedDayCount}</strong> hari</p>
        {daysMismatch && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" /> Jumlah tanggal dipilih ({selectedDayCount}) berbeda dari jumlah hari ({days}).
          </p>
        )}

        {method !== 'Online' && (
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Lokasi (kota, tempat) *</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
            />
            {fieldErrors.location && <p className="text-xs text-red-400 mt-1">{fieldErrors.location}</p>}
          </div>
        )}
      </section>

      {/* 5. Persyaratan Peserta (dicetak di flyer) */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-white border-b border-white/[0.06] pb-1.5">
          5. Persyaratan Peserta (teks pada flyer)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Ijazah minimal *</label>
            <select
              value={diplomaLevel}
              onChange={(e) => setDiplomaLevel(e.target.value as 'SMP' | 'SMA' | 'D3' | 'S1')}
              className="w-full h-10 px-3 bg-[#1a2029] border border-white/10 rounded-lg text-sm text-white"
            >
              {['SMP', 'SMA', 'D3', 'S1'].map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Jurusan (opsional)</label>
            <input
              type="text"
              value={diplomaMajor}
              onChange={(e) => setDiplomaMajor(e.target.value)}
              className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
          <label className="flex items-center gap-2"><input type="checkbox" checked={excludeComputer} onChange={(e) => setExcludeComputer(e.target.checked)} /> Kecuali Teknik Komputer</label>
          <input
            type="text"
            value={excludeOther}
            onChange={(e) => setExcludeOther(e.target.value)}
            placeholder="Kecuali lainnya..."
            className="h-8 px-2.5 bg-white/5 border border-white/10 rounded-md text-xs text-white"
          />
          <label className="flex items-center gap-2"><input type="checkbox" checked={reqKtp} onChange={(e) => setReqKtp(e.target.checked)} /> Scan KTP</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={reqPhoto} onChange={(e) => setReqPhoto(e.target.checked)} /> Pasfoto</label>
          {reqPhoto && (
            <div className="sm:col-span-2 pl-5 flex items-center gap-3">
              <span className="text-slate-400">Background pasfoto:</span>
              {(['Merah', 'Biru'] as const).map((bg) => (
                <label key={bg} className="flex items-center gap-1">
                  <input type="radio" name="photo_bg" checked={photoBackground === bg} onChange={() => setPhotoBackground(bg)} /> {bg}
                </label>
              ))}
            </div>
          )}
          <label className="flex items-center gap-2"><input type="checkbox" checked={reqWorkLetter} onChange={(e) => setReqWorkLetter(e.target.checked)} /> Surat keterangan kerja</label>
          {reqWorkLetter && (
            <label className="flex items-center gap-2 text-sky-700 font-medium"><input type="checkbox" checked={min2Years} onChange={(e) => setMin2Years(e.target.checked)} /> Minimal 2 tahun</label>
          )}
          <label className="flex items-center gap-2"><input type="checkbox" checked={reqStatement} onChange={(e) => setReqStatement(e.target.checked)} /> Surat pernyataan kesediaan (bermaterai)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={reqCv} onChange={(e) => setReqCv(e.target.checked)} /> Curriculum vitae</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={reqHealth} onChange={(e) => setReqHealth(e.target.checked)} /> Surat keterangan sehat</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={safetyShoes} onChange={(e) => setSafetyShoes(e.target.checked)} /> Safety shoes</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={safetyHelmet} onChange={(e) => setSafetyHelmet(e.target.checked)} /> Safety helmet</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={phone} onChange={(e) => setPhone(e.target.checked)} /> Handphone untuk absensi</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={laptop} onChange={(e) => setLaptop(e.target.checked)} /> Laptop</label>
        </div>
      </section>

      {/* 6. Fasilitas & Sertifikat */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-white border-b border-white/[0.06] pb-1.5">6. Fasilitas & Sertifikat</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
          <label className="flex items-center gap-2"><input type="checkbox" checked={emodul} onChange={(e) => setEmodul(e.target.checked)} /> E-Modul</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={ebahanPresentasi} onChange={(e) => setEbahanPresentasi(e.target.checked)} /> E-Bahan Presentasi</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={pinAhliK3} onChange={(e) => setPinAhliK3(e.target.checked)} /> Pin Ahli K3</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={trainingKitSouvenir} onChange={(e) => setTrainingKitSouvenir(e.target.checked)} /> Training Kit & Souvenir</label>
          <label className={`flex items-center gap-2 sm:col-span-2 ${method === 'Online' ? 'opacity-50' : ''}`}>
            <input
              type="checkbox"
              checked={effectiveLunch}
              disabled={method === 'Online'}
              onChange={(e) => setSavedLunchChoice(e.target.checked)}
            />
            {method === 'Blended'
              ? 'Makan siang & coffee break 2x saat sesi offline'
              : 'Makan siang & coffee break'}
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={sertifikat} onChange={(e) => setSertifikat(e.target.checked)} /> Sertifikat</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={skp} onChange={(e) => setSkp(e.target.checked)} /> SKP</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={lisensi} onChange={(e) => setLisensi(e.target.checked)} /> Lisensi</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={esertifikat} onChange={(e) => setEsertifikat(e.target.checked)} /> E-Sertifikat</label>
        </div>
      </section>

      {/* 7. Kontak & Catatan */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-white border-b border-white/[0.06] pb-1.5">7. Kontak & Catatan</h3>
        <div className="flex gap-4 text-xs text-slate-300">
          {(['Dikosongkan', 'Isi sendiri'] as const).map((m) => (
            <label key={m} className="flex items-center gap-1.5">
              <input type="radio" name="cp_mode" checked={cpMode === m} onChange={() => setCpMode(m)} /> {m}
            </label>
          ))}
        </div>
        {cpMode === 'Isi sendiri' && (
          <div>
            <input
              type="text"
              value={cpText}
              onChange={(e) => setCpText(e.target.value)}
              placeholder="Nama dan nomor WhatsApp (misal: Budi - 08123456789)"
              className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
            />
            {fieldErrors.cp_text && <p className="text-xs text-red-400 mt-1">{fieldErrors.cp_text}</p>}
          </div>
        )}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Info tambahan</label>
          <textarea
            value={extraInfo}
            onChange={(e) => setExtraInfo(e.target.value)}
            rows={3}
            placeholder="Catatan warna, referensi, atau permintaan khusus..."
            className="w-full p-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white resize-none"
          />
        </div>
      </section>

      <div className="flex flex-col sm:flex-row gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-11 px-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-sm text-slate-300"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => { if (validateVisible()) setReviewing(true); }}
          className="flex-1 h-11 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 rounded-lg text-sm font-semibold text-white"
        >
          Tinjau Permintaan
        </button>
      </div>
    </div>
  );
}

