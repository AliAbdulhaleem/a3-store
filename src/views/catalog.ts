import type { AppType, StoreApp } from '../data/catalog.ts';
import { replaceRouteHash } from '../router.ts';
import { createAppGridCard } from '../components/appCard.ts';
import { createMobileTopBar } from '../components/chrome.ts';

type SortMode = 'newest' | 'name';

const SECTION_TITLE: Record<AppType, string> = {
  android: 'Apps',
  extension: 'Extensions',
  program: 'Programs',
};

const ROUTE_NAME: Record<AppType, 'apps' | 'extensions' | 'programs'> = {
  android: 'apps',
  extension: 'extensions',
  program: 'programs',
};

export function renderCatalogView(
  type: AppType,
  apps: readonly StoreApp[],
  initial?: { category?: string; sort?: SortMode }
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'view view-catalog';

  const filteredByType = apps.filter((a) => a.type === type);
  const categories = ['All', ...new Set(filteredByType.map((a) => a.category))];

  let activeCategory =
    initial?.category && categories.includes(initial.category) ? initial.category : 'All';
  let sortMode: SortMode = initial?.sort === 'name' ? 'name' : 'newest';

  container.append(createMobileTopBar({ title: SECTION_TITLE[type] }));

  if (filteredByType.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card empty-state';
    empty.textContent = `No ${SECTION_TITLE[type].toLowerCase()} published yet.`;
    container.append(empty);
    return container;
  }

  const toolbar = document.createElement('div');
  toolbar.className = 'catalog-toolbar';

  const chipsWrap = document.createElement('div');
  chipsWrap.className = 'chip-row';
  chipsWrap.setAttribute('role', 'group');
  chipsWrap.setAttribute('aria-label', 'Filter by category');

  const sortGroup = document.createElement('div');
  sortGroup.className = 'segmented segmented--compact';
  sortGroup.setAttribute('role', 'group');
  sortGroup.setAttribute('aria-label', 'Sort apps');

  const grid = document.createElement('div');
  grid.className = 'cards-grid';

  const syncUrl = (): void => {
    replaceRouteHash({
      name: ROUTE_NAME[type],
      category: activeCategory,
      sort: sortMode,
    });
  };

  const renderList = (): void => {
    const visible = filteredByType
      .filter((a) => activeCategory === 'All' || a.category === activeCategory)
      .sort((a, b) => {
        if (sortMode === 'name') {
          return a.name.localeCompare(b.name);
        }
        const ta = a.latestRelease ? new Date(a.latestRelease.publishedAt).getTime() : -1;
        const tb = b.latestRelease ? new Date(b.latestRelease.publishedAt).getTime() : -1;
        return tb - ta;
      });

    if (visible.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'card empty-state';
      empty.textContent = 'No items match this category yet.';
      grid.replaceChildren(empty);
      return;
    }

    grid.replaceChildren(...visible.map((app) => createAppGridCard(app)));
  };

  const chipButtons: HTMLButtonElement[] = [];
  for (const cat of categories) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip-btn';
    chip.textContent = cat;
    chip.setAttribute('aria-pressed', String(cat === activeCategory));
    chip.addEventListener('click', () => {
      activeCategory = cat;
      for (const btn of chipButtons) {
        btn.setAttribute('aria-pressed', String(btn === chip));
      }
      syncUrl();
      renderList();
    });
    chipButtons.push(chip);
    chipsWrap.append(chip);
  }

  const sortOptions: readonly { value: SortMode; label: string }[] = [
    { value: 'newest', label: 'Newest' },
    { value: 'name', label: 'Name' },
  ];
  const sortButtons: HTMLButtonElement[] = [];

  for (const opt of sortOptions) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'segmented-btn';
    btn.textContent = opt.label;
    btn.setAttribute('aria-pressed', String(opt.value === sortMode));
    btn.addEventListener('click', () => {
      sortMode = opt.value;
      for (const b of sortButtons) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
      syncUrl();
      renderList();
    });
    sortButtons.push(btn);
    sortGroup.append(btn);
  }

  toolbar.append(chipsWrap, sortGroup);
  container.append(toolbar, grid);
  renderList();

  return container;
}
