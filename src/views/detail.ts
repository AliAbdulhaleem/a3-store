import { Check, Share2 } from 'lucide';
import {
  assetUrl,
  formatBytes,
  formatDigest,
  type InstallMethod,
  type StoreApp,
} from '../data/catalog.ts';
import { navigate, type Route } from '../router.ts';
import { createGetButton } from '../components/appCard.ts';
import { createMobileTopBar } from '../components/chrome.ts';
import { createAppBadge, lucideIcon } from '../components/icon.ts';

const BACK_INFO: Record<StoreApp['type'], { label: string; route: Route }> = {
  android: { label: 'Apps', route: { name: 'apps' } },
  extension: { label: 'Extensions', route: { name: 'extensions' } },
  program: { label: 'Programs', route: { name: 'programs' } },
};

const INSTALL_GUIDE: Record<InstallMethod, string> = {
  apk: 'Download the APK and tap to install. Android may ask you to allow installs from your browser once.',
  unpacked:
    'Unzip the archive, open chrome://extensions (or brave://extensions), enable Developer mode, and choose Load unpacked.',
  userscript:
    'Install a userscript manager such as Tampermonkey, then open the downloaded script to add it.',
  exe: 'Run the downloaded installer. For unsigned builds, Windows SmartScreen lets you verify the SHA-256 checksum first.',
  zip: 'Extract the ZIP archive to a folder of your choice and run the executable inside.',
};

export function renderDetailView(id: string, apps: readonly StoreApp[]): HTMLElement {
  const container = document.createElement('div');
  container.className = 'view view-detail';

  const app = apps.find((a) => a.id === id);
  if (!app) {
    container.append(
      createMobileTopBar({
        title: 'Not Found',
        backLabel: 'Today',
        onBack: () => navigate({ name: 'today' }),
      })
    );
    const missing = document.createElement('div');
    missing.className = 'card empty-state';
    missing.textContent = `No app found for "${id}".`;
    container.append(missing);
    return container;
  }

  container.dataset.appType = app.type;
  const back = BACK_INFO[app.type];
  const latest = app.latestRelease;

  container.append(
    createMobileTopBar({
      title: app.name,
      backLabel: back.label,
      onBack: () => navigate(back.route),
    })
  );

  const hero = document.createElement('section');
  hero.className = 'detail-hero';

  const badge = createAppBadge(app, 'lg');
  const heroText = document.createElement('div');
  heroText.className = 'detail-hero-text';

  const name = document.createElement('h1');
  name.className = 'detail-title';
  name.textContent = app.name;

  const category = document.createElement('p');
  category.className = 'detail-category';
  category.textContent = app.category;

  const actionRow = document.createElement('div');
  actionRow.className = 'detail-actions';

  const getBtn = createGetButton(app);

  const shareBtn = document.createElement('button');
  shareBtn.type = 'button';
  shareBtn.className = 'icon-btn';
  shareBtn.setAttribute('aria-label', `Share ${app.name}`);
  shareBtn.append(lucideIcon(Share2, 18));
  shareBtn.addEventListener('click', async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${app.name} — A³ Store`, url: shareUrl });
        return;
      } catch {
        // Fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      shareBtn.replaceChildren(lucideIcon(Check, 18));
      window.setTimeout(() => {
        shareBtn.replaceChildren(lucideIcon(Share2, 18));
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  });

  actionRow.append(getBtn, shareBtn);
  heroText.append(name, category, actionRow);
  hero.append(badge, heroText);

  // Version / Size / Requires strip
  const stats = document.createElement('div');
  stats.className = 'detail-stats';

  const statItems: readonly { label: string; value: string }[] = [
    { label: 'VERSION', value: latest ? latest.version : 'None' },
    { label: 'SIZE', value: latest ? formatBytes(latest.asset.size) : '—' },
    { label: 'REQUIRES', value: app.platforms[0] ?? '—' },
  ];

  for (const stat of statItems) {
    const cell = document.createElement('div');
    cell.className = 'detail-stat';

    const lbl = document.createElement('span');
    lbl.className = 'detail-stat-label';
    lbl.textContent = stat.label;

    const val = document.createElement('span');
    val.className = 'detail-stat-value';
    val.textContent = stat.value;

    cell.append(lbl, val);
    stats.append(cell);
  }

  container.append(hero, stats);

  // Preview screenshots strip
  if (app.screenshots.length > 0) {
    const previewSec = document.createElement('section');
    previewSec.className = 'section-block';
    const previewTitle = document.createElement('h2');
    previewTitle.className = 'section-title';
    previewTitle.textContent = 'Preview';

    const previewStrip = document.createElement('div');
    previewStrip.className = 'preview-strip';
    app.screenshots.forEach((shotPath, index) => {
      const img = document.createElement('img');
      img.className = 'preview-shot-img';
      img.src = assetUrl(shotPath);
      img.alt = `${app.name} screenshot ${index + 1}`;
      img.loading = 'lazy';
      previewStrip.append(img);
    });
    previewSec.append(previewTitle, previewStrip);
    container.append(previewSec);
  }

  // Description & What's New
  const aboutSec = document.createElement('section');
  aboutSec.className = 'card detail-card';
  const aboutTitle = document.createElement('h2');
  aboutTitle.className = 'card-title';
  aboutTitle.textContent = 'About this app';
  const aboutCopy = document.createElement('p');
  aboutCopy.className = 'detail-body';
  aboutCopy.textContent = app.description;

  const whatsNewTitle = document.createElement('h3');
  whatsNewTitle.className = 'detail-subhead';
  whatsNewTitle.textContent = "What's New";
  const whatsNewCopy = document.createElement('p');
  whatsNewCopy.className = 'detail-body';
  whatsNewCopy.textContent = latest
    ? latest.whatsNew
    : 'No release has been published for this app yet.';

  aboutSec.append(aboutTitle, aboutCopy, whatsNewTitle, whatsNewCopy);

  // Verify + Install Guide
  const verifySec = document.createElement('section');
  verifySec.className = 'card detail-card';
  const verifyTitle = document.createElement('h2');
  verifyTitle.className = 'card-title';
  verifyTitle.textContent = 'Verify';
  const hashBox = document.createElement('code');
  hashBox.className = 'hash-code';
  hashBox.textContent = latest
    ? formatDigest(latest.asset.digest)
    : 'No release file to verify yet.';

  if (latest) {
    const dlMeta = document.createElement('p');
    dlMeta.className = 'setting-note';
    dlMeta.textContent = `File: ${latest.asset.name} · ${latest.asset.download_count} downloads`;
    verifySec.append(verifyTitle, hashBox, dlMeta);
  } else {
    verifySec.append(verifyTitle, hashBox);
  }

  const installTitle = document.createElement('h3');
  installTitle.className = 'detail-subhead';
  installTitle.textContent = 'Install guide';
  const installCopy = document.createElement('p');
  installCopy.className = 'detail-body';
  installCopy.textContent = INSTALL_GUIDE[app.install];
  verifySec.append(installTitle, installCopy);

  // Older versions
  const olderSec = document.createElement('section');
  olderSec.className = 'card detail-card';
  const olderTitle = document.createElement('h2');
  olderTitle.className = 'card-title';
  olderTitle.textContent = 'Older versions';

  if (app.olderReleases.length === 0) {
    const none = document.createElement('p');
    none.className = 'card-copy';
    none.textContent = latest
      ? 'This is the first published release.'
      : 'No older releases available.';
    olderSec.append(olderTitle, none);
  } else {
    const list = document.createElement('ul');
    list.className = 'older-list';
    for (const rel of app.olderReleases) {
      const item = document.createElement('li');
      item.className = 'older-item';

      const link = document.createElement('a');
      link.className = 'inline-link';
      link.href = rel.asset.browser_download_url;
      link.download = rel.asset.name;
      link.rel = 'noopener';
      link.textContent = `v${rel.version} · ${rel.asset.name} (${formatBytes(rel.asset.size)})`;

      const note = document.createElement('span');
      note.className = 'older-note';
      note.textContent = rel.whatsNew;

      item.append(link, note);
      list.append(item);
    }
    olderSec.append(olderTitle, list);
  }

  container.append(aboutSec, verifySec, olderSec);
  return container;
}
