import { Check, Share2 } from 'lucide';
import { formatBytes, SAMPLE_APPS, type InstallMethod, type StoreApp } from '../data/sample.ts';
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
  userscript: 'Install a userscript manager such as Tampermonkey, then open the downloaded script to add it.',
  exe: 'Run the downloaded installer. For unsigned builds, Windows SmartScreen lets you verify the SHA-256 checksum first.',
  zip: 'Extract the ZIP archive to a folder of your choice and run the executable inside.',
};

export function renderDetailView(
  id: string,
  apps: readonly StoreApp[] = SAMPLE_APPS
): HTMLElement {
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
        // User cancelled or share unsupported; fall back to clipboard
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
    { label: 'VERSION', value: app.latestRelease.version },
    { label: 'SIZE', value: formatBytes(app.latestRelease.sizeBytes) },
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

  // Preview screenshots strip
  const previewSec = document.createElement('section');
  previewSec.className = 'section-block';
  const previewTitle = document.createElement('h2');
  previewTitle.className = 'section-title';
  previewTitle.textContent = 'Preview';

  const previewStrip = document.createElement('div');
  previewStrip.className = 'preview-strip';
  for (let i = 1; i <= 3; i += 1) {
    const shot = document.createElement('div');
    shot.className = `preview-shot preview-shot--${app.type}`;
    shot.setAttribute('aria-label', `${app.name} preview ${i}`);
    previewStrip.append(shot);
  }
  previewSec.append(previewTitle, previewStrip);

  // Description & What's New
  const aboutSec = document.createElement('section');
  aboutSec.className = 'card detail-card';
  const aboutTitle = document.createElement('h2');
  aboutTitle.className = 'card-title';
  aboutTitle.textContent = 'About this release';
  const aboutCopy = document.createElement('p');
  aboutCopy.className = 'detail-body';
  aboutCopy.textContent = app.description;

  const whatsNewTitle = document.createElement('h3');
  whatsNewTitle.className = 'detail-subhead';
  whatsNewTitle.textContent = "What's New";
  const whatsNewCopy = document.createElement('p');
  whatsNewCopy.className = 'detail-body';
  whatsNewCopy.textContent = app.latestRelease.whatsNew;

  aboutSec.append(aboutTitle, aboutCopy, whatsNewTitle, whatsNewCopy);

  // Verify + Install Guide
  const verifySec = document.createElement('section');
  verifySec.className = 'card detail-card';
  const verifyTitle = document.createElement('h2');
  verifyTitle.className = 'card-title';
  verifyTitle.textContent = 'Verify';
  const hashBox = document.createElement('code');
  hashBox.className = 'hash-code';
  hashBox.textContent = app.latestRelease.digest.replace(/^sha256:/, 'SHA-256 ');

  const installTitle = document.createElement('h3');
  installTitle.className = 'detail-subhead';
  installTitle.textContent = 'Install guide';
  const installCopy = document.createElement('p');
  installCopy.className = 'detail-body';
  installCopy.textContent = INSTALL_GUIDE[app.install];

  verifySec.append(verifyTitle, hashBox, installTitle, installCopy);

  // Older versions
  const olderSec = document.createElement('section');
  olderSec.className = 'card detail-card';
  const olderTitle = document.createElement('h2');
  olderTitle.className = 'card-title';
  olderTitle.textContent = 'Older versions';

  if (app.olderReleases.length === 0) {
    const none = document.createElement('p');
    none.className = 'card-copy';
    none.textContent = 'This is the first release.';
    olderSec.append(olderTitle, none);
  } else {
    const list = document.createElement('ul');
    list.className = 'older-list';
    for (const rel of app.olderReleases) {
      const item = document.createElement('li');
      item.className = 'older-item';
      const ver = document.createElement('span');
      ver.textContent = `v${rel.version} · ${formatBytes(rel.sizeBytes)}`;
      const note = document.createElement('span');
      note.className = 'older-note';
      note.textContent = rel.whatsNew;
      item.append(ver, note);
      list.append(item);
    }
    olderSec.append(olderTitle, list);
  }

  container.append(hero, stats, previewSec, aboutSec, verifySec, olderSec);
  return container;
}
