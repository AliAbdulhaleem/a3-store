import './styles/tokens.css';
import './styles/app.css';
import { SAMPLE_APPS } from './data/sample.ts';
import { onRouteChange, type Route } from './router.ts';
import { initThemeAndLogo } from './theme.ts';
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

  window.addEventListener('a3:theme-changed', () => {
    chrome.syncThemeButtons();
  });

  shell.append(chrome.sidebar, main, chrome.dock);
  root.replaceChildren(shell);

  const renderRoute = (route: Route): void => {
    let view: HTMLElement;
    let activeAppType: 'android' | 'extension' | 'program' | undefined;

    switch (route.name) {
      case 'today':
        view = renderTodayView(SAMPLE_APPS);
        break;
      case 'apps':
        view = renderCatalogView('android', SAMPLE_APPS);
        break;
      case 'extensions':
        view = renderCatalogView('extension', SAMPLE_APPS);
        break;
      case 'programs':
        view = renderCatalogView('program', SAMPLE_APPS);
        break;
      case 'search':
        view = renderSearchView(SAMPLE_APPS);
        break;
      case 'settings':
        view = renderSettingsView(() => chrome.syncThemeButtons());
        break;
      case 'about':
        view = renderAboutView();
        break;
      case 'app': {
        const matched = SAMPLE_APPS.find((a) => a.id === route.id);
        activeAppType = matched?.type;
        view = renderDetailView(route.id, SAMPLE_APPS);
        break;
      }
    }

    main.replaceChildren(view, createFooter());
    chrome.updateActive(route, activeAppType);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  onRouteChange(renderRoute);
}

mountApp();
