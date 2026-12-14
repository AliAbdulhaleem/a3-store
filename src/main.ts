import './styles/tokens.css';
import './styles/app.css';
import { fetchCatalog, type StoreApp } from './data/catalog.ts';
import { onRouteChange, type Route } from './router.ts';
import { runWithViewTransition } from './motion.ts';
import { initThemeAndLogo } from './theme.ts';
import { initPwa } from './pwa.ts';
import { createNavigationChrome } from './components/chrome.ts';
import { renderTodayView } from './views/today.ts';
import { renderCatalogView } from './views/catalog.ts';
import { renderSearchView } from './views/search.ts';
import { renderDetailView } from './views/detail.ts';
import { renderSettingsView } from './views/settings.ts';
import { renderAboutView } from './views/about.ts';

function createFooter(): HTMLElement {
  const footer = document.createElement('footer');
  footer.className = 'store-footer';

  const note = document.createElement('span');
  note.textContent = 'A³ Store · Personal app store · No tracking, no ads';

  const link = document.createElement('a');
  link.className = 'footer-link';
  link.href = '#about';
  link.textContent = 'About & Privacy';

  footer.append(note, link);
  return footer;
}

function createSkeletonView(): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'skeleton-stack';
  wrap.setAttribute('aria-busy', 'true');
  wrap.setAttribute('aria-label', 'Loading store catalog');

  const hero = document.createElement('div');
  hero.className = 'skeleton-box skeleton-hero';
  const row = document.createElement('div');
  row.className = 'skeleton-grid';
  const b1 = document.createElement('div');
  b1.className = 'skeleton-box skeleton-tile';
  const b2 = document.createElement('div');
  b2.className = 'skeleton-box skeleton-tile';
  row.append(b1, b2);
  const list = document.createElement('div');
  list.className = 'skeleton-box skeleton-list';

  wrap.append(hero, row, list);
  return wrap;
}

function createErrorView(message: string, onRetry: () => void): HTMLElement {
  const card = document.createElement('section');
  card.className = 'card empty-state';

  const title = document.createElement('h2');
  title.className = 'card-title';
  title.textContent = 'Unable to load catalog';

  const copy = document.createElement('p');
  copy.className = 'card-copy';
  copy.textContent = message;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pill-action-btn';
  btn.textContent = 'Retry';
  btn.addEventListener('click', onRetry);

  card.append(title, copy, btn);
  return card;
}

function updateDocumentTitle(route: Route, apps: readonly StoreApp[]): void {
  switch (route.name) {
    case 'today':
      document.title = 'A³ Store';
      break;
    case 'apps':
      document.title = 'Apps — A³ Store';
      break;
    case 'extensions':
      document.title = 'Extensions — A³ Store';
      break;
    case 'programs':
      document.title = 'Programs — A³ Store';
      break;
    case 'search':
      document.title = route.query?.trim()
        ? `Search: ${route.query.trim()} — A³ Store`
        : 'Search — A³ Store';
      break;
    case 'settings':
      document.title = 'Settings — A³ Store';
      break;
    case 'about':
      document.title = 'About & Privacy — A³ Store';
      break;
    case 'app': {
      const matched = apps.find((a) => a.id === route.id);
      document.title = matched ? `${matched.name} — A³ Store` : 'Not Found — A³ Store';
      break;
    }
  }
}

function mountApp(): void {
  const root = document.getElementById('app');
  if (!root) return;

  const shell = document.createElement('div');
  shell.className = 'app-shell';

  const main = document.createElement('main');
  const chrome = createNavigationChrome();

  initThemeAndLogo(() => {
    chrome.syncThemeButtons();
  });
  initPwa();

  window.addEventListener('a3:theme-changed', () => {
    chrome.syncThemeButtons();
  });

  shell.append(chrome.sidebar, main, chrome.dock);
  root.replaceChildren(shell);

  let apps: StoreApp[] = [];
  let repository = 'AliAbdulhaleem/a3-store';
  let loadState: 'loading' | 'ready' | 'error' = 'loading';
  let errorMessage = '';
  let currentRoute: Route = { name: 'today' };
  let lastRouteKey = '';
  let cleanupCurrentView = (): void => {};

  const renderCurrentRoute = (useTransition = false): void => {
    const route = currentRoute;
    updateDocumentTitle(route, apps);

    const swapContent = (node: HTMLElement, activeAppType?: 'android' | 'extension' | 'program'): void => {
      cleanupCurrentView();
      cleanupCurrentView = (): void => {};

      const apply = (): void => {
        main.replaceChildren(node, createFooter());
        chrome.updateActive(route, activeAppType);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      };

      if (useTransition) {
        runWithViewTransition(apply);
      } else {
        apply();
      }
    };

    if (route.name === 'settings') {
      const handle = renderSettingsView(() => chrome.syncThemeButtons());
      swapContent(handle.element);
      cleanupCurrentView = handle.cleanup;
      return;
    }

    if (route.name === 'about') {
      swapContent(renderAboutView());
      return;
    }

    if (loadState === 'loading') {
      swapContent(createSkeletonView());
      return;
    }

    if (loadState === 'error') {
      swapContent(createErrorView(errorMessage, loadCatalog));
      return;
    }

    let view: HTMLElement;
    let activeAppType: 'android' | 'extension' | 'program' | undefined;

    switch (route.name) {
      case 'today': {
        const handle = renderTodayView(apps);
        view = handle.element;
        swapContent(view);
        cleanupCurrentView = handle.cleanup;
        return;
      }
      case 'apps':
        view = renderCatalogView('android', apps, {
          category: route.category,
          sort: route.sort,
        });
        break;
      case 'extensions':
        view = renderCatalogView('extension', apps, {
          category: route.category,
          sort: route.sort,
        });
        break;
      case 'programs':
        view = renderCatalogView('program', apps, {
          category: route.category,
          sort: route.sort,
        });
        break;
      case 'search':
        view = renderSearchView(apps, route.query ?? '');
        break;
      case 'app': {
        const matched = apps.find((a) => a.id === route.id);
        activeAppType = matched?.type;
        view = renderDetailView(route.id, apps, repository);
        break;
      }
    }

    swapContent(view, activeAppType);
  };

  const loadCatalog = async (): Promise<void> => {
    loadState = 'loading';
    renderCurrentRoute(false);
    try {
      const data = await fetchCatalog();
      apps = data.apps;
      if (data.repository) {
        repository = data.repository;
      }
      loadState = 'ready';
    } catch (err) {
      loadState = 'error';
      errorMessage = err instanceof Error ? err.message : 'Unknown error';
    }
    renderCurrentRoute(false);
  };

  window.addEventListener('online', () => {
    if (loadState === 'error') {
      void loadCatalog();
    }
  });

  onRouteChange((route) => {
    const routeKey = JSON.stringify(route);
    const shouldAnimate = lastRouteKey !== '' && lastRouteKey !== routeKey && loadState === 'ready';
    lastRouteKey = routeKey;
    currentRoute = route;
    renderCurrentRoute(shouldAnimate);
  });

  void loadCatalog();
}

mountApp();
