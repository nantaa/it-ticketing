'use client';

import { Check, Minus } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { AuthGuard } from '@/components/layout/auth-guard';

const MATRIX = [
  { capability: 'Ajukan tiket & client brief', user: true, agent: true, admin: true },
  { capability: 'Lihat antrean layanan (anonim)', user: true, agent: true, admin: true },
  { capability: 'Lihat tiket milik sendiri', user: true, agent: true, admin: true },
  { capability: 'Lihat semua tiket lintas departemen', user: false, agent: true, admin: true },
  { capability: 'Ubah status & override prioritas (dengan alasan)', user: false, agent: true, admin: true },
  { capability: 'Catatan internal (tidak terlihat pemohon)', user: false, agent: true, admin: true },
  { capability: 'Kelola pengguna, departemen & peran', user: false, agent: false, admin: true },
  { capability: 'Kelola kategori & template brief', user: false, agent: false, admin: true },
  { capability: 'Lihat laporan & ringkasan SLA', user: false, agent: true, admin: true },
];

export default function AdminRolesPage() {
  return (
    <AuthGuard requiredRole="admin">
      <DashboardLayout>
        <div className="space-y-6 slide-in max-w-4xl">
          <div className="pb-4 border-b border-[#DCE1E7]">
            <h2 className="text-2xl font-bold tracking-tight text-[#111827]">Peran &amp; hak akses</h2>
            <p className="text-sm text-[#4B5563] mt-1">
              Hak akses sistem ditentukan oleh peran akun. Prioritas tiket ditentukan otomatis dari departemen pemohon (Management = prioritas utama).
            </p>
          </div>

          <div className="bg-white border border-[#DCE1E7] rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-[#F6F7F9] border-b border-[#DCE1E7]">
                <tr>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-[#4B5563]">Hak akses</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-[#4B5563] w-24">User</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-[#4B5563] w-36">Penanggung Jawab</th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-[#4B5563] w-24">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF2F5]">
                {MATRIX.map((row) => (
                  <tr key={row.capability}>
                    <td className="px-5 py-3 text-sm text-[#111827]">{row.capability}</td>
                    {([row.user, row.agent, row.admin] as const).map((allowed, idx) => (
                      <td key={idx} className="px-4 py-3 text-center">
                        {allowed ? (
                          <Check className="w-4 h-4 text-[#047857] mx-auto" />
                        ) : (
                          <Minus className="w-4 h-4 text-[#CBD5E1] mx-auto" />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </DashboardLayout>
    </AuthGuard>
  );
}
