'use client';

import { Menu, LogOut } from 'lucide-react';
import { NotificationBell } from '@/components/ui/notification-bell';
import { useAuthStore, useUiStore } from '@/lib/store';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Ringkasan',
  '/dashboard/tickets': 'Daftar tiket',
  '/dashboard/tickets/new': 'Tiket baru',
  '/dashboard/notifications': 'Pengingat & Notifikasi',
  '/admin/users': 'Manajemen pengguna',
  '/admin/roles': 'Peran & hak akses',
  '/admin/categories': 'Kategori layanan',
  '/admin/sla': 'Aturan SLA',
  '/admin/reports': 'Laporan & ringkasan',
};

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleMobileMenu, toggleSidebar } = useUiStore();
  const { logout } = useAuthStore();

  const title =
    PAGE_TITLES[pathname] ??
    (pathname.includes('/tickets/') ? 'Detail tiket' : 'Delta Ticketing');

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } catch {
      /* ignore */
    }
    logout();
    router.push('/login');
  };

  return (
    <header className="h-14 flex items-center justify-between px-4 sm:px-6 border-b border-[#DCE1E7] navbar-motif sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
              toggleSidebar();
            } else {
              toggleMobileMenu();
            }
          }}
          aria-label="Toggle menu navigasi"
          className="p-2 -ml-1 rounded-md text-[#374151] hover:text-[#0F3D6E] hover:bg-[#EAF1F8] transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-sm font-semibold text-[#111827] truncate">{title}</h1>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <NotificationBell />
        <button
          id="logout-btn"
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#4B5563] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Keluar</span>
        </button>
      </div>
    </header>
  );
}
