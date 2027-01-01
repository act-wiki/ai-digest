import { bindScrollSpy } from './scrollspy';
import {
  persistHomeSession,
  readHomeViewState,
  syncHomeUrlState,
  type ArrangeMode,
  type GroupBy,
  type GroupSets,
} from './home-state';
import {
  layoutCardsDom,
  renderRailNodesDom,
  runFlipAnimation,
  syncHomeControlsDom,
} from './home-render';

let cleanupSpy: (() => void) | undefined;
let cleanupMobileSpy: (() => void) | undefined;
let cleanupPage: (() => void) | undefined;

function bindRailFade(railScroll: HTMLElement | null): () => void {
  if (!railScroll) return () => {};
  const update = () => {
    const canTop = railScroll.scrollTop > 6;
    const canBottom = railScroll.scrollTop + railScroll.clientHeight < railScroll.scrollHeight - 6;
    railScroll.classList.toggle('can-scroll-top', canTop);
    railScroll.classList.toggle('can-scroll-bottom', canBottom);
  };
  update();
  railScroll.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  return () => {
    railScroll.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
  };
}

function handleTablistArrowKey(ev: KeyboardEvent): boolean {
  if (!(ev.target instanceof HTMLButtonElement)) return false;
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return false;
  const tablist = ev.target.closest<HTMLElement>('[role="tablist"]');
  if (!tablist) return false;
  const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  const idx = tabs.indexOf(ev.target);
  if (idx === -1 || tabs.length < 2) return false;
  ev.preventDefault();
  let nextIdx = idx;
  if (ev.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
  else if (ev.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
  else if (ev.key === 'Home') nextIdx = 0;
  else if (ev.key === 'End') nextIdx = tabs.length - 1;
  tabs[nextIdx].click();
  tabs[nextIdx].focus();
  return true;
}

function toggleTagDrawer(forceOpen?: boolean): void {
  const wrap = document.getElementById('tag-drawer-wrap');
  const btn = document.getElementById('tag-drawer-toggle');
  if (!wrap || !btn) return;
  const next = forceOpen ?? wrap.dataset.open !== 'true';
  wrap.dataset.open = String(next);
  wrap.setAttribute('aria-hidden', String(!next));
  btn.setAttribute('aria-expanded', String(next));
}

export function initHomeController(): void {
  const cardsEl = document.getElementById('cards');
  const railEl = document.getElementById('rail');
  if (!cardsEl || !railEl || cardsEl.dataset.homeInit === '1') return;
  cardsEl.dataset.homeInit = '1';

  destroyHomeController();

  const railScroll = document.querySelector<HTMLElement>('.rail-scroll');
  const mobileJumpEl = document.getElementById('mobile-jump');
  let cleanupFade = bindRailFade(railScroll);

  const rebindSpies = () => {
    cleanupSpy?.();
    cleanupMobileSpy?.();
    cleanupSpy = bindScrollSpy('#rail', 'active', railScroll);
    cleanupMobileSpy = bindScrollSpy('#mobile-jump', 'active', mobileJumpEl);
  };

  const rawGroups = cardsEl.getAttribute('data-groups');
  const groupSets: GroupSets = rawGroups ? JSON.parse(rawGroups) : { topic: [], source: [], company: [] };
  const totalCount = Number(railEl.getAttribute('data-total') || '0');
  const timeCards = Array.from(cardsEl.querySelectorAll<HTMLAnchorElement>('a.art[data-slug]'))
    .sort((a, b) => Number(a.dataset.order || 0) - Number(b.dataset.order || 0));

  const initial = readHomeViewState();
  let mode: ArrangeMode = initial.mode;
  let groupBy: GroupBy = initial.groupBy;
  let query = initial.query;
  let tag = initial.tag;
  let flipTimer = 0;
  let railSwapTimer = 0;

  const applyView = (withFlip: boolean, animateRail: boolean) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doFlip = Boolean(withFlip && !reduced);
    const firstRects = new Map<HTMLElement, DOMRect>();

    if (doFlip) {
      window.clearTimeout(flipTimer);
      for (const el of timeCards) {
        el.style.transition = '';
        el.style.transform = '';
        el.style.opacity = '';
        el.classList.remove('is-flipping');
        if (!el.hidden) firstRects.set(el, el.getBoundingClientRect());
      }
    }

    const { railNodes, matchedCount, visibleCards } = layoutCardsDom(
      document,
      cardsEl,
      timeCards,
      groupSets,
      { mode, groupBy, query, tag }
    );
    syncHomeControlsDom(document, mode, groupBy, query, tag, matchedCount);

    const paintRail = () => {
      renderRailNodesDom(document, railEl, mobileJumpEl, railNodes, matchedCount, totalCount);
      if (railScroll) railScroll.scrollTop = 0;
      cleanupFade();
      cleanupFade = bindRailFade(railScroll);
      rebindSpies();
    };

    window.clearTimeout(railSwapTimer);
    if (!animateRail || reduced) {
      railEl.classList.remove('swapping');
      paintRail();
    } else {
      railEl.classList.add('swapping');
      railSwapTimer = window.setTimeout(() => {
        paintRail();
        requestAnimationFrame(() => railEl.classList.remove('swapping'));
      }, 130);
    }

    if (doFlip) {
      flipTimer = runFlipAnimation(cardsEl, visibleCards, firstRects, rebindSpies);
    }
  };

  const commitState = (
    next: Partial<{ mode: ArrangeMode; groupBy: GroupBy; query: string; tag: string }>,
    withFlip: boolean,
    animateRail: boolean
  ) => {
    const nextMode = next.mode ?? mode;
    const nextGroup = next.groupBy ?? groupBy;
    const nextQuery = next.query ?? query;
    const nextTag = next.tag ?? tag;
    if (nextMode === mode && nextGroup === groupBy && nextQuery === query && nextTag === tag) return;
    mode = nextMode;
    groupBy = nextGroup;
    query = nextQuery;
    tag = nextTag;
    persistHomeSession(mode, groupBy);
    syncHomeUrlState({ mode, groupBy, query, tag });
    applyView(withFlip, animateRail);
  };

  const onClick = (ev: Event) => {
    if (!(ev.target instanceof Element)) return;
    const modeBtn = ev.target.closest<HTMLButtonElement>('button[data-set-mode]');
    if (modeBtn) {
      commitState({ mode: modeBtn.dataset.setMode === 'category' ? 'category' : 'time' }, true, true);
      return;
    }
    const groupBtn = ev.target.closest<HTMLButtonElement>('button[data-set-group]');
    if (groupBtn) {
      const raw = groupBtn.dataset.setGroup;
      const nextGroup: GroupBy = raw === 'source' || raw === 'company' ? raw : 'topic';
      commitState({ mode: 'category', groupBy: nextGroup }, true, true);
      return;
    }
    if (ev.target.closest('#tag-drawer-toggle')) {
      toggleTagDrawer();
      return;
    }
    const tagBtn = ev.target.closest<HTMLButtonElement>('button[data-filter-tag]');
    if (tagBtn) {
      const clicked = tagBtn.dataset.filterTag || '';
      commitState({ tag: clicked === tag ? '' : clicked }, true, false);
      return;
    }
    if (ev.target.closest('#active-tag-clear')) {
      commitState({ tag: '' }, true, false);
      return;
    }
    if (ev.target.closest('#search-clear')) {
      commitState({ query: '' }, false, false);
      document.getElementById('home-search')?.focus();
      return;
    }
    if (ev.target.closest('#filter-reset')) {
      commitState({ query: '', tag: '' }, true, false);
    }
  };

  const onInput = (ev: Event) => {
    if (ev.target instanceof HTMLInputElement && ev.target.id === 'home-search') {
      commitState({ query: ev.target.value }, false, false);
    }
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (handleTablistArrowKey(ev)) return;
    const searchEl = document.getElementById('home-search') as HTMLInputElement | null;
    if (ev.key === '/' && searchEl && document.activeElement !== searchEl) {
      const tagName = (document.activeElement as HTMLElement | null)?.tagName;
      if (tagName !== 'INPUT' && tagName !== 'TEXTAREA' && !(document.activeElement as HTMLElement | null)?.isContentEditable) {
        ev.preventDefault();
        searchEl.focus();
        searchEl.select();
      }
      return;
    }
    if (ev.key === 'Escape' && searchEl && document.activeElement === searchEl) {
      if (searchEl.value) {
        ev.preventDefault();
        commitState({ query: '' }, false, false);
      } else {
        searchEl.blur();
      }
    }
  };

  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('keydown', onKeyDown);

  persistHomeSession(mode, groupBy);
  syncHomeUrlState({ mode, groupBy, query, tag });

  // 若 astro:before-swap 已完成预排，则跳过重复 DOM 重建，仅绑定高亮与锚点定位
  if (cardsEl.dataset.prearranged === '1') {
    delete cardsEl.dataset.prearranged;
    rebindSpies();
  } else if (mode === 'category' || query || tag) {
    applyView(false, false);
  } else {
    syncHomeControlsDom(document, 'time', groupBy, '', '', totalCount);
    rebindSpies();
  }

  if (initial.catJump) {
    const divider = Array.from(document.querySelectorAll<HTMLElement>('.group-divider')).find(
      (el) => el.dataset.groupName === initial.catJump
    );
    if (divider) requestAnimationFrame(() => divider.scrollIntoView({ behavior: 'instant' }));
  } else if (mode === 'category' && initial.initialHash.startsWith(`#grp-${groupBy}-`)) {
    const target = document.getElementById(initial.initialHash.slice(1));
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' }));
  }

  cleanupPage = () => {
    window.clearTimeout(flipTimer);
    window.clearTimeout(railSwapTimer);
    cleanupFade();
    document.removeEventListener('click', onClick);
    document.removeEventListener('input', onInput);
    document.removeEventListener('keydown', onKeyDown);
  };
}

export function destroyHomeController(): void {
  cleanupPage?.();
  cleanupPage = undefined;
  cleanupSpy?.();
  cleanupSpy = undefined;
  cleanupMobileSpy?.();
  cleanupMobileSpy = undefined;
}
