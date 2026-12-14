export type Route =
  | { name: 'today' }
  | { name: 'apps' }
  | { name: 'extensions' }
  | { name: 'programs' }
  | { name: 'search' }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'app'; id: string };

export function parseHash(rawHash: string): Route {
  const hash = rawHash.replace(/^#\/?/, '').trim();
  if (!hash || hash === 'today') return { name: 'today' };
  if (hash === 'apps') return { name: 'apps' };
  if (hash === 'extensions') return { name: 'extensions' };
  if (hash === 'programs') return { name: 'programs' };
  if (hash === 'search') return { name: 'search' };
  if (hash === 'settings') return { name: 'settings' };
  if (hash === 'about') return { name: 'about' };
  if (hash.startsWith('app-')) {
    const id = decodeURIComponent(hash.slice(4)).trim();
    if (id) return { name: 'app', id };
  }
  return { name: 'today' };
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'today':
      return '#today';
    case 'apps':
      return '#apps';
    case 'extensions':
      return '#extensions';
    case 'programs':
      return '#programs';
    case 'search':
      return '#search';
    case 'settings':
      return '#settings';
    case 'about':
      return '#about';
    case 'app':
      return `#app-${encodeURIComponent(route.id)}`;
  }
}

export function navigate(route: Route): void {
  const target = routeToHash(route);
  if (window.location.hash !== target) {
    window.location.hash = target;
  } else {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
}

export function onRouteChange(listener: (route: Route) => void): () => void {
  const handle = (): void => {
    listener(parseHash(window.location.hash));
  };
  window.addEventListener('hashchange', handle);
  handle();
  return () => window.removeEventListener('hashchange', handle);
}
