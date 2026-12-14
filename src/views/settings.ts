import { Check, Download, Share } from 'lucide';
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
import {
  canPromptInstall,
  isIosDevice,
  isStandalone,
  onInstallStateChange,
  promptPwaInstall,
} from '../pwa.ts';
import { createMobileTopBar } from '../components/chrome.ts';
import { lucideIcon } from '../components/icon.ts';

export type SettingsViewHandle = {
  element: HTMLElement;
  cleanup: () => void;
};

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

export function renderSettingsView(onThemeChanged?: () => void): SettingsViewHandle {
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

  // Install PWA card
  const pwaCard = document.createElement('section');
  pwaCard.className = 'card';

  const pwaTitle = document.createElement('h2');
  pwaTitle.className = 'card-title';
  pwaTitle.textContent = 'Install A³ Store';

  const pwaCopy = document.createElement('p');
  pwaCopy.className = 'card-copy';
  pwaCopy.textContent =
    'Install A³ Store as an app on your phone or desktop to open it standalone and browse the cached catalog offline.';

  const installActions = document.createElement('div');
  installActions.className = 'install-card-actions';

  const installBtn = document.createElement('button');
  installBtn.type = 'button';
  installBtn.className = 'pill-action-btn';

  const installStatus = document.createElement('p');
  installStatus.className = 'setting-note';

  const syncInstallUi = (): void => {
    if (isStandalone()) {
      installBtn.hidden = true;
      installStatus.replaceChildren(
        lucideIcon(Check, 16),
        document.createTextNode(' Installed — running in standalone mode. The app shell and catalog work offline.')
      );
      installStatus.className = 'setting-note install-status-inline';
      return;
    }

    installBtn.hidden = false;
    if (canPromptInstall()) {
      installBtn.disabled = false;
      installBtn.removeAttribute('aria-disabled');
      installBtn.replaceChildren(lucideIcon(Download, 16), document.createTextNode('Install A³ Store'));
      installStatus.className = 'setting-note';
      installStatus.textContent = 'Ready to install on this device.';
    } else {
      installBtn.disabled = true;
      installBtn.setAttribute('aria-disabled', 'true');
      installBtn.replaceChildren(lucideIcon(Download, 16), document.createTextNode('Install A³ Store'));
      installStatus.className = 'setting-note';
      installStatus.textContent = isIosDevice()
        ? 'On iPhone and iPad, Safari uses the Share menu instead of an install prompt:'
        : 'Use your browser’s Install icon in the address bar or menu, or follow the iOS steps below on iPhone/iPad.';
    }
  };

  installBtn.addEventListener('click', () => {
    void promptPwaInstall().then((outcome) => {
      if (outcome === 'dismissed') {
        installStatus.textContent = 'Install dismissed. You can install anytime from the browser menu.';
      }
    });
  });

  syncInstallUi();
  const unsubInstall = onInstallStateChange(syncInstallUi);

  installActions.append(installBtn);

  const iosBox = document.createElement('div');
  iosBox.className = 'ios-help-box';

  const iosHead = document.createElement('h3');
  iosHead.className = 'ios-help-title';
  iosHead.append(lucideIcon(Share, 15), document.createTextNode('iPhone & iPad (Safari): Add to Home Screen'));

  const iosSteps = document.createElement('ol');
  iosSteps.className = 'guide-list';
  for (const stepText of [
    'Open A³ Store in Safari and tap the Share button in the toolbar.',
    'Scroll down and choose Add to Home Screen.',
    'Tap Add to launch A³ Store full-screen with offline support.',
  ]) {
    const li = document.createElement('li');
    li.textContent = stepText;
    iosSteps.append(li);
  }

  iosBox.append(iosHead, iosSteps);
  pwaCard.append(pwaTitle, pwaCopy, installActions, installStatus, iosBox);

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

  grid.append(appearanceCard, logoCard, pwaCard, aboutCard);
  container.append(grid);

  return {
    element: container,
    cleanup: unsubInstall,
  };
}
