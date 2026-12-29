'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Zap, ArrowLeft, Loader2, Monitor, Layout, Palette, CheckCircle2, Shield } from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { PRIORITY_CONFIG } from '@/lib/utils';
import {
  TrainingFlyerBriefForm,
  type FlyerCourseOption,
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

const SERVICE_TEAMS: Array<{
  key: ServiceType;
  label: string;
  subtitle: string;
  icon: typeof Monitor;
}> = [
  { key: 'it', label: 'IT Support', subtitle: 'Hardware, jaringan, akun & aplikasi', icon: Monitor },
  { key: 'uiux', label: 'UI / UX', subtitle: 'Wireframe, prototype & audit UX', icon: Layout },
  { key: 'dkv', label: 'DKV (Design)', subtitle: 'Flyer K3, Zoom BG & banner', icon: Palette },
];

export default function PortalNewTicketPage() {
  const router = useRouter();
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  const [session, setSession] = useState<SessionInfo | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<ServiceType | null>(null);
  const [dkvBrief, setDkvBrief] = useState<'training_special' | 'zoom_background' | 'banner' | null>(null);
  const [bannerVariant, setBannerVariant] = useState<'standard' | 'custom'>('standard');
  const [bannerDimensions, setBannerDimensions] = useState('');
  const [bannerChecklist, setBannerChecklist] = useState<string[]>(['logo_delta', 'judul_event']);
  const [bannerExtraLogo, setBannerExtraLogo] = useState(false);
  const [zoomFormat, setZoomFormat] = useState('standard_16_9');
  const [zoomElements, setZoomElements] = useState<string[]>(['logo_delta', 'judul_acara']);

  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [courses, setCourses] = useState<FlyerCourseOption[]>([]);

  // Simple form for IT / UI/UX / Zoom / Banner title
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [createdResult, setCreatedResult] = useState<{
    ticketNumber: string;
    queueNumber: number | null;
    warnings?: string[];
  } | null>(null);

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setSession(d.user);
      })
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

  const effectivePriority: TicketPriority = session?.departmentDefaultPriority ?? 'medium';
  const filteredCategories = categories.filter((c) => !selectedTeam || c.serviceType === selectedTeam);

  const submitFlyer = async (formData: FormData) => {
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
    const result = {
      ticketNumber: body.ticketNumber ?? body.ticket_number,
      queueNumber: body.queueNumber ?? body.queue_number ?? null,
      warnings: body.warnings,
    };
    setCreatedResult(result);
    return result;
  };

  const handleSimpleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;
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
      setCreatedResult({
        ticketNumber: body.ticketNumber ?? body.ticket_number,
        queueNumber: body.queueNumber ?? body.queue_number ?? null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim tiket.');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-[#0d1117] text-white">
      <header className="border-b border-white/[0.07] px-4 sm:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sm">Delta Ticketing</span>
        </div>
        <Link href="/portal" className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Link>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        {createdResult ? (
          <div className="bg-[#13181f] border border-emerald-500/30 rounded-2xl p-6 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h1 className="text-xl font-bold">Permintaan Berhasil Dikirim</h1>
            <div className="inline-block px-4 py-2 rounded-lg bg-white/5 border border-white/10 font-mono text-sm text-sky-300">
              {createdResult.ticketNumber}
            </div>
            {createdResult.queueNumber !== null && (
              <p className="text-sm text-slate-300">
                Posisi antrean Anda: <strong className="text-white">#{createdResult.queueNumber}</strong>
              </p>
            )}
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/portal"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 text-sm font-semibold text-white"
              >
                Lihat Tiket Saya
              </Link>
              <button
                type="button"
                onClick={() => {
                  setCreatedResult(null);
                  setSelectedTeam(null);
                  setDkvBrief(null);
                  setTitle('');
                  setDescription('');
                }}
                className="px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-slate-300"
              >
                Buat Tiket Baru
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold">Ajukan Permintaan Layanan</h1>
                <p className="text-sm text-slate-500 mt-1">Pilih tim tujuan: IT, UI/UX, atau DKV (Design).</p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-xs">
                <Shield className="w-3.5 h-3.5 text-sky-400" />
                <span className="text-slate-400">{session?.departmentName ?? 'Departemen'}:</span>
                <span className={`font-semibold ${PRIORITY_CONFIG[effectivePriority].color}`}>
                  {PRIORITY_CONFIG[effectivePriority].label}
                </span>
              </div>
            </div>

            {/* Step 1: Select Team */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              {SERVICE_TEAMS.map(({ key, label, subtitle, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSelectedTeam(key);
                    setDkvBrief(null);
                    setCategoryId('');
                    setError('');
                  }}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    selectedTeam === key
                      ? 'bg-sky-500/15 border-sky-500/50 text-white'
                      : 'bg-[#13181f] border-white/[0.07] text-slate-300 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-5 h-5 mb-2 ${selectedTeam === key ? 'text-sky-400' : 'text-slate-500'}`} />
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
                </button>
              ))}
            </div>

            {/* Step 2: DKV Brief Picker */}
            {selectedTeam === 'dkv' && (
              <div className="mb-6 grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { key: 'training_special' as const, label: 'Flyer Pelatihan K3' },
                  { key: 'zoom_background' as const, label: 'Custom Zoom Background' },
                  { key: 'banner' as const, label: 'Banner (Standar/Custom)' },
                ].map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => setDkvBrief(tpl.key)}
                    className={`h-10 px-3 rounded-lg text-xs font-semibold border transition-all ${
                      dkvBrief === tpl.key
                        ? 'bg-purple-500/20 border-purple-500/50 text-purple-200'
                        : 'bg-[#13181f] border-white/[0.08] text-slate-400 hover:bg-white/[0.05]'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            )}

            {/* Form Card */}
            {selectedTeam === 'dkv' && dkvBrief === 'training_special' && (
              <div className="bg-[#13181f] border border-white/[0.07] rounded-2xl p-5 sm:p-6">
                <TrainingFlyerBriefForm
                  requesterName={session?.name ?? user?.name ?? ''}
                  requesterEmail={session?.email ?? user?.email ?? ''}
                  courses={courses}
                  onSubmitTicket={submitFlyer}
                  onCancel={() => setDkvBrief(null)}
                />
              </div>
            )}

            {selectedTeam && !(selectedTeam === 'dkv' && dkvBrief === 'training_special') && (
              selectedTeam !== 'dkv' || dkvBrief === 'zoom_background' || dkvBrief === 'banner'
            ) && (
              <form onSubmit={handleSimpleSubmit} className="bg-[#13181f] border border-white/[0.07] rounded-2xl p-5 sm:p-6 space-y-4">
                {error && (
                  <div className="px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Judul *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ringkasan singkat permintaan Anda"
                    className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Kategori</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full h-10 px-3 bg-[#1a2029] border border-white/10 rounded-lg text-sm text-white"
                  >
                    <option value="">-- Pilih kategori --</option>
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (est. {c.estimatedTurnaroundHours} jam)
                      </option>
                    ))}
                  </select>
                </div>

                {selectedTeam === 'dkv' && dkvBrief === 'zoom_background' && (
                  <div className="space-y-3 p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Format</label>
                      <select
                        value={zoomFormat}
                        onChange={(e) => setZoomFormat(e.target.value)}
                        className="w-full h-9 px-3 bg-[#1a2029] border border-white/10 rounded-lg text-xs text-white"
                      >
                        <option value="standard_16_9">Standard 16:9</option>
                        <option value="mirror_friendly">Mirror Friendly</option>
                        <option value="event_special">Event Special</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-300">
                      {['logo_delta', 'logo_klien', 'judul_acara', 'tanggal'].map((el) => (
                        <label key={el} className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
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
                  <div className="space-y-3 p-3 rounded-lg bg-white/[0.02] border border-white/[0.06]">
                    <div className="flex gap-3 text-xs">
                      {(['standard', 'custom'] as const).map((v) => (
                        <label key={v} className="flex items-center gap-1.5 text-slate-300">
                          <input type="radio" name="banner_variant" checked={bannerVariant === v} onChange={() => setBannerVariant(v)} />
                          {v === 'standard' ? 'Checklist Standar' : 'Checklist Custom'}
                        </label>
                      ))}
                    </div>
                    {bannerVariant === 'standard' ? (
                      <div className="flex flex-wrap gap-3 text-xs text-slate-300">
                        {['logo_delta', 'judul_event', 'tanggal_event', 'lokasi'].map((el) => (
                          <label key={el} className="flex items-center gap-1.5">
                            <input
                              type="checkbox"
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
                      <div className="space-y-2">
                        <input
                          type="text"
                          required
                          value={bannerDimensions}
                          onChange={(e) => setBannerDimensions(e.target.value)}
                          placeholder="Ukuran custom (misal: 3m x 1m)"
                          className="w-full h-9 px-3 bg-white/5 border border-white/10 rounded-lg text-xs text-white"
                        />
                        <label className="flex items-center gap-1.5 text-xs text-slate-300">
                          <input type="checkbox" checked={bannerExtraLogo} onChange={(e) => setBannerExtraLogo(e.target.checked)} />
                          Tambahkan logo tambahan
                        </label>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Deskripsi *</label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan kebutuhan Anda secara singkat..."
                    className="w-full p-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-60 rounded-lg text-sm font-semibold text-white flex items-center justify-center gap-2"
                >
                  {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</> : 'Kirim Permintaan'}
                </button>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
}
