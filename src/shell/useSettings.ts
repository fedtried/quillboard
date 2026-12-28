import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_SETTINGS, saveSettings } from '../data/db';
import type { Settings } from '../data/types';

export function useSettings(): [Settings, (patch: Partial<Settings>) => Promise<void>] {
  const s = useLiveQuery(() => db.settings.get('settings'), []) ?? DEFAULT_SETTINGS;
  return [s, saveSettings];
}

/** Applies the theme to <html data-theme>, following the OS when set to "system". */
export function useApplyTheme(theme: Settings['theme']) {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
      document.documentElement.dataset.theme = resolved;
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}
