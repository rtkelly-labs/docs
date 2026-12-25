'use client';

import { DocsLinkProvider, ThemeProvider } from '@rtkelly13/design-system';
import type { ReactNode } from 'react';
import { NextDocsLink } from './NextDocsLink';
import { SystemThemeSync } from './SystemThemeSync';

export function ClientProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider defaultLevel="midnight" persist={false} followSystem={true}>
      <SystemThemeSync />
      <DocsLinkProvider component={NextDocsLink}>{children}</DocsLinkProvider>
    </ThemeProvider>
  );
}
