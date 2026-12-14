import { navigate } from '../router.ts';
import {
  getLogoBackground,
  getLogoUrl,
  getThemePreference,
  setLogoBackground,
  setThemePreference,
  type LogoBackground,
  type ThemePreference,
} from '../theme.ts';
import { createMobileTopBar } from '../components/chrome.ts';

function createSegmented<T extends string>(
  label: string,
  options: readonly { value: T; label: string }[],
  activeValue: T,
  onSelect: (value: T) => void
): HTMLElement {
  const group = document.createElement('div');
  group.className = 'segmented';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);

  const buttons: HTMLButtonElement[] = [];

  for (const opt of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'segmented-btn';
    btn.textContent = opt.label;
    btn.setAttribute('aria-pressed', String(opt.value === activeValue));
    btn.addEventListener('click', () => {
      for (const b of buttons) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      onSelect(opt.value);
    });
    buttons.push(btn);
    group.append(btn);
  }

  return group;
}

export function renderSettingsView(onThemeChanged?: () => void): HTMLElement {
  const container = document.createElement('div');
  container.className = 'view view-settings';

  container.append(
    createMobileTopBar({
      title: 'Settings',
      backLabel: 'Today',
      onBack: () => navigate({ name: 'today' }),
    })
  );

  const heading = document.createElement('h1');
  heading.className = 'page-title desktop-only-title';
  heading.textContent = 'Settings';
  container.append(heading);

  const grid = document.createElement('div');
  grid.className = 'settings-grid';

  // Appearance card
  const appearanceCard = document.createElement('section');
  appearanceCard.className = 'card';

  const appTitle = document.createElement('h2');
  appTitle.className = 'card-title';
  appTitle.textContent = 'Appearance';

  const appCopy = document.createElement('p');
  appCopy.className = 'card-copy';
  appCopy.textContent = 'Choose Light, Dark, or follow your device setting automatically.';

  const themeOptions: readonly { value: ThemePreference; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'auto', label: 'Auto' },
  ];

  const themeSeg = createSegmented('Appearance', themeOptions, getThemePreference(), (val) => {
    setThemePreference(val);
    onThemeChanged?.();
  });

  appearanceCard.append(appTitle, appCopy, themeSeg);

  // Logo background card
  const logoCard = document.createElement('section');
  logoCard.className = 'card';

  const logoTitle = document.createElement('h2');
  logoTitle.className = 'card-title';
  logoTitle.textContent = 'Logo background';

  const logoCopy = document.createElement('p');
  logoCopy.className = 'card-copy';
  logoCopy.textContent =
    'Applies to the header logo and browser favicon independently of Light or Dark mode.';

  const logoOptions: readonly { value: LogoBackground; label: string }[] = [
    { value: 'black', label: 'Black' },
    { value: 'white', label: 'White' },
  ];

  const logoSeg = createSegmented('Logo background', logoOptions, getLogoBackground(), (val) => {
    setLogoBackground(val);
  });

  const previewRow = document.createElement('div');
  previewRow.className = 'logo-preview-row';

  for (const variant of [
    { id: 'black' as const, label: 'Default: Black' },
    { id: 'white' as const, label: 'Option: White' },
  ]) {
    const tile = document.createElement('div');
    tile.className = 'logo-preview-tile';
    const img = document.createElement('img');
    img.className = 'brand-icon';
    img.src = getLogoUrl(variant.id);
    img.alt = variant.label;
    img.width = 36;
    img.height = 36;
    img.dataset.logo = variant.id;
    const text = document.createElement('span');
    text.textContent = variant.label;
    tile.append(img, text);
    previewRow.append(tile);
  }

  const installNote = document.createElement('p');
  installNote.className = 'setting-note';
  installNote.textContent =
    'Installed home-screen icons come from the manifest and apple-touch-icon, so they always ship with the Black logo.';

  logoCard.append(logoTitle, logoCopy, logoSeg, previewRow, installNote);

  // About / Privacy link card
  const aboutCard = document.createElement('section');
  aboutCard.className = 'card';

  const aboutTitle = document.createElement('h2');
  aboutTitle.className = 'card-title';
  aboutTitle.textContent = 'About & Privacy';

  const aboutCopy = document.createElement('p');
  aboutCopy.className = 'card-copy';
  aboutCopy.textContent = 'Owner information, source repository, and zero-tracking privacy policy.';

  const aboutBtn = document.createElement('button');
  aboutBtn.type = 'button';
  aboutBtn.className = 'pill-action-btn';
  aboutBtn.textContent = 'Open About & Privacy';
  aboutBtn.addEventListener('click', () => navigate({ name: 'about' }));

  aboutCard.append(aboutTitle, aboutCopy, aboutBtn);

  grid.append(appearanceCard, logoCard, aboutCard);
  container.append(grid);
  return container;
}
