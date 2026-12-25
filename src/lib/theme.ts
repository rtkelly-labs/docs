export type Level = 'midnight' | 'sketch';

/** Set only while the reader has picked the theme their system is not using. */
export const OVERRIDE_KEY = 'docs-theme-override';

const DARK = '(prefers-color-scheme: dark)';

const isLevel = (value: unknown): value is Level =>
  value === 'midnight' || value === 'sketch';

export function systemLevel(): Level {
  return window.matchMedia(DARK).matches ? 'midnight' : 'sketch';
}

export function readOverride(): Level | undefined {
  try {
    const value = window.localStorage.getItem(OVERRIDE_KEY);
    return isLevel(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function writeOverride(level: Level | undefined): void {
  try {
    if (level) window.localStorage.setItem(OVERRIDE_KEY, level);
    else window.localStorage.removeItem(OVERRIDE_KEY);
  } catch {
    // Storage can be blocked; the choice then lasts for this page only.
  }
}

export function onSystemChange(listener: () => void): () => void {
  const query = window.matchMedia(DARK);
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}

/** Runs before first paint, so the page never flashes the wrong theme. */
export const THEME_INIT_SCRIPT = `(function(){var v=null;try{v=localStorage.getItem(${JSON.stringify(OVERRIDE_KEY)})}catch(e){}if(v!=="midnight"&&v!=="sketch"){v=window.matchMedia&&!window.matchMedia(${JSON.stringify(DARK)}).matches?"sketch":"midnight"}document.documentElement.setAttribute("data-theme",v);document.documentElement.classList.add(v)})();`;
