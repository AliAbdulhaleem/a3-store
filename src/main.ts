import './styles/tokens.css';
import './styles/base.css';
import {
  getLogoBackground,
  getLogoUrl,
  getThemePreference,
  initThemeAndLogo,
  setLogoBackground,
  setThemePreference,
  type LogoBackground,
  type ThemePreference,
} from './theme.ts';

function renderSegmented<T extends string>(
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

  for (const option of options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'segmented-btn';
    button.textContent = option.label;
    button.setAttribute('aria-pressed', String(option.value === activeValue));
    button.addEventListener('click', () => {
      for (const btn of buttons) {
        btn.setAttribute('aria-pressed', String(btn === button));
      }
      onSelect(option.value);
    });
    buttons.push(button);
    group.append(button);
  }

  return group;
}

function buildPhaseOneView(): void {
  const app = document.getElementById('app');
  if (!app) return;

  initThemeAndLogo();

  const shell = document.createElement('div');
  shell.className = 'app-shell';

  // Header with wordmark and Light / Dark / Auto segmented control
  const header = document.createElement('header');
  header.className = 'site-header';

  const wordmark = document.createElement('a');
  wordmark.className = 'wordmark';
  wordmark.href = '#';

  const currentLogo = getLogoBackground();
  const logoImg = document.createElement('img');
  logoImg.className = 'brand-icon';
  logoImg.src = getLogoUrl(currentLogo);
  logoImg.alt = 'A³ Store';
  logoImg.width = 40;
  logoImg.height = 40;
  logoImg.dataset.brandLogo = 'true';
  logoImg.dataset.logo = currentLogo;

  const wordmarkText = document.createElement('span');
  wordmarkText.className = 'wordmark-text';
  wordmarkText.textContent = 'A³ Store';

  wordmark.append(logoImg, wordmarkText);

  const controls = document.createElement('div');
  controls.className = 'header-controls';

  const themeOptions: readonly { value: ThemePreference; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'auto', label: 'Auto' },
  ];

  const themeControl = renderSegmented(
    'Appearance',
    themeOptions,
    getThemePreference(),
    (value) => {
      setThemePreference(value);
    }
  );

  controls.append(themeControl);
  header.append(wordmark, controls);

  // Main Phase 1 verification surface
  const main = document.createElement('main');

  const title = document.createElement('h1');
  title.className = 'page-title';
  title.textContent = 'A³ Store';

  const subtitle = document.createElement('p');
  subtitle.className = 'page-subtitle';
  subtitle.textContent =
    'Phase 1 foundation: design tokens, exact Ribbon A icons, and flash-free theme & logo switching.';

  const grid = document.createElement('div');
  grid.className = 'grid';

  // Card 1: Logo Background Setting
  const logoCard = document.createElement('section');
  logoCard.className = 'card';

  const logoCardTitle = document.createElement('h2');
  logoCardTitle.className = 'card-title';
  logoCardTitle.textContent = 'Logo background';

  const logoCardCopy = document.createElement('p');
  logoCardCopy.className = 'card-copy';
  logoCardCopy.textContent =
    'Applies to the header logo and browser favicon independently of Light or Dark mode.';

  const logoOptions: readonly { value: LogoBackground; label: string }[] = [
    { value: 'black', label: 'Black' },
    { value: 'white', label: 'White' },
  ];

  const logoControl = renderSegmented(
    'Logo background',
    logoOptions,
    currentLogo,
    (value) => {
      setLogoBackground(value);
    }
  );

  const previewRow = document.createElement('div');
  previewRow.className = 'logo-preview-row';

  const blackTile = document.createElement('div');
  blackTile.className = 'logo-preview-tile';
  const blackImg = document.createElement('img');
  blackImg.className = 'brand-icon';
  blackImg.src = getLogoUrl('black');
  blackImg.alt = 'Black Ribbon A logo';
  blackImg.width = 36;
  blackImg.height = 36;
  blackImg.dataset.logo = 'black';
  const blackLabel = document.createElement('span');
  blackLabel.textContent = 'Default: Black';
  blackTile.append(blackImg, blackLabel);

  const whiteTile = document.createElement('div');
  whiteTile.className = 'logo-preview-tile';
  const whiteImg = document.createElement('img');
  whiteImg.className = 'brand-icon';
  whiteImg.src = getLogoUrl('white');
  whiteImg.alt = 'White Ribbon A logo';
  whiteImg.width = 36;
  whiteImg.height = 36;
  whiteImg.dataset.logo = 'white';
  const whiteLabel = document.createElement('span');
  whiteLabel.textContent = 'Option: White';
  whiteTile.append(whiteImg, whiteLabel);

  previewRow.append(blackTile, whiteTile);

  const installNote = document.createElement('p');
  installNote.className = 'setting-note';
  installNote.textContent =
    'Installed home-screen icons come from the web app manifest and apple-touch-icon, so they always ship with the Black logo.';

  logoCard.append(logoCardTitle, logoCardCopy, logoControl, previewRow, installNote);

  // Card 2: Design Tokens Preview
  const tokenCard = document.createElement('section');
  tokenCard.className = 'card';

  const tokenCardTitle = document.createElement('h2');
  tokenCardTitle.className = 'card-title';
  tokenCardTitle.textContent = 'Design tokens';

  const tokenCardCopy = document.createElement('p');
  tokenCardCopy.className = 'card-copy';
  tokenCardCopy.textContent =
    'Active CSS tokens update immediately across Light, Dark, and System modes without a page reload flash.';

  const tokens: readonly { name: string; swatchClass: string; role: string }[] = [
    { name: '--bg', swatchClass: 'swatch-bg', role: 'Page' },
    { name: '--surface', swatchClass: 'swatch-surface', role: 'Cards' },
    { name: '--text', swatchClass: 'swatch-text', role: 'Text' },
    { name: '--muted', swatchClass: 'swatch-muted', role: 'Secondary' },
    { name: '--accent', swatchClass: 'swatch-accent', role: 'Apps' },
    { name: '--ext', swatchClass: 'swatch-ext', role: 'Extensions' },
    { name: '--prog', swatchClass: 'swatch-prog', role: 'Programs' },
  ];

  const list = document.createElement('ul');
  list.className = 'token-list';

  for (const token of tokens) {
    const row = document.createElement('li');
    row.className = 'token-row';

    const left = document.createElement('span');
    left.className = 'token-left';

    const swatch = document.createElement('span');
    swatch.className = `swatch ${token.swatchClass}`;
    swatch.setAttribute('aria-hidden', 'true');

    const name = document.createElement('span');
    name.className = 'token-name';
    name.textContent = token.name;

    left.append(swatch, name);

    const role = document.createElement('span');
    role.className = 'token-role';
    role.textContent = token.role;

    row.append(left, role);
    list.append(row);
  }

  tokenCard.append(tokenCardTitle, tokenCardCopy, list);

  grid.append(logoCard, tokenCard);
  main.append(title, subtitle, grid);
  shell.append(header, main);
  app.replaceChildren(shell);
}

buildPhaseOneView();
