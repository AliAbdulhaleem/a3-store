import { Search, X } from 'lucide';
import type { StoreApp } from '../data/catalog.ts';
import { createAppGridCard } from '../components/appCard.ts';
import { createMobileTopBar } from '../components/chrome.ts';
import { lucideIcon } from '../components/icon.ts';

export function renderSearchView(apps: readonly StoreApp[]): HTMLElement {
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

  const clearBtn = document.createElement('button');
  clearBtn.type = 'button';
  clearBtn.className = 'icon-btn search-clear';
  clearBtn.setAttribute('aria-label', 'Clear search');
  clearBtn.hidden = true;
  clearBtn.append(lucideIcon(X, 18));

  searchBar.append(input, clearBtn);

  const results = document.createElement('div');
  results.className = 'cards-grid';

  const updateResults = (): void => {
    const query = input.value.trim().toLowerCase();
    clearBtn.hidden = query.length === 0;

    if (apps.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'card empty-state';
      empty.textContent = 'No apps published in the catalog yet.';
      results.replaceChildren(empty);
      return;
    }

    const matched = query
      ? apps.filter((app) =>
          [app.name, app.tagline, app.description, app.category, ...app.platforms]
            .join(' ')
            .toLowerCase()
            .includes(query)
        )
      : apps;

    if (matched.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'card empty-state';
      empty.textContent = `No results for "${input.value.trim()}".`;
      results.replaceChildren(empty);
      return;
    }

    results.replaceChildren(...matched.map((app) => createAppGridCard(app)));
  };

  input.addEventListener('input', updateResults);
  clearBtn.addEventListener('click', () => {
    input.value = '';
    updateResults();
    input.focus();
  });

  container.append(searchBar, results);
  updateResults();

  window.requestAnimationFrame(() => {
    input.focus({ preventScroll: true });
  });

  return container;
}
