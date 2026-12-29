'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { PortalShell } from '@/components/layout/portal-shell';
import { useAuthStore } from '@/lib/store';
import {
  TrainingFlyerBriefForm,
  type FlyerCourseOption,
  type FlyerSubmitSuccess,
} from '@/components/tickets/TrainingFlyerBriefForm';
import type { ServiceType, TicketPriority } from '@/lib/types';

interface ApiCategory {
  id: number;
  name: string;
  serviceType: ServiceType;
  estimatedTurnaroundHours: number;
}

interface SessionInfo {
  id: number;
  name: string;
  email: string;
  departmentName: string | null;
  departmentDefaultPriority: TicketPriority;
}

const PRIORITY_TEXT: Record<TicketPriority, string> = {
  critical: 'Prioritas utama',
  high: 'Tinggi',
  medium: 'Sedang',
  low: 'Rendah',
};

const TEAMS: Array<{ key: ServiceType; label: string }> = [
  { key: 'it', label: 'IT Support' },
  { key: 'uiux', label: 'UI / UX' },
  { key: 'dkv', label: 'DKV (Design)' },
];

export default function PortalNewTicketPage() {
  const router = useRouter();
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  const [session, setSession] = useState<SessionInfo | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<ServiceType>('dkv');
  const [dkvBrief, setDkvBrief] = useState<'training_special' | 'zoom_background' | 'banner'>('training_special');
  const [bannerVariant, setBannerVariant] = useState<'standard' | 'custom'>('standard');
  const [bannerDimensions, setBannerDimensions] = useState('');
  const [bannerChecklist, setBannerChecklist] = useState<string[]>(['logo_delta', 'judul_event']);
  const [bannerExtraLogo, setBannerExtraLogo] = useState(false);
  const [zoomFormat, setZoomFormat] = useState('standard_16_9');
  const [zoomElements, setZoomElements] = useState<string[]>(['logo_delta', 'judul_acara']);

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [courses, setCourses] = useState<FlyerCourseOption[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState<FlyerSubmitSuccess | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const svc = new URLSearchParams(window.location.search).get('service');
    if (svc === 'it' || svc === 'uiux' || svc === 'dkv') {
      setSelectedTeam(svc);
    }
  }, []);

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.user) setSession(d.user); })
      .catch(() => {});

    fetch('/api/categories', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setCategories(Array.isArray(d) ? d : []))
      .catch(() => {});

    fetch('/api/training-courses', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setCourses(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [_hasHydrated, isAuthenticated, router]);

  if (!_hasHydrated || !isAuthenticated) return null;

  const effectivePriority: TicketPriority = session?.departmentDefaultPriority ?? 'medium';
  const filteredCategories = categories.filter((c) => c.serviceType === selectedTeam);

  const handleFlyerSingle = async (formData: FormData): Promise<FlyerSubmitSuccess> => {
    const res = await fetch('/api/tickets', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const firstErr = body.errors
        ? (Object.values(body.errors).flat()[0] as string | undefined)
        : undefined;
      throw new Error(firstErr ?? body.message ?? `HTTP ${res.status}`);
    }
    const result: FlyerSubmitSuccess = {
      ticketNumbers: [body.ticketNumber ?? body.ticket_number],
      warnings: body.warnings,
    };
    setCreatedResult(result);
    return result;
  };

  const handleFlyerBatch = async (formData: FormData): Promise<FlyerSubmitSuccess> => {
    const res = await fetch('/api/tickets/batch', {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const firstErr = body.errors
        ? (Object.values(body.errors).flat()[0] as string | undefined)
        : undefined;
      throw new Error(firstErr ?? body.message ?? `HTTP ${res.status}`);
    }
    const nums = Array.isArray(body.tickets)
      ? body.tickets.map((t: { ticket_number?: string; ticketNumber?: string }) => t.ticket_number ?? t.ticketNumber ?? '')
      : [];
    const result: FlyerSubmitSuccess = {
      ticketNumbers: nums.filter(Boolean),
      batchId: body.batch_id,
      warnings: body.warnings,
    };
    setCreatedResult(result);
    return result;
  };

  const handleSimpleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        service_type: selectedTeam,
        title,
        description,
        category_id: categoryId ? Number(categoryId) : null,
      };
      if (selectedTeam === 'dkv' && dkvBrief === 'banner') {
        payload.brief_template_slug = 'banner';
        payload.variant = bannerVariant;
        payload.answers =
          bannerVariant === 'standard'
            ? { checklist: bannerChecklist }
            : { dimensions: bannerDimensions, extra_logo: bannerExtraLogo };
      } else if (selectedTeam === 'dkv' && dkvBrief === 'zoom_background') {
        payload.brief_template_slug = 'zoom_background';
        payload.answers = { format: zoomFormat, elements: zoomElements };
      }

      const res = await fetch('/api/tickets', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const firstErr = body.errors
          ? (Object.values(body.errors).flat()[0] as string | undefined)
          : undefined;
        throw new Error(firstErr ?? body.message ?? `HTTP ${res.status}`);
      }
      setCreatedResult({ ticketNumbers: [body.ticketNumber ?? body.ticket_number] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim tiket.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full h-10 px-3 bg-white border border-[#DCE1E7] rounded-md text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F3D6E] focus:ring-2 focus:ring-[#0F3D6E]/10';

  return (
    <PortalShell>
      <div className="max-w-3xl mx-auto">
        {createdResult ? (
          <div className="bg-white border border-[#DCE1E7] rounded-lg p-8 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-[#047857] mx-auto" />
            <h1 className="text-xl font-bold text-[#111827]">
              {createdResult.ticketNumbers.length > 1
                ? `${createdResult.ticketNumbers.length} permintaan berhasil dikirim`
                : 'Permintaan berhasil dikirim'}
            </h1>
            <div className="flex flex-wrap justify-center gap-2">
              {createdResult.ticketNumbers.map((num) => (
                <span key={num} className="px-3 py-1 rounded-md bg-[#EAF1F8] border border-[#B8CFE6] text-xs font-semibold text-[#0F3D6E] tabular">
                  {num}
                </span>
              ))}
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <Link href="/portal" className="h-10 px-5 inline-flex items-center rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] text-sm font-semibold text-white">
                Lihat tiket saya
              </Link>
              <Link href="/portal/queue" className="h-10 px-5 inline-flex items-center rounded-md border border-[#DCE1E7] bg-white text-sm font-medium text-[#374151] hover:bg-[#F6F7F9]">
                Cek antrean
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Heading */}
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-4 border-b border-[#DCE1E7]">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Ajukan permintaan layanan</h1>
                <p className="text-sm text-[#4B5563] mt-1">
                  Prioritas otomatis dari departemen Anda: <strong className="text-[#111827]">{session?.departmentName ?? '-'} ({PRIORITY_TEXT[effectivePriority]})</strong>.
                </p>
              </div>
            </div>

            {/* Segmented Team Tabs (no button walls!) */}
            <div className="flex border-b border-[#DCE1E7] gap-6 overflow-x-auto" role="tablist" aria-label="Pilih tim tujuan">
              {TEAMS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selectedTeam === key}
                  onClick={() => {
                    setSelectedTeam(key);
                    setCategoryId('');
                    setError('');
                  }}
                  className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                    selectedTeam === key
                      ? 'border-[#0F3D6E] text-[#0F3D6E] font-semibold'
                      : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* DKV Brief Type selector */}
            {selectedTeam === 'dkv' && (
              <div className="flex flex-wrap gap-6 text-sm" role="radiogroup" aria-label="Jenis brief DKV">
                {[
                  { key: 'training_special' as const, label: 'Flyer pelatihan K3' },
                  { key: 'zoom_background' as const, label: 'Custom Zoom background' },
                  { key: 'banner' as const, label: 'Banner (standar / custom)' },
                ].map((tpl) => (
                  <label key={tpl.key} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="dkv_brief_type"
                      className="accent-[#0F3D6E]"
                      checked={dkvBrief === tpl.key}
                      onChange={() => setDkvBrief(tpl.key)}
                    />
                    <span className={dkvBrief === tpl.key ? 'text-[#111827] font-semibold' : 'text-[#4B5563]'}>
                      {tpl.label}
                    </span>
                  </label>
                ))}
              </div>
            )}

            {/* Open Form Surface */}
            <div className="bg-white border border-[#DCE1E7] rounded-lg p-6 sm:p-8">
              {selectedTeam === 'dkv' && dkvBrief === 'training_special' ? (
                <TrainingFlyerBriefForm
                  requesterName={session?.name ?? user?.name ?? ''}
                  requesterEmail={session?.email ?? user?.email ?? ''}
                  courses={courses}
                  onSubmitSingle={handleFlyerSingle}
                  onSubmitBatch={handleFlyerBatch}
                  onCancel={() => router.push('/portal')}
                />
              ) : (
                <form onSubmit={handleSimpleSubmit} className="space-y-5">
                  {error && (
                    <div className="px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FCA5A5] rounded-md text-sm text-[#B91C1C]">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Judul *</label>
                    <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ringkasan singkat kebutuhan Anda" className={inputClass} />
                  </div>

                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Kategori</label>
                    <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
                      <option value="">Pilih kategori</option>
                      {filteredCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} (est. {c.estimatedTurnaroundHours} jam)
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedTeam === 'dkv' && dkvBrief === 'zoom_background' && (
                    <div className="space-y-3 pt-2 border-t border-[#EFF2F5]">
                      <div>
                        <label className="block text-xs text-[#4B5563] mb-1">Format</label>
                        <select value={zoomFormat} onChange={(e) => setZoomFormat(e.target.value)} className={inputClass}>
                          <option value="standard_16_9">Standard 16:9</option>
                          <option value="mirror_friendly">Mirror friendly</option>
                          <option value="event_special">Event special</option>
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-[#374151]">
                        {['logo_delta', 'logo_klien', 'judul_acara', 'tanggal'].map((el) => (
                          <label key={el} className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              className="w-4 h-4 accent-[#0F3D6E]"
                              checked={zoomElements.includes(el)}
                              onChange={(e) =>
                                setZoomElements((prev) =>
                                  e.target.checked ? [...prev, el] : prev.filter((x) => x !== el)
                                )
                              }
                            />
                            {el}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedTeam === 'dkv' && dkvBrief === 'banner' && (
                    <div className="space-y-3 pt-2 border-t border-[#EFF2F5]">
                      <div className="flex gap-6 text-sm text-[#374151]">
                        {(['standard', 'custom'] as const).map((v) => (
                          <label key={v} className="inline-flex items-center gap-2 cursor-pointer">
                            <input type="radio" name="banner_variant" className="accent-[#0F3D6E]" checked={bannerVariant === v} onChange={() => setBannerVariant(v)} />
                            {v === 'standard' ? 'Checklist standar' : 'Checklist custom'}
                          </label>
                        ))}
                      </div>
                      {bannerVariant === 'standard' ? (
                        <div className="flex flex-wrap gap-4 text-sm text-[#374151]">
                          {['logo_delta', 'judul_event', 'tanggal_event', 'lokasi'].map((el) => (
                            <label key={el} className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                className="w-4 h-4 accent-[#0F3D6E]"
                                checked={bannerChecklist.includes(el)}
                                onChange={(e) =>
                                  setBannerChecklist((prev) =>
                                    e.target.checked ? [...prev, el] : prev.filter((x) => x !== el)
                                  )
                                }
                              />
                              {el}
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <input type="text" required value={bannerDimensions} onChange={(e) => setBannerDimensions(e.target.value)} placeholder="Ukuran custom (contoh: 3m x 1m)" className={inputClass} />
                          <label className="inline-flex items-center gap-2 text-sm text-[#374151] cursor-pointer">
                            <input type="checkbox" className="w-4 h-4 accent-[#0F3D6E]" checked={bannerExtraLogo} onChange={(e) => setBannerExtraLogo(e.target.checked)} />
                            Tambahkan logo tambahan
                          </label>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs text-[#4B5563] mb-1">Deskripsi *</label>
                    <textarea
                      required
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Jelaskan kebutuhan Anda secara ringkas..."
                      className="w-full p-3 bg-white border border-[#DCE1E7] rounded-md text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F3D6E] focus:ring-2 focus:ring-[#0F3D6E]/10 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="h-10 px-6 rounded-md bg-[#0F3D6E] hover:bg-[#0B2E54] disabled:opacity-60 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</> : 'Kirim permintaan'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </PortalShell>
  );
}
