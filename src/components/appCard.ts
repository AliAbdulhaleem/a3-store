import { Check, Share2 } from 'lucide';
import {
  formatBytes,
  hasAppUpdate,
  recordAppDownload,
  type StoreApp,
} from '../data/catalog.ts';
import { navigate, routeToHash } from '../router.ts';
import { setPendingTransitionApp } from '../motion.ts';
import { createAppBadge, lucideIcon } from './icon.ts';

const TYPE_LABEL: Record<StoreApp['type'], string> = {
  android: 'Android',
  extension: 'Extension',
  program: 'Windows',
};

export function createShareButton(app: StoreApp, compact = false): HTMLButtonElement {
  const shareBtn = document.createElement('button');
  shareBtn.type = 'button';
  shareBtn.className = compact ? 'icon-btn icon-btn--ghost' : 'icon-btn';
  shareBtn.setAttribute('aria-label', `Share ${app.name}`);
  shareBtn.title = `Share ${app.name}`;
  shareBtn.append(lucideIcon(Share2, 18));

  shareBtn.addEventListener('click', async (event) => {
    event.stopPropagation();
    const url = new URL(routeToHash({ name: 'app', id: app.id }), window.location.href).href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${app.name} — A³ Store`,
          text: app.tagline,
          url,
        });
        return;
      } catch {
        // Fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      shareBtn.classList.add('is-copied');
      shareBtn.setAttribute('aria-label', `Link copied for ${app.name}`);
      shareBtn.replaceChildren(lucideIcon(Check, 18));
      window.setTimeout(() => {
        shareBtn.classList.remove('is-copied');
        shareBtn.setAttribute('aria-label', `Share ${app.name}`);
        shareBtn.replaceChildren(lucideIcon(Share2, 18));
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  });

  return shareBtn;
}

export function createUpdateBadge(app: StoreApp): HTMLElement | null {
  if (!hasAppUpdate(app) || !app.latestRelease) return null;
  const badge = document.createElement('span');
  badge.className = 'update-badge';
  badge.textContent = `Update ${app.latestRelease.version}`;
  return badge;
}

export function createGetButton(app: StoreApp): HTMLElement {
  if (!app.latestRelease) {
    const badge = document.createElement('span');
    badge.className = 'no-release-pill';
    badge.textContent = 'Soon';
    badge.setAttribute('aria-label', `${app.name} has no published release yet`);
    return badge;
  }

  const release = app.latestRelease;
  const isUpdate = hasAppUpdate(app);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = isUpdate ? 'get-btn is-update' : 'get-btn';
  button.setAttribute('aria-label', `${isUpdate ? 'Update' : 'Get'} ${app.name}`);

  const label = document.createElement('span');
  label.textContent = isUpdate ? 'UPDATE' : 'GET';
  button.append(label);

  button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (button.classList.contains('is-started')) return;

    button.classList.add('is-started');
    button.setAttribute('aria-label', `Download started for ${app.name}`);
    button.replaceChildren(lucideIcon(Check, 16));
    recordAppDownload(app.id, release.version);

    const link = document.createElement('a');
    link.href = release.asset.browser_download_url;
    link.download = release.asset.name;
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      button.classList.remove('is-started', 'is-update');
      label.textContent = 'GET';
      button.setAttribute('aria-label', `Get ${app.name}`);
      button.replaceChildren(label);
    }, 4000);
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
    setPendingTransitionApp(app.id, row);
    navigate({ name: 'app', id: app.id });
  });

  const badge = createAppBadge(app, 'sm');
  const meta = document.createElement('div');
  meta.className = 'app-row-meta';

  const titleLine = document.createElement('div');
  titleLine.className = 'app-row-title-line';

  const title = document.createElement('h3');
  title.className = 'app-row-title';
  title.textContent = app.name;
  titleLine.append(title);

  const updateBadge = createUpdateBadge(app);
  if (updateBadge) {
    titleLine.append(updateBadge);
  }

  const sub = document.createElement('p');
  sub.className = 'app-row-sub';
  sub.textContent = app.latestRelease
    ? `${TYPE_LABEL[app.type]} · ${formatBytes(app.latestRelease.asset.size)}`
    : `${TYPE_LABEL[app.type]} · No release yet`;

  meta.append(titleLine, sub);
  hitArea.append(badge, meta);

  const actions = document.createElement('div');
  actions.className = 'app-row-actions';
  actions.append(createShareButton(app, true), createGetButton(app));

  row.append(hitArea, actions);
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
    setPendingTransitionApp(app.id, card);
    navigate({ name: 'app', id: app.id });
  });

  const badge = createAppBadge(app, 'sm');
  const info = document.createElement('div');
  info.className = 'store-card-info';

  const titleLine = document.createElement('div');
  titleLine.className = 'app-row-title-line';

  const name = document.createElement('h3');
  name.className = 'app-row-title';
  name.textContent = app.name;
  titleLine.append(name);

  const updateBadge = createUpdateBadge(app);
  if (updateBadge) {
    titleLine.append(updateBadge);
  }

  const category = document.createElement('p');
  category.className = 'app-row-sub';
  category.textContent = app.latestRelease
    ? `${app.category} · v${app.latestRelease.version}`
    : `${app.category} · No release yet`;

  info.append(titleLine, category);
  openTrigger.append(badge, info);

  const actions = document.createElement('div');
  actions.className = 'app-row-actions';
  actions.append(createShareButton(app, true), createGetButton(app));

  top.append(openTrigger, actions);

  const tagline = document.createElement('p');
  tagline.className = 'store-card-tagline';
  tagline.textContent = app.tagline;

  const footer = document.createElement('div');
  footer.className = 'store-card-meta';
  footer.textContent = app.latestRelease
    ? `${app.platforms.join(', ')} · ${formatBytes(app.latestRelease.asset.size)}`
    : `${app.platforms.join(', ')} · Coming soon`;

  card.append(top, tagline, footer);
  return card;
}
