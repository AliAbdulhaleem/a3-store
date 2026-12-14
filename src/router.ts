export type Route =
  | { name: 'today' }
  | { name: 'apps'; category?: string; sort?: 'newest' | 'name' }
  | { name: 'extensions'; category?: string; sort?: 'newest' | 'name' }
  | { name: 'programs'; category?: string; sort?: 'newest' | 'name' }
  | { name: 'search'; query?: string }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'app'; id: string };

export function parseHash(rawHash: string): Route {
  const cleaned = rawHash.replace(/^#\/?/, '').trim();
  const qIndex = cleaned.indexOf('?');
  const pathPart = (qIndex >= 0 ? cleaned.slice(0, qIndex) : cleaned).trim();
  const params = new URLSearchParams(qIndex >= 0 ? cleaned.slice(qIndex + 1) : '');

  if (!pathPart || pathPart === 'today') return { name: 'today' };

  if (pathPart === 'apps' || pathPart === 'extensions' || pathPart === 'programs') {
    const category = params.get('category')?.trim() || undefined;
    const rawSort = params.get('sort');
    const sort = rawSort === 'name' || rawSort === 'newest' ? rawSort : undefined;
    return { name: pathPart, category, sort };
  }

  if (pathPart === 'search') {
    const query = params.get('q') ?? undefined;
    return { name: 'search', query };
  }

  if (pathPart === 'settings') return { name: 'settings' };
  if (pathPart === 'about') return { name: 'about' };

  if (pathPart.startsWith('app-')) {
    try {
      const id = decodeURIComponent(pathPart.slice(4)).trim();
      if (id) return { name: 'app', id };
    } catch {
      return { name: 'today' };
    }
  }

  return { name: 'today' };
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'today':
      return '#today';
    case 'apps':
    case 'extensions':
    case 'programs': {
      const params = new URLSearchParams();
      if (route.category && route.category !== 'All') {
        params.set('category', route.category);
      }
      if (route.sort && route.sort !== 'newest') {
        params.set('sort', route.sort);
      }
      const qs = params.toString();
      return qs ? `#${route.name}?${qs}` : `#${route.name}`;
    }
    case 'search': {
      const q = route.query?.trim();
      if (q) {
        const params = new URLSearchParams();
        params.set('q', q);
        return `#search?${params.toString()}`;
      }
      return '#search';
    }
    case 'settings':
      return '#settings';
    case 'about':
      return '#about';
    case 'app':
      return `#app-${encodeURIComponent(route.id)}`;
  }
}

export function replaceRouteHash(route: Route): void {
  const nextHash = routeToHash(route);
  if (window.location.hash !== nextHash) {
    history.replaceState(null, '', nextHash);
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
