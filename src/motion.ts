const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

type ViewTransitionLike = {
  ready?: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionLike;
};

let pendingTransitionAppId: string | null = null;
let activeTransition: ViewTransitionLike | null = null;

export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function setPendingTransitionApp(appId: string | null, sourceEl?: HTMLElement | null): void {
  clearPendingTransitionNames();
  pendingTransitionAppId = appId;
  if (appId && sourceEl && !prefersReducedMotion()) {
    sourceEl.style.viewTransitionName = 'a3-app-expand';
  }
}

export function consumePendingTransitionApp(): string | null {
  return pendingTransitionAppId;
}

export function clearPendingTransitionNames(): void {
  pendingTransitionAppId = null;
  document.querySelectorAll<HTMLElement>('[data-vt-active]').forEach((el) => {
    el.removeAttribute('data-vt-active');
    el.style.viewTransitionName = '';
  });
  document.querySelectorAll<HTMLElement>('.hero-card, .app-row, .store-card').forEach((el) => {
    if (el.style.viewTransitionName) {
      el.style.viewTransitionName = '';
    }
  });
}

export function runWithViewTransition(updateDom: () => void): void {
  const doc = document as ViewTransitionDocument;
  if (prefersReducedMotion() || typeof doc.startViewTransition !== 'function') {
    activeTransition?.skipTransition?.();
    activeTransition = null;
    updateDom();
    clearPendingTransitionNames();
    return;
  }

  if (activeTransition) {
    activeTransition.skipTransition?.();
    activeTransition = null;
  }

  const transition = doc.startViewTransition(() => {
    updateDom();
  });
  activeTransition = transition;

  transition.ready?.catch(() => {});
  transition.finished
    .catch(() => {})
    .finally(() => {
      if (activeTransition === transition) {
        activeTransition = null;
      }
      clearPendingTransitionNames();
    });
}

export function attachHeroParallax(hero: HTMLElement): () => void {
  if (prefersReducedMotion()) {
    return () => {};
  }

  const indigo = hero.querySelector<HTMLElement>('.hero-ribbon--indigo');
  const coral = hero.querySelector<HTMLElement>('.hero-ribbon--coral');
  if (!indigo || !coral) return () => {};

  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let scrollYOffset = Math.min(window.scrollY, 260);
  let rafId = 0;

  const commit = (): void => {
    rafId = 0;
    const dx = targetX - currentX;
    const dy = targetY - currentY;
    const settled = Math.abs(dx) < 0.005 && Math.abs(dy) < 0.005;

    if (settled) {
      currentX = targetX;
      currentY = targetY;
    } else {
      currentX += dx * 0.18;
      currentY += dy * 0.18;
    }

    const ix = currentX * 12;
    const iy = currentY * 10 + scrollYOffset * -0.06;
    const cx = currentX * -16;
    const cy = currentY * -12 + scrollYOffset * 0.08;
    indigo.style.transform = `translate3d(${ix.toFixed(1)}px, ${iy.toFixed(1)}px, 0)`;
    coral.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;

    if (!settled) {
      rafId = window.requestAnimationFrame(commit);
    }
  };

  const schedule = (): void => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(commit);
    }
  };

  const onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    const rect = hero.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    schedule();
  };

  const onPointerLeave = (): void => {
    targetX = 0;
    targetY = 0;
    schedule();
  };

  const onScroll = (): void => {
    scrollYOffset = Math.min(window.scrollY, 260);
    schedule();
  };

  hero.addEventListener('pointermove', onPointerMove, { passive: true });
  hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    hero.removeEventListener('pointermove', onPointerMove);
    hero.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('scroll', onScroll);
  };
}
