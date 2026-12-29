'use client';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-[#EDF2F7] text-[#111827] overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 workspace-canvas relative">
          <svg
            viewBox="0 0 420 420"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none select-none fixed -right-24 -bottom-24 w-[440px] h-[440px] opacity-[0.07] z-0"
          >
            <path d="M210 24L396 348H24L210 24Z" stroke="#0F3D6E" strokeWidth="2.5" />
            <path d="M210 78L350 322H70L210 78Z" stroke="#0F3D6E" strokeWidth="2" />
            <path d="M210 132L304 296H116L210 132Z" fill="#0F3D6E" />
            <circle cx="210" cy="24" r="7" fill="#D97706" />
          </svg>
          <div className="max-w-6xl mx-auto relative z-10">{children}</div>
        </main>
      </div>
    </div>
  );
}
