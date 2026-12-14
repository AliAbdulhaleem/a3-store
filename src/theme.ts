export type ThemePreference = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';
export type LogoBackground = 'black' | 'white';

const THEME_STORAGE_KEY = 'theme';
const LOGO_STORAGE_KEY = 'logoBg';

const BASE_PATH = import.meta.env.BASE_URL;
const ICON_BLACK_URL = `${BASE_PATH}icons/a3-icon.svg`;
const ICON_WHITE_URL = `${BASE_PATH}icons/a3-icon-white.svg`;

const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

export function getThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'auto') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'dark') return 'dark';
  if (preference === 'light') return 'light';
  return mediaQuery.matches ? 'dark' : 'light';
}

export function applyTheme(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference);
  document.documentElement.dataset.theme = resolved;

  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.content = resolved === 'dark' ? '#000000' : '#F4F4F8';
  }

  return resolved;
}

export function setThemePreference(preference: ThemePreference): ResolvedTheme {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage access errors
  }
  return applyTheme(preference);
}

export function getLogoBackground(): LogoBackground {
  try {
    const stored = localStorage.getItem(LOGO_STORAGE_KEY);
    if (stored === 'black' || stored === 'white') {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'black';
}

export function getLogoUrl(logoBg: LogoBackground): string {
  return logoBg === 'white' ? ICON_WHITE_URL : ICON_BLACK_URL;
}

export function applyLogoBackground(logoBg: LogoBackground): void {
  document.documentElement.dataset.logo = logoBg;
  const iconUrl = getLogoUrl(logoBg);

  const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
  if (favicon) {
    favicon.href = iconUrl;
  }

  const headerLogos = document.querySelectorAll<HTMLImageElement>('img[data-brand-logo]');
  headerLogos.forEach((img) => {
    img.src = iconUrl;
    img.dataset.logo = logoBg;
  });
}

export function setLogoBackground(logoBg: LogoBackground): void {
  try {
    localStorage.setItem(LOGO_STORAGE_KEY, logoBg);
  } catch {
    // Ignore storage access errors
  }
  applyLogoBackground(logoBg);
}

export function initThemeAndLogo(onSystemThemeChange?: (resolved: ResolvedTheme) => void): void {
  applyTheme(getThemePreference());
  applyLogoBackground(getLogoBackground());

  mediaQuery.addEventListener('change', () => {
    if (getThemePreference() === 'auto') {
      const resolved = applyTheme('auto');
      onSystemThemeChange?.(resolved);
    }
  });
}
