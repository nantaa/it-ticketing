import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import QueryProvider from '@/providers/query-provider';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
});

export const metadata: Metadata = {
  title: 'Delta Ticketing',
  description: 'Sistem pemesanan layanan IT, UI/UX, dan DKV Delta Group.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${plusJakartaSans.className} antialiased bg-[#F6F7F9] text-[#111827]`}>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
