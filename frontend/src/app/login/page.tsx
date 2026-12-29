'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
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
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F4F7FB]">
      {/* Left Open Editorial Brand Canvas */}
      <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-12 xl:p-16 text-white relative overflow-hidden bg-gradient-to-br from-[#08223E] via-[#0F3D6E] to-[#1A5A9E]">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#3B82F6]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-[#0EA5E9]/15 blur-3xl"
        />

        <div className="relative z-10">
          <DeltaLogo inverted />
        </div>

        <div className="relative z-10 max-w-md space-y-8 my-auto">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#93C5FD]">
              Delta Group Service Desk
            </p>
            <h2 className="text-4xl font-bold tracking-tight leading-[1.15]">
              Satu pintu untuk setiap permintaan tim.
            </h2>
            <p className="text-[15px] text-white/75 leading-relaxed">
              Pantau urutan antrean secara transparan, kirim brief pelatihan lebih cepat, dan dapatkan kepastian waktu pengerjaan.
            </p>
          </div>

          <div className="divide-y divide-white/15 border-y border-white/15">
            {[
              { code: '01', label: 'IT Support', desc: 'Perangkat, jaringan, akun & sistem internal' },
              { code: '02', label: 'UI / UX', desc: 'Wireframe, prototype & evaluasi antarmuka' },
              { code: '03', label: 'DKV (Design)', desc: 'Flyer K3, Zoom background & banner' },
            ].map((item) => (
              <div key={item.code} className="py-3.5 flex items-baseline gap-4">
                <span className="text-xs font-semibold text-[#93C5FD] tabular">{item.code}</span>
                <div>
                  <span className="text-sm font-semibold text-white">{item.label}</span>
                  <span className="text-sm text-white/65 ml-2">{item.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-white/60">
          <ShieldCheck className="w-4 h-4 text-[#93C5FD]" />
          <span>Sistem internal karyawan Delta Group</span>
        </div>
      </div>

      {/* Right Open Form Column (no outer box) */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-[380px] space-y-8">
          <div className="lg:hidden">
            <DeltaLogo />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-[#0F172A]">
              Selamat datang
            </h1>
            <p className="text-sm text-[#475569]">
              Masuk dengan email karyawan Delta Group Anda.
            </p>
          </div>

          <form id="login-form" onSubmit={handleLogin} className="space-y-5">
            {error && (
              <div className="px-3.5 py-2.5 bg-[#FEF2F2] border-l-4 border-[#B91C1C] rounded-r-md text-sm text-[#991B1B]">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="email" className="block text-xs font-semibold text-[#334155]">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-12 px-4 bg-white border border-transparent shadow-sm ring-1 ring-[#DCE1E7] rounded-lg text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F3D6E] transition-shadow"
                placeholder="nama@delta.co.id"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="block text-xs font-semibold text-[#334155]">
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
                  className="w-full h-12 px-4 pr-11 bg-white border border-transparent shadow-sm ring-1 ring-[#DCE1E7] rounded-lg text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F3D6E] transition-shadow"
                  placeholder="Masukkan kata sandi"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A]"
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
              className="w-full h-12 bg-[#0F3D6E] hover:bg-[#0B2E54] text-white rounded-lg text-sm font-semibold shadow-sm hover:shadow disabled:opacity-60 transition-all flex items-center justify-center gap-2 mt-2"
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

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            Butuh akses akun? Hubungi admin IT Delta Group.
          </p>
        </div>
      </div>
    </div>
  );
}
