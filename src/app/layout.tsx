import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { ClientProviders } from '@/components/ClientProviders';
import { THEME_INIT_SCRIPT } from '@/lib/theme';

export const metadata: Metadata = {
  title: {
    template: '%s | docs.ryankelly.dev',
    default: 'docs.ryankelly.dev — Multi-Project Documentation Hub',
  },
  description:
    "Ryan Kelly's open source projects as a point-and-click city, with documentation for the Parquet tools.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--ds-surface-base)] text-[var(--ds-text-primary)] antialiased font-sans">
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
