import './globals.css';
import { HolidaySnow } from '@/components/HolidaySnow';
import type { Metadata } from 'next';
import { PageViewTracker } from '@/components/PageViewTracker';

export const metadata: Metadata = {
  title: 'Bantan TV',
  description: 'Bantan TV — Монголын кино, цуврал, нэвтрүүлгийн суваг.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mn" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <HolidaySnow />
        <PageViewTracker />
      </body>
    </html>
  );
}
