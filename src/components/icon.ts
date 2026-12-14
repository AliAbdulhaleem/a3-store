import { createElement, type IconNode } from 'lucide';
import { assetUrl, type StoreApp } from '../data/catalog.ts';

export function lucideIcon(node: IconNode, size = 20, className = ''): SVGElement {
  return createElement(node, {
    width: size,
    height: size,
    'stroke-width': 2,
    'aria-hidden': 'true',
    class: className || undefined,
  });
}

export function createAppBadge(app: StoreApp, size: 'sm' | 'lg' = 'sm'): HTMLElement {
  if (app.icon) {
    const img = document.createElement('img');
    img.className = `app-icon-img app-badge--${size}`;
    img.src = assetUrl(app.icon);
    img.alt = `${app.name} icon`;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      const fallback = createMonogramBadge(app, size);
      img.replaceWith(fallback);
    });
    return img;
  }
  return createMonogramBadge(app, size);
}

function createMonogramBadge(app: StoreApp, size: 'sm' | 'lg'): HTMLElement {
  const badge = document.createElement('div');
  badge.className = `app-badge app-badge--${app.type} app-badge--${size}`;
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = app.name.trim().charAt(0).toUpperCase() || 'A';
  return badge;
}
