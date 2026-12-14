import {
  AppWindow,
  Compass,
  Download,
  LayoutGrid,
  Monitor,
  Moon,
  Puzzle,
  Search,
  Settings,
  Sun,
} from 'lucide';
import { navigate, routeToHash, type Route } from '../router.ts';
import { canPromptInstall, onInstallStateChange, promptPwaInstall } from '../pwa.ts';
import {
  getLogoBackground,
  getLogoUrl,
  getThemePreference,
  setThemePreference,
  type ThemePreference,
} from '../theme.ts';
import { lucideIcon } from './icon.ts';

export type NavTab = 'today' | 'apps' | 'extensions' | 'programs';

const TAB_ITEMS: readonly { id: NavTab; label: string; route: Route; icon: typeof Compass }[] = [
  { id: 'today', label: 'Today', route: { name: 'today' }, icon: Compass },
  { id: 'apps', label: 'Apps', route: { name: 'apps' }, icon: LayoutGrid },
  { id: 'extensions', label: 'Extensions', route: { name: 'extensions' }, icon: Puzzle },
  { id: 'programs', label: 'Programs', route: { name: 'programs' }, icon: AppWindow },
];

export interface ChromeHandles {
  sidebar: HTMLElement;
  dock: HTMLElement;
  updateActive(route: Route, activeAppType?: 'android' | 'extension' | 'program'): void;
  syncThemeButtons(): void;
  destroy(): void;
}

function resolveActiveTab(
  route: Route,
  activeAppType?: 'android' | 'extension' | 'program'
): NavTab | null {
  if (route.name === 'today') return 'today';
  if (route.name === 'apps') return 'apps';
  if (route.name === 'extensions') return 'extensions';
  if (route.name === 'programs') return 'programs';
  if (route.name === 'app') {
    if (activeAppType === 'extension') return 'extensions';
    if (activeAppType === 'program') return 'programs';
    return 'apps';
  }
  return null;
}

export function createNavigationChrome(): ChromeHandles {
  // Desktop floating glass sidebar (>= 900px)
  const sidebar = document.createElement('aside');
  sidebar.className = 'sidebar';
  sidebar.setAttribute('aria-label', 'Primary navigation');

  const brand = document.createElement('a');
  brand.className = 'wordmark sidebar-brand';
  brand.href = '#today';

  const currentLogo = getLogoBackground();
  const brandImg = document.createElement('img');
  brandImg.className = 'brand-icon';
  brandImg.src = getLogoUrl(currentLogo);
  brandImg.alt = 'A³ Store';
  brandImg.width = 36;
  brandImg.height = 36;
  brandImg.dataset.brandLogo = 'true';
  brandImg.dataset.logo = currentLogo;

  const brandText = document.createElement('span');
  brandText.className = 'wordmark-text';
  brandText.textContent = 'A³ Store';
  brand.append(brandImg, brandText);

  const sidebarNav = document.createElement('nav');
  sidebarNav.className = 'sidebar-nav';

  const sidebarLinks = new Map<string, HTMLAnchorElement>();

  for (const item of TAB_ITEMS) {
    const link = document.createElement('a');
    link.className = 'sidebar-link';
    link.href = routeToHash(item.route);
    link.append(lucideIcon(item.icon, 18));
    const label = document.createElement('span');
    label.textContent = item.label;
    link.append(label);
    sidebarNav.append(link);
    sidebarLinks.set(item.id, link);
  }

  const searchLink = document.createElement('a');
  searchLink.className = 'sidebar-link';
  searchLink.href = '#search';
  searchLink.append(lucideIcon(Search, 18));
  const searchLabel = document.createElement('span');
  searchLabel.textContent = 'Search';
  searchLink.append(searchLabel);
  sidebarNav.append(searchLink);
  sidebarLinks.set('search', searchLink);

  const sidebarFooter = document.createElement('div');
  sidebarFooter.className = 'sidebar-footer';

  const settingsLink = document.createElement('a');
  settingsLink.className = 'sidebar-link';
  settingsLink.href = '#settings';
  settingsLink.append(lucideIcon(Settings, 18));
  const settingsLabel = document.createElement('span');
  settingsLabel.textContent = 'Settings';
  settingsLink.append(settingsLabel);
  sidebarLinks.set('settings', settingsLink);

  const themeGroup = document.createElement('div');
  themeGroup.className = 'sidebar-theme';
  themeGroup.setAttribute('role', 'group');
  themeGroup.setAttribute('aria-label', 'Appearance');

  const themeOptions: readonly {
    value: ThemePreference;
    label: string;
    icon: typeof Sun;
  }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'auto', label: 'Auto', icon: Monitor },
  ];

  const themeButtons: { value: ThemePreference; el: HTMLButtonElement }[] = [];

  const syncThemeButtons = (): void => {
    const pref = getThemePreference();
    for (const item of themeButtons) {
      item.el.setAttribute('aria-pressed', String(item.value === pref));
    }
  };

  for (const opt of themeOptions) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sidebar-theme-btn';
    btn.append(lucideIcon(opt.icon, 14));
    const txt = document.createElement('span');
    txt.textContent = opt.label;
    btn.append(txt);
    btn.addEventListener('click', () => {
      setThemePreference(opt.value);
      syncThemeButtons();
      window.dispatchEvent(new CustomEvent('a3:theme-changed'));
    });
    themeButtons.push({ value: opt.value, el: btn });
    themeGroup.append(btn);
  }
  syncThemeButtons();

  const installBtn = document.createElement('button');
  installBtn.type = 'button';
  installBtn.className = 'sidebar-install-btn';
  installBtn.append(lucideIcon(Download, 16));
  const installLabel = document.createElement('span');
  installLabel.textContent = 'Install Store';
  installBtn.append(installLabel);
  installBtn.hidden = !canPromptInstall();
  installBtn.addEventListener('click', () => {
    void promptPwaInstall();
  });

  const unsubInstall = onInstallStateChange(() => {
    installBtn.hidden = !canPromptInstall();
  });

  sidebarFooter.append(installBtn, settingsLink, themeGroup);
  sidebar.append(brand, sidebarNav, sidebarFooter);

  // Mobile floating glass dock (< 900px)
  const dock = document.createElement('nav');
  dock.className = 'dock';
  dock.setAttribute('aria-label', 'Mobile navigation');

  const pill = document.createElement('div');
  pill.className = 'pill';
  pill.dataset.activeTab = '0';
  pill.dataset.hasActive = 'true';

  const indicator = document.createElement('span');
  indicator.className = 'pill-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  pill.append(indicator);

  const dockTabs = new Map<NavTab, HTMLAnchorElement>();

  TAB_ITEMS.forEach((item, index) => {
    const tab = document.createElement('a');
    tab.className = 'dock-tab';
    tab.href = routeToHash(item.route);
    tab.dataset.tabIndex = String(index);
    tab.append(lucideIcon(item.icon, 20));
    const text = document.createElement('span');
    text.className = 'dock-label';
    text.textContent = item.label;
    tab.append(text);
    pill.append(tab);
    dockTabs.set(item.id, tab);
  });

  const orb = document.createElement('button');
  orb.type = 'button';
  orb.className = 'orb';
  orb.setAttribute('aria-label', 'Search');
  orb.append(lucideIcon(Search, 22));
  orb.addEventListener('click', () => {
    navigate({ name: 'search' });
  });

  dock.append(pill, orb);

  // Shrink dock on scroll down, restore on scroll up or keyboard focus
  let lastY = window.scrollY;
  let ticking = false;

  const updateDockScroll = (): void => {
    ticking = false;
    const y = window.scrollY;
    const delta = y - lastY;
    if (y <= 24 || delta < -6) {
      dock.classList.remove('is-shrunk');
    } else if (delta > 10 && y > 48 && !dock.contains(document.activeElement)) {
      dock.classList.add('is-shrunk');
    }
    lastY = y;
  };

  const onScroll = (): void => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateDockScroll);
    }
  };

  const onFocusIn = (): void => {
    dock.classList.remove('is-shrunk');
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  dock.addEventListener('focusin', onFocusIn);

  const updateActive = (
    route: Route,
    activeAppType?: 'android' | 'extension' | 'program'
  ): void => {
    const activeTab = resolveActiveTab(route, activeAppType);

    if (activeTab) {
      const idx = TAB_ITEMS.findIndex((t) => t.id === activeTab);
      pill.dataset.activeTab = String(Math.max(0, idx));
      pill.dataset.hasActive = 'true';
    } else {
      pill.dataset.hasActive = 'false';
    }

    for (const item of TAB_ITEMS) {
      const tabEl = dockTabs.get(item.id);
      const isActive = item.id === activeTab;
      if (tabEl) {
        tabEl.classList.toggle('is-active', isActive);
        if (isActive) tabEl.setAttribute('aria-current', 'page');
        else tabEl.removeAttribute('aria-current');
      }
      const sideEl = sidebarLinks.get(item.id);
      if (sideEl) {
        sideEl.classList.toggle('is-active', isActive);
        if (isActive) sideEl.setAttribute('aria-current', 'page');
        else sideEl.removeAttribute('aria-current');
      }
    }

    const isSearch = route.name === 'search';
    orb.classList.toggle('is-active', isSearch);
    orb.setAttribute('aria-pressed', String(isSearch));
    const sideSearch = sidebarLinks.get('search');
    if (sideSearch) {
      sideSearch.classList.toggle('is-active', isSearch);
      if (isSearch) sideSearch.setAttribute('aria-current', 'page');
      else sideSearch.removeAttribute('aria-current');
    }

    const sideSettings = sidebarLinks.get('settings');
    const isSettings = route.name === 'settings';
    if (sideSettings) {
      sideSettings.classList.toggle('is-active', isSettings);
      if (isSettings) sideSettings.setAttribute('aria-current', 'page');
      else sideSettings.removeAttribute('aria-current');
    }

    // Ensure dock returns cleanly whenever switching views
    dock.classList.remove('is-shrunk');
    lastY = window.scrollY;
  };

  const destroy = (): void => {
    window.removeEventListener('scroll', onScroll);
    dock.removeEventListener('focusin', onFocusIn);
    unsubInstall();
  };

  return { sidebar, dock, updateActive, syncThemeButtons, destroy };
}

export function createMobileTopBar(options: {
  title: string;
  eyebrow?: string;
  showBrand?: boolean;
  backLabel?: string;
  onBack?: () => void;
}): HTMLElement {
  const header = document.createElement('header');
  header.className = 'page-header';

  const left = document.createElement('div');
  left.className = 'page-header-left';

  if (options.backLabel && options.onBack) {
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'back-btn';
    backBtn.textContent = `‹ ${options.backLabel}`;
    backBtn.addEventListener('click', options.onBack);
    left.append(backBtn);
  } else {
    if (options.eyebrow) {
      const eyebrow = document.createElement('p');
      eyebrow.className = 'page-eyebrow';
      eyebrow.textContent = options.eyebrow;
      left.append(eyebrow);
    }
    const heading = document.createElement('h1');
    heading.className = 'page-title';
    heading.textContent = options.title;
    left.append(heading);
  }

  const right = document.createElement('div');
  right.className = 'page-header-actions';

  if (options.showBrand) {
    const brandBtn = document.createElement('button');
    brandBtn.type = 'button';
    brandBtn.className = 'header-brand-btn';
    brandBtn.setAttribute('aria-label', 'A³ Store settings');

    const currentLogo = getLogoBackground();
    const img = document.createElement('img');
    img.className = 'brand-icon brand-icon--header';
    img.src = getLogoUrl(currentLogo);
    img.alt = 'A³ Store';
    img.width = 40;
    img.height = 40;
    img.dataset.brandLogo = 'true';
    img.dataset.logo = currentLogo;
    brandBtn.append(img);
    brandBtn.addEventListener('click', () => navigate({ name: 'settings' }));
    right.append(brandBtn);
  } else {
    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.className = 'icon-btn';
    settingsBtn.setAttribute('aria-label', 'Settings');
    settingsBtn.append(lucideIcon(Settings, 20));
    settingsBtn.addEventListener('click', () => navigate({ name: 'settings' }));
    right.append(settingsBtn);
  }

  header.append(left, right);
  return header;
}
