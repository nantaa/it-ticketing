'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LayoutGrid, Loader2, MonitorCog, Palette, ShieldCheck } from 'lucide-react';
import { DeltaLogo } from '@/components/ui/delta-logo';
import { useAuthStore } from '@/lib/store';
import { api } from '@/lib/api';
import { User } from '@/lib/types';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = (await api.auth.login(email, password)) as { user: User; token?: string };
      login(data.user, data.token ?? 'cookie-session');
      if (data.user.role === 'user') {
        router.push('/portal');
      } else {
        router.push('/dashboard');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login gagal. Periksa email dan kata sandi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] grid lg:grid-cols-12">
      {/* Left Brand Panel (desktop) */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#0F3D6E] text-white p-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="relative z-10">
          <DeltaLogo inverted />
        </div>

        <div className="relative z-10 space-y-6 my-auto">
          <div>
            <h2 className="text-3xl font-bold tracking-tight leading-tight">
              Antrean layanan transparan untuk seluruh tim Delta.
            </h2>
            <p className="text-sm text-white/80 mt-3 leading-relaxed">
              Ajukan kebutuhan IT Support, UI/UX, dan DKV dalam satu pintu dengan prioritas otomatis dan estimasi penyelesaian terukur.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {[
              { icon: MonitorCog, label: 'IT Support', desc: 'Hardware, jaringan, akun & aplikasi internal' },
              { icon: LayoutGrid, label: 'UI / UX', desc: 'Wireframe, prototype & evaluasi antarmuka' },
              { icon: Palette, label: 'DKV (Design)', desc: 'Flyer pelatihan K3, Zoom background & banner' },
            ].map(({ icon: Icon, label, desc }) => (
              <div
                key={label}
                className="flex items-start gap-3 p-3 rounded-lg bg-white/10 border border-white/15"
              >
                <span className="w-8 h-8 rounded-md bg-white/15 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-white" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="text-xs text-white/75">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-white/70">
          <ShieldCheck className="w-4 h-4" />
          <span>Delta Group · Sistem internal karyawan</span>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-sm">
          <div className="mb-7 lg:hidden">
            <DeltaLogo />
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Masuk ke akun</h1>
            <p className="text-sm text-[#4B5563] mt-1">
              Gunakan email karyawan Delta Group untuk melanjutkan.
            </p>
          </div>

          <div className="bg-white border border-[#DCE1E7] rounded-xl p-6 shadow-sm">
            <form id="login-form" onSubmit={handleLogin} className="space-y-4">
              {error && (
                <div className="px-3 py-2.5 bg-[#FEF2F2] border border-[#FCA5A5] rounded-md text-sm text-[#B91C1C]">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="text-xs font-medium text-[#374151]">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full h-11 px-3 bg-white border border-[#DCE1E7] rounded-md text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15 focus:border-[#0F3D6E] transition-colors"
                  placeholder="nama@delta.co.id"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="text-xs font-medium text-[#374151]">
                  Kata sandi
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full h-11 px-3 pr-10 bg-white border border-[#DCE1E7] rounded-md text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15 focus:border-[#0F3D6E] transition-colors"
                    placeholder="Masukkan kata sandi"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827]"
                    aria-label="Tampilkan kata sandi"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                id="login-submit"
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#0F3D6E] hover:bg-[#0B2E54] text-white rounded-md text-sm font-semibold disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Memproses...
                  </>
                ) : (
                  'Masuk'
                )}
              </button>
            </form>
          </div>

          <p className="text-xs text-[#6B7280] mt-5 lg:hidden">
            Delta Group · Sistem internal layanan karyawan.
          </p>
        </div>
      </div>
    </div>
  );
}
