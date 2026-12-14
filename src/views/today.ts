import type { StoreApp } from '../data/catalog.ts';
import { navigate } from '../router.ts';
import { attachHeroParallax, setPendingTransitionApp } from '../motion.ts';
import { createAppRow } from '../components/appCard.ts';
import { createMobileTopBar } from '../components/chrome.ts';
import { createQrCodeImage } from '../components/qr.ts';

export type TodayViewHandle = {
  element: HTMLElement;
  cleanup: () => void;
};

function getTodayEyebrow(): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
    .format(new Date())
    .toUpperCase();
}

export function renderTodayView(apps: readonly StoreApp[]): TodayViewHandle {
  const frag = document.createElement('div');
  frag.className = 'view view-today';
  let cleanupParallax = (): void => {};

  frag.append(
    createMobileTopBar({
      eyebrow: getTodayEyebrow(),
      title: 'Today',
      showBrand: true,
    })
  );

  if (apps.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card empty-state';

    const emptyTitle = document.createElement('h2');
    emptyTitle.className = 'card-title';
    emptyTitle.textContent = 'Store is empty';

    const emptyCopy = document.createElement('p');
    emptyCopy.className = 'card-copy';
    emptyCopy.textContent =
      'No apps have been added yet. Add an app folder under apps/ and publish a GitHub Release tagged id@version.';

    empty.append(emptyTitle, emptyCopy);
    frag.append(empty);
    return { element: frag, cleanup: cleanupParallax };
  }

  const featured =
    apps.find((a) => a.featured && a.latestRelease) ??
    apps.find((a) => a.featured) ??
    apps[0];

  if (featured) {
    const hero = document.createElement('button');
    hero.type = 'button';
    hero.className = 'hero-card';
    hero.addEventListener('click', () => {
      setPendingTransitionApp(featured.id, hero);
      navigate({ name: 'app', id: featured.id });
    });

    const indigoRibbon = document.createElement('span');
    indigoRibbon.className = 'hero-ribbon hero-ribbon--indigo';
    indigoRibbon.setAttribute('aria-hidden', 'true');

    const coralRibbon = document.createElement('span');
    coralRibbon.className = 'hero-ribbon hero-ribbon--coral';
    coralRibbon.setAttribute('aria-hidden', 'true');

    const heroLayout = document.createElement('span');
    heroLayout.className = 'hero-layout';

    const heroContent = document.createElement('span');
    heroContent.className = 'hero-content';

    const heroKicker = document.createElement('span');
    heroKicker.className = 'hero-kicker';
    heroKicker.textContent = featured.latestRelease ? 'APP OF THE WEEK' : 'COMING SOON';

    const heroTitle = document.createElement('span');
    heroTitle.className = 'hero-title';
    heroTitle.textContent = featured.latestRelease
      ? `${featured.name} ${featured.latestRelease.version}`
      : featured.name;

    const heroSub = document.createElement('span');
    heroSub.className = 'hero-subtitle';
    heroSub.textContent =
      featured.type === 'android' && featured.latestRelease
        ? `${featured.tagline} Scan the QR code on desktop to install on your phone.`
        : featured.tagline;

    heroContent.append(heroKicker, heroTitle, heroSub);
    heroLayout.append(heroContent);

    if (featured.type === 'android' && featured.latestRelease) {
      const qrWrap = document.createElement('span');
      qrWrap.className = 'hero-qr desktop-only-qr';
      qrWrap.append(
        createQrCodeImage(featured.latestRelease.asset.browser_download_url, {
          size: 96,
          label: `QR code to download ${featured.name} APK`,
        })
      );
      heroLayout.append(qrWrap);
    }

    hero.append(indigoRibbon, coralRibbon, heroLayout);
    frag.append(hero);
    cleanupParallax = attachHeroParallax(hero);
  }

  // Bento summary grid
  const bento = document.createElement('div');
  bento.className = 'bento-grid';

  const appCount = apps.filter((a) => a.type === 'android').length;
  const extCount = apps.filter((a) => a.type === 'extension').length;
  const progCount = apps.filter((a) => a.type === 'program').length;

  const tiles: readonly {
    label: string;
    count: number;
    tone: 'ext' | 'prog' | 'accent';
    target: 'extensions' | 'programs' | 'apps';
  }[] = [
    { label: 'Extensions', count: extCount, tone: 'ext', target: 'extensions' },
    { label: 'Programs', count: progCount, tone: 'prog', target: 'programs' },
    { label: 'Android Apps', count: appCount, tone: 'accent', target: 'apps' },
  ];

  for (const tile of tiles) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bento-tile bento-tile--${tile.tone}`;
    btn.addEventListener('click', () => navigate({ name: tile.target }));

    const label = document.createElement('span');
    label.className = 'bento-label';
    label.textContent = tile.label;

    const count = document.createElement('span');
    count.className = 'bento-count';
    count.textContent = String(tile.count);

    btn.append(label, count);
    bento.append(btn);
  }

  frag.append(bento);

  // Latest releases section
  const latestSection = document.createElement('section');
  latestSection.className = 'section-block';

  const latestHeading = document.createElement('h2');
  latestHeading.className = 'section-title';
  latestHeading.textContent = 'Latest';

  const latestCard = document.createElement('div');
  latestCard.className = 'list-card';

  const latestSorted = [...apps].sort((a, b) => {
    const ta = a.latestRelease ? new Date(a.latestRelease.publishedAt).getTime() : -1;
    const tb = b.latestRelease ? new Date(b.latestRelease.publishedAt).getTime() : -1;
    return tb - ta;
  });

  for (const app of latestSorted) {
    latestCard.append(createAppRow(app));
  }

  latestSection.append(latestHeading, latestCard);
  frag.append(latestSection);

  return { element: frag, cleanup: cleanupParallax };
}
