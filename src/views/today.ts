import { SAMPLE_APPS, type StoreApp } from '../data/sample.ts';
import { navigate } from '../router.ts';
import { createAppRow } from '../components/appCard.ts';
import { createMobileTopBar } from '../components/chrome.ts';

function getTodayEyebrow(): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
    .format(new Date())
    .toUpperCase();
}

export function renderTodayView(apps: readonly StoreApp[] = SAMPLE_APPS): HTMLElement {
  const frag = document.createElement('div');
  frag.className = 'view view-today';

  frag.append(
    createMobileTopBar({
      eyebrow: getTodayEyebrow(),
      title: 'Today',
      showBrand: true,
    })
  );

  const featured = apps.find((a) => a.featured) ?? apps[0];
  if (featured) {
    const hero = document.createElement('button');
    hero.type = 'button';
    hero.className = 'hero-card';
    hero.addEventListener('click', () => navigate({ name: 'app', id: featured.id }));

    const heroRibbon = document.createElement('span');
    heroRibbon.className = 'hero-ribbon';
    heroRibbon.setAttribute('aria-hidden', 'true');

    const heroContent = document.createElement('span');
    heroContent.className = 'hero-content';

    const heroKicker = document.createElement('span');
    heroKicker.className = 'hero-kicker';
    heroKicker.textContent = 'APP OF THE WEEK';

    const heroTitle = document.createElement('span');
    heroTitle.className = 'hero-title';
    heroTitle.textContent = featured.name;

    const heroSub = document.createElement('span');
    heroSub.className = 'hero-subtitle';
    heroSub.textContent = featured.tagline;

    heroContent.append(heroKicker, heroTitle, heroSub);
    hero.append(heroRibbon, heroContent);
    frag.append(hero);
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

  const latestSorted = [...apps].sort(
    (a, b) =>
      new Date(b.latestRelease.publishedAt).getTime() -
      new Date(a.latestRelease.publishedAt).getTime()
  );

  for (const app of latestSorted) {
    latestCard.append(createAppRow(app));
  }

  latestSection.append(latestHeading, latestCard);
  frag.append(latestSection);

  return frag;
}
