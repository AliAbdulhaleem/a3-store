import Fuse from 'fuse.js';
import { Search, X } from 'lucide';
import type { AppType, StoreApp } from '../data/catalog.ts';
import { replaceRouteHash } from '../router.ts';
import { createAppGridCard } from '../components/appCard.ts';
import { createMobileTopBar } from '../components/chrome.ts';
import { lucideIcon } from '../components/icon.ts';

type TypeFilter = 'all' | AppType;

export function renderSearchView(
  apps: readonly StoreApp[],
  initialQuery = ''
): HTMLElement {
  const container = document.createElement('div');
  container.className = 'view view-search';

  container.append(createMobileTopBar({ title: 'Search' }));

  const searchBar = document.createElement('div');
  searchBar.className = 'search-bar';
  searchBar.append(lucideIcon(Search, 18, 'search-bar-icon'));

  const input = document.createElement('input');
  input.type = 'search';
  input.className = 'search-input';
  input.placeholder = 'Search apps, extensions, and programs';
  input.setAttribute('aria-label', 'Search apps, extensions, and programs');
  input.value = initialQuery;

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'icon-btn search-clear';
  clearBtn.setAttribute('aria-label', 'Clear search');
  clearBtn.hidden = initialQuery.trim().length === 0;
  clearBtn.append(lucideIcon(X, 18));

  searchBar.append(input, clearBtn);

  // Quick type filter chips
  let activeType: TypeFilter = 'all';
  const filterRow = document.createElement('div');
  filterRow.className = 'chip-row search-filters';
  filterRow.setAttribute('role', 'group');
  filterRow.setAttribute('aria-label', 'Filter search by type');

  const filterOptions: readonly { value: TypeFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'android', label: 'Apps' },
    { value: 'extension', label: 'Extensions' },
    { value: 'program', label: 'Programs' },
  ];

  const filterButtons: HTMLButtonElement[] = [];

  const fuse = new Fuse(apps, {
    keys: [
      { name: 'name', weight: 0.45 },
      { name: 'tagline', weight: 0.25 },
      { name: 'category', weight: 0.15 },
      { name: 'description', weight: 0.1 },
      { name: 'platforms', weight: 0.05 },
    ],
    threshold: 0.38,
    ignoreLocation: true,
    minMatchCharLength: 1,
  });

  const statusLine = document.createElement('p');
  statusLine.className = 'search-status';

  const results = document.createElement('div');
  results.className = 'cards-grid';

  const updateResults = (): void => {
    const rawQuery = input.value;
    const query = rawQuery.trim();
    clearBtn.hidden = rawQuery.length === 0;

    if (apps.length === 0) {
      statusLine.textContent = '';
      const empty = document.createElement('div');
      empty.className = 'card empty-state';
      empty.textContent = 'No apps published in the catalog yet.';
      results.replaceChildren(empty);
      return;
    }

    const baseMatches = query ? fuse.search(query).map((r) => r.item) : [...apps];
    const matched =
      activeType === 'all'
        ? baseMatches
        : baseMatches.filter((app) => app.type === activeType);

    if (query) {
      statusLine.textContent = `${matched.length} ${matched.length === 1 ? 'result' : 'results'} for "${query}"`;
    } else {
      statusLine.textContent = `${matched.length} ${matched.length === 1 ? 'item' : 'items'} available`;
    }

    if (matched.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'card empty-state';
      empty.textContent = query
        ? `No results for "${query}".`
        : 'No matching items in this category.';
      results.replaceChildren(empty);
      return;
    }

    results.replaceChildren(...matched.map((app) => createAppGridCard(app)));
  };

  for (const opt of filterOptions) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip-btn';
    chip.textContent = opt.label;
    chip.setAttribute('aria-pressed', String(opt.value === activeType));
    chip.addEventListener('click', () => {
      activeType = opt.value;
      for (const b of filterButtons) {
        b.setAttribute('aria-pressed', String(b === chip));
      }
      updateResults();
    });
    filterButtons.push(chip);
    filterRow.append(chip);
  }

  input.addEventListener('input', () => {
    replaceRouteHash({ name: 'search', query: input.value });
    updateResults();
  });

  clearBtn.addEventListener('click', () => {
    input.value = '';
    replaceRouteHash({ name: 'search' });
    updateResults();
    input.focus();
  });

  container.append(searchBar, filterRow, statusLine, results);
  updateResults();

  window.requestAnimationFrame(() => {
    input.focus({ preventScroll: true });
    if (input.value) {
      input.setSelectionRange(input.value.length, input.value.length);
    }
  });

  return container;
}
