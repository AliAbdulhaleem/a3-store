import { Check, Copy } from 'lucide';
import {
  assetUrl,
  formatBytes,
  formatDigest,
  type InstallMethod,
  type StoreApp,
} from '../data/catalog.ts';
import { navigate, type Route } from '../router.ts';
import { consumePendingTransitionApp, prefersReducedMotion } from '../motion.ts';
import { createGetButton, createShareButton, createUpdateBadge } from '../components/appCard.ts';
import { createMobileTopBar } from '../components/chrome.ts';
import { createAppBadge, lucideIcon } from '../components/icon.ts';
import { createQrCodeImage } from '../components/qr.ts';

const BACK_INFO: Record<StoreApp['type'], { label: string; route: Route }> = {
  android: { label: 'Apps', route: { name: 'apps' } },
  extension: { label: 'Extensions', route: { name: 'extensions' } },
  program: { label: 'Programs', route: { name: 'programs' } },
};

const INSTALL_GUIDE: Record<InstallMethod, string> = {
  apk: 'Download the APK and tap it to install. Allow installs from your browser when prompted, or track updates automatically with Obtainium using the tag filter below.',
  unpacked:
    'Unzip the archive, open chrome://extensions (or brave://extensions), enable Developer mode, and choose Load unpacked. Updates are manual: download the new ZIP, replace the folder, and reload.',
  userscript:
    'Install a userscript manager such as Tampermonkey (Chrome, Brave, Edge, Firefox) or Userscripts (Safari), then open the downloaded script to add it.',
  exe: 'Unsigned Windows installers may trigger Microsoft SmartScreen. Verify the SHA-256 checksum above first, then choose More info → Run anyway if you trust the build.',
  zip: 'Extract the ZIP archive to a folder of your choice, verify the SHA-256 checksum above, and run the executable inside. Unsigned builds may trigger SmartScreen (More info → Run anyway).',
};

function createCopyChip(label: string, textToCopy: string): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'copy-chip-btn';
  btn.setAttribute('aria-label', label);

  const icon = lucideIcon(Copy, 14);
  const text = document.createElement('span');
  text.textContent = 'Copy';
  btn.append(icon, text);

  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      btn.replaceChildren(lucideIcon(Check, 14), Object.assign(document.createElement('span'), { textContent: 'Copied' }));
      window.setTimeout(() => {
        btn.replaceChildren(lucideIcon(Copy, 14), Object.assign(document.createElement('span'), { textContent: 'Copy' }));
      }, 1600);
    } catch {
      // Clipboard unavailable
    }
  });

  return btn;
}

export function renderDetailView(
  id: string,
  apps: readonly StoreApp[],
  repository = 'AliAbdulhaleem/a3-store'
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
  if (/^#[0-9a-fA-F]{6}$/.test(app.accent)) {
    container.style.setProperty('--bloom-accent', app.accent);
  }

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
  if (consumePendingTransitionApp() === app.id && !prefersReducedMotion()) {
    hero.dataset.vtActive = 'true';
    hero.style.viewTransitionName = 'a3-app-expand';
  }

  const badge = createAppBadge(app, 'lg');
  const heroText = document.createElement('div');
  heroText.className = 'detail-hero-text';

  const titleLine = document.createElement('div');
  titleLine.className = 'app-row-title-line';

  const name = document.createElement('h1');
  name.className = 'detail-title';
  name.textContent = app.name;
  titleLine.append(name);

  const updateBadge = createUpdateBadge(app);
  if (updateBadge) {
    titleLine.append(updateBadge);
  }

  const category = document.createElement('p');
  category.className = 'detail-category';
  category.textContent = `${app.category} · ${app.platforms.join(', ')}`;

  const actionRow = document.createElement('div');
  actionRow.className = 'detail-actions';

  const getBtn = createGetButton(app);
  const shareBtn = createShareButton(app, false);

  actionRow.append(getBtn, shareBtn);
  heroText.append(titleLine, category, actionRow);
  hero.append(badge, heroText);

  // Desktop QR code for Android apps
  if (app.type === 'android' && latest) {
    const qrCard = document.createElement('div');
    qrCard.className = 'detail-qr desktop-only-qr';

    const qrImg = createQrCodeImage(latest.asset.browser_download_url, {
      size: 112,
      label: `QR code to download ${app.name} APK`,
    });

    const qrCaption = document.createElement('span');
    qrCaption.className = 'detail-qr-caption';
    qrCaption.textContent = 'Scan on your phone';

    qrCard.append(qrImg, qrCaption);
    hero.append(qrCard);
  }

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

  const hashRow = document.createElement('div');
  hashRow.className = 'hash-row';

  const hashBox = document.createElement('code');
  hashBox.className = 'hash-code';
  hashBox.textContent = latest
    ? formatDigest(latest.asset.digest)
    : 'No release file to verify yet.';
  hashRow.append(hashBox);

  if (latest?.asset.digest) {
    const rawHex = latest.asset.digest.replace(/^sha256:/, '');
    hashRow.append(createCopyChip('Copy SHA-256 checksum', rawHex));
  }

  verifySec.append(verifyTitle, hashRow);

  if (latest) {
    const dlMeta = document.createElement('p');
    dlMeta.className = 'setting-note';
    dlMeta.textContent = `File: ${latest.asset.name} · ${latest.asset.download_count} downloads`;
    verifySec.append(dlMeta);
  }

  const installTitle = document.createElement('h3');
  installTitle.className = 'detail-subhead';
  installTitle.textContent = 'Install guide';
  const installCopy = document.createElement('p');
  installCopy.className = 'detail-body';
  installCopy.textContent = INSTALL_GUIDE[app.install];
  verifySec.append(installTitle, installCopy);

  if (app.install === 'exe' || app.install === 'zip') {
    const targetFile = latest ? latest.asset.name : 'file.exe';
    const cmd = `Get-FileHash "${targetFile}" -Algorithm SHA256`;
    const cmdRow = document.createElement('div');
    cmdRow.className = 'hash-row';
    const cmdCode = document.createElement('code');
    cmdCode.className = 'hash-code';
    cmdCode.textContent = cmd;
    cmdRow.append(cmdCode, createCopyChip('Copy PowerShell verify command', cmd));
    verifySec.append(cmdRow);
  }

  if (app.type === 'extension' && app.install === 'unpacked') {
    const ffNote = document.createElement('p');
    ffNote.className = 'setting-note';
    ffNote.textContent =
      'Firefox note: Firefox requires Mozilla signing for permanent extension installs; use a userscript manager such as Tampermonkey when a userscript build is offered.';
    verifySec.append(ffNote);
  }

  if (app.type === 'android') {
    const androidNote = document.createElement('p');
    androidNote.className = 'setting-note';
    androidNote.textContent =
      'Android developer verification rolls out globally starting January 2027. Unverified apps require a one-time device setup with a restart and a 24-hour wait before installing.';
    verifySec.append(androidNote);

    const obtainiumTitle = document.createElement('h4');
    obtainiumTitle.className = 'detail-subhead';
    obtainiumTitle.textContent = 'Track updates in Obtainium';

    const obtainiumExplain = document.createElement('p');
    obtainiumExplain.className = 'detail-body';
    obtainiumExplain.textContent =
      `Because this repository hosts multiple apps, set Obtainium’s GitHub source URL and add the tag filter regex so Obtainium tracks only ${app.name} releases:`;

    const repoUrl = `https://github.com/${repository}`;
    const repoRow = document.createElement('div');
    repoRow.className = 'hash-row';
    const repoCode = document.createElement('code');
    repoCode.className = 'hash-code';
    repoCode.textContent = repoUrl;
    repoRow.append(repoCode, createCopyChip('Copy repository URL for Obtainium', repoUrl));

    const tagFilter = `^${app.id}@`;
    const filterRow = document.createElement('div');
    filterRow.className = 'hash-row';
    const filterCode = document.createElement('code');
    filterCode.className = 'hash-code';
    filterCode.textContent = `Tag filter: ${tagFilter}`;
    filterRow.append(filterCode, createCopyChip('Copy Obtainium tag filter', tagFilter));

    verifySec.append(obtainiumTitle, obtainiumExplain, repoRow, filterRow);
  }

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
