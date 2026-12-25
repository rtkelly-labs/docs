'use client';

import { useTheme } from '@rtkelly13/design-system';
import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  onSystemChange,
  readOverride,
  systemLevel,
  writeOverride,
} from '@/lib/theme';

const useBeforePaint =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Keeps the theme on the system setting, live. The header's switch overrides it
 * until the system setting next changes or the reader switches back.
 */
export function SystemThemeSync() {
  const { level, setLevel } = useTheme();
  const settled = useRef(false);

  useBeforePaint(() => {
    const apply = () => setLevel(readOverride() ?? systemLevel());
    apply();
    const frame = requestAnimationFrame(() => {
      apply();
      requestAnimationFrame(() => {
        settled.current = true;
      });
    });
    const stop = onSystemChange(() => {
      writeOverride(undefined);
      setLevel(systemLevel());
    });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [setLevel]);

  useEffect(() => {
    if (!settled.current) return;
    writeOverride(level === systemLevel() ? undefined : level);
  }, [level]);

  return null;
}
