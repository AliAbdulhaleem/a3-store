import { Check } from 'lucide';
import { formatBytes, type StoreApp } from '../data/sample.ts';
import { navigate } from '../router.ts';
import { createAppBadge, lucideIcon } from './icon.ts';

const TYPE_LABEL: Record<StoreApp['type'], string> = {
  android: 'Android',
  extension: 'Extension',
  program: 'Windows',
};

export function createGetButton(app: StoreApp): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'get-btn';
  button.setAttribute('aria-label', `Get ${app.name}`);

  const label = document.createElement('span');
  label.textContent = 'GET';
  button.append(label);

  button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (button.classList.contains('is-started')) return;

    button.classList.add('is-started');
    button.setAttribute('aria-label', `Download started for ${app.name}`);
    button.replaceChildren(lucideIcon(Check, 16));

    // In Phase 3+, this triggers the real GitHub Release browser_download_url
    if (app.latestRelease.downloadUrl.startsWith('https://')) {
      const link = document.createElement('a');
      link.href = app.latestRelease.downloadUrl;
      link.rel = 'noopener';
      link.click();
    }
  });

  return button;
}

export function createAppRow(app: StoreApp): HTMLElement {
  const row = document.createElement('article');
  row.className = 'app-row';

  const hitArea = document.createElement('button');
  hitArea.type = 'button';
  hitArea.className = 'app-row-main';
  hitArea.addEventListener('click', () => {
    navigate({ name: 'app', id: app.id });
  });

  const badge = createAppBadge(app, 'sm');
  const meta = document.createElement('div');
  meta.className = 'app-row-meta';

  const title = document.createElement('h3');
  title.className = 'app-row-title';
  title.textContent = app.name;

  const sub = document.createElement('p');
  sub.className = 'app-row-sub';
  sub.textContent = `${TYPE_LABEL[app.type]} · ${formatBytes(app.latestRelease.sizeBytes)}`;

  meta.append(title, sub);
  hitArea.append(badge, meta);

  const getBtn = createGetButton(app);
  row.append(hitArea, getBtn);
  return row;
}

export function createAppGridCard(app: StoreApp): HTMLElement {
  const card = document.createElement('article');
  card.className = 'store-card';

  const top = document.createElement('div');
  top.className = 'store-card-top';

  const openTrigger = document.createElement('button');
  openTrigger.type = 'button';
  openTrigger.className = 'store-card-link';
  openTrigger.addEventListener('click', () => {
    navigate({ name: 'app', id: app.id });
  });

  const badge = createAppBadge(app, 'sm');
  const info = document.createElement('div');
  info.className = 'store-card-info';

  const name = document.createElement('h3');
  name.className = 'app-row-title';
  name.textContent = app.name;

  const category = document.createElement('p');
  category.className = 'app-row-sub';
  category.textContent = `${app.category} · v${app.latestRelease.version}`;

  info.append(name, category);
  openTrigger.append(badge, info);

  const getBtn = createGetButton(app);
  top.append(openTrigger, getBtn);

  const tagline = document.createElement('p');
  tagline.className = 'store-card-tagline';
  tagline.textContent = app.tagline;

  const footer = document.createElement('div');
  footer.className = 'store-card-meta';
  footer.textContent = `${app.platforms.join(', ')} · ${formatBytes(app.latestRelease.sizeBytes)}`;

  card.append(top, tagline, footer);
  return card;
}
