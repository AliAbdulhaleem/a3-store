import { createElement, type IconNode } from 'lucide';
import type { StoreApp } from '../data/sample.ts';

export function lucideIcon(node: IconNode, size = 20, className = ''): SVGElement {
  const el = createElement(node, {
    width: size,
    height: size,
    'stroke-width': 2,
    'aria-hidden': 'true',
    class: className || undefined,
  });
  return el;
}

export function createAppBadge(app: StoreApp, size: 'sm' | 'lg' = 'sm'): HTMLElement {
  const badge = document.createElement('div');
  badge.className = `app-badge app-badge--${app.type} app-badge--${size}`;
  badge.setAttribute('aria-hidden', 'true');
  badge.textContent = app.name.trim().charAt(0).toUpperCase() || 'A';
  return badge;
}
