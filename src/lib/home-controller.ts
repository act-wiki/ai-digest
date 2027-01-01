import { bindScrollSpy } from './scrollspy';

export interface GroupMeta {
  name: string;
  icon: string;
  count: number;
}

export type ArrangeMode = 'time' | 'category';
export type GroupBy = 'topic' | 'source' | 'company';

export interface GroupSets {
  topic: GroupMeta[];
  source: GroupMeta[];
  company: GroupMeta[];
}

interface RailNode {
  id: string;
  name: string;
  count: number;
}

const MODE_STORAGE_KEY = 'agd-home-mode';
const GROUP_STORAGE_KEY = 'agd-home-group';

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

function readInitialState(): { mode: ArrangeMode; groupBy: GroupBy; initialHash: string } {
  const url = new URL(window.location.href);
  const viewParam = url.searchParams.get('view');
  const hash = url.hash || '';
  const grpMatch = hash.match(/^#grp-(topic|source|company)-\d+$/);

  if (viewParam === 'topic' || viewParam === 'source' || viewParam === 'company') {
    return { mode: 'category', groupBy: viewParam, initialHash: hash };
  }
  if (viewParam === 'time') {
    return { mode: 'time', groupBy: 'topic', initialHash: hash };
  }
  if (grpMatch) {
    return { mode: 'category', groupBy: grpMatch[1] as GroupBy, initialHash: hash };
  }
  if (/^#year-\d+$/.test(hash)) {
    return { mode: 'time', groupBy: 'topic', initialHash: hash };
  }

  let savedMode: ArrangeMode = 'time';
  let savedGroup: GroupBy = 'topic';
  try {
    if (sessionStorage.getItem(MODE_STORAGE_KEY) === 'category') savedMode = 'category';
    const rawGroup = sessionStorage.getItem(GROUP_STORAGE_KEY);
    if (rawGroup === 'source' || rawGroup === 'company' || rawGroup === 'topic') savedGroup = rawGroup;
  } catch {
    // ignore
  }
  return { mode: savedMode, groupBy: savedGroup, initialHash: hash };
}

function syncUrlState(nextMode: ArrangeMode, nextGroup: GroupBy): void {
  try {
    const url = new URL(window.location.href);
    if (nextMode === 'category') {
      url.searchParams.set('view', nextGroup);
      if (url.hash && !url.hash.startsWith(`#grp-${nextGroup}-`)) {
        url.hash = '';
      }
    } else {
      url.searchParams.delete('view');
      if (url.hash && url.hash.startsWith('#grp-')) {
        url.hash = '';
      }
    }
    const nextHref = `${url.pathname}${url.search}${url.hash}`;
    const curHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextHref !== curHref) {
      window.history.replaceState(window.history.state, '', nextHref);
    }
  } catch {
    // ignore
  }
}

export function initHomeController(): void {
  const cardsEl = document.getElementById('cards');
  const railEl = document.getElementById('rail');
  if (!cardsEl || !railEl) return;
  if (cardsEl.dataset.homeInit === '1') return;
  cardsEl.dataset.homeInit = '1';

  cleanupPage?.();
  cleanupSpy?.();
  cleanupMobileSpy?.();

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
  const groupSets: GroupSets = rawGroups
    ? JSON.parse(rawGroups)
    : { topic: [], source: [], company: [] };
  const totalCount = Number(railEl.getAttribute('data-total') || '0');

  // 保存初始按年份排序的真实卡片节点列表，FLIP 直接复用原 DOM 节点
  const timeCards = Array.from(cardsEl.querySelectorAll<HTMLAnchorElement>('a.art[data-slug]'))
    .sort((a, b) => Number(a.dataset.order || 0) - Number(b.dataset.order || 0));

  const yearNodes: RailNode[] = (() => {
    const counts = new Map<string, number>();
    for (const el of timeCards) {
      const y = el.dataset.year;
      if (y && /^\d+$/.test(y)) counts.set(y, (counts.get(y) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([y, count]) => ({
      id: `year-${y}`,
      name: `${y}年`,
      count,
    }));
  })();

  const buildGroupNodes = (by: GroupBy): RailNode[] =>
    groupSets[by].map((item, idx) => ({
      id: `grp-${by}-${idx}`,
      name: item.icon ? `${item.icon} ${item.name}` : item.name,
      count: item.count,
    }));

  const getCardGroupKey = (el: HTMLAnchorElement, by: GroupBy): string => {
    if (by === 'source') return el.dataset.sourceGroup || '其他';
    if (by === 'company') return el.dataset.companyGroup || '其他';
    return el.dataset.category || '';
  };

  let mode: ArrangeMode = 'time';
  let groupBy: GroupBy = 'topic';
  let flipTimer = 0;
  let railSwapTimer = 0;

  const syncToggleUi = (nextMode: ArrangeMode, nextGroup: GroupBy) => {
    document.querySelectorAll<HTMLElement>('.mode-toggle').forEach((wrap) => {
      wrap.dataset.mode = nextMode;
      wrap.querySelectorAll<HTMLButtonElement>('button[data-set-mode]').forEach((btn) => {
        const isActive = btn.dataset.setMode === nextMode;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
        btn.tabIndex = isActive ? 0 : -1;
      });
    });

    const isSubOpen = nextMode === 'category';
    document.querySelectorAll<HTMLElement>('.sub-toggle-wrap').forEach((wrap) => {
      wrap.dataset.open = String(isSubOpen);
      wrap.setAttribute('aria-hidden', String(!isSubOpen));
      wrap.querySelectorAll<HTMLButtonElement>('button[data-set-group]').forEach((btn) => {
        const isActive = btn.dataset.setGroup === nextGroup;
        btn.tabIndex = isSubOpen && isActive ? 0 : -1;
      });
    });

    document.querySelectorAll<HTMLElement>('.sub-toggle').forEach((wrap) => {
      wrap.dataset.group = nextGroup;
      wrap.querySelectorAll<HTMLButtonElement>('button[data-set-group]').forEach((btn) => {
        const isActive = btn.dataset.setGroup === nextGroup;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
    });
  };

  const renderMobileJump = (nodes: RailNode[]) => {
    if (!mobileJumpEl) return;
    const frag = document.createDocumentFragment();
    nodes.forEach((n) => {
      const a = document.createElement('a');
      a.className = 'mjump-chip';
      a.href = `#${n.id}`;
      a.title = `${n.name}（${n.count}篇）`;
      const nameSpan = document.createElement('span');
      nameSpan.textContent = n.name;
      const countSpan = document.createElement('span');
      countSpan.className = 'mjump-count';
      countSpan.textContent = String(n.count);
      a.appendChild(nameSpan);
      a.appendChild(countSpan);
      frag.appendChild(a);
    });
    mobileJumpEl.innerHTML = '';
    mobileJumpEl.appendChild(frag);
    mobileJumpEl.scrollLeft = 0;
  };

  const renderRail = (nodes: RailNode[], animate: boolean) => {
    renderMobileJump(nodes);
    const paint = () => {
      const frag = document.createDocumentFragment();
      const totalDiv = document.createElement('div');
      totalDiv.className = 'tnode total';
      totalDiv.textContent = `合计${totalCount}篇`;
      frag.appendChild(totalDiv);

      nodes.forEach((n) => {
        const a = document.createElement('a');
        a.className = 'tnode';
        a.href = `#${n.id}`;
        a.title = `${n.name}（${n.count}篇）`;
        const dot = document.createElement('span');
        dot.className = 'dot';
        const nameSpan = document.createElement('span');
        nameSpan.className = 'tnode-name';
        nameSpan.textContent = n.name;
        const countSpan = document.createElement('span');
        countSpan.className = 'tnode-count';
        countSpan.textContent = `(${n.count})`;
        a.appendChild(dot);
        a.appendChild(nameSpan);
        a.appendChild(countSpan);
        frag.appendChild(a);
      });

      railEl.innerHTML = '';
      railEl.appendChild(frag);
      if (railScroll) railScroll.scrollTop = 0;
      cleanupFade();
      cleanupFade = bindRailFade(railScroll);
      rebindSpies();
    };

    clearTimeout(railSwapTimer);
    if (!animate) {
      railEl.classList.remove('swapping');
      paint();
      return;
    }
    railEl.classList.add('swapping');
    railSwapTimer = window.setTimeout(() => {
      paint();
      requestAnimationFrame(() => railEl.classList.remove('swapping'));
    }, 130);
  };

  const applyMode = (targetMode: ArrangeMode, targetGroup: GroupBy, withFlip: boolean) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = Boolean(withFlip && !reduced);
    const vh = window.innerHeight;

    // 1. FIRST：记录切换前各卡片视口位置
    const firstRects = new Map<HTMLElement, DOMRect>();
    if (animate) {
      clearTimeout(flipTimer);
      for (const el of timeCards) {
        el.style.transition = '';
        el.style.transform = '';
        el.style.opacity = '';
        el.classList.remove('is-flipping');
        firstRects.set(el, el.getBoundingClientRect());
      }
    }

    // 2. LAST：重排卡片并按需插入/移除分类分隔标，同时按当前展示顺序更新右上角水印编号
    const frag = document.createDocumentFragment();
    const setCardNum = (el: HTMLAnchorElement, num: number) => {
      const numEl = el.querySelector<HTMLElement>('.art-num');
      if (numEl) numEl.textContent = String(num).padStart(2, '0');
    };
    for (const el of timeCards) el.removeAttribute('id');

    if (targetMode === 'time') {
      const seenYears = new Set<string>();
      timeCards.forEach((el, idx) => {
        const y = el.dataset.year;
        if (y && /^\d+$/.test(y) && !seenYears.has(y)) {
          seenYears.add(y);
          el.id = `year-${y}`;
        }
        setCardNum(el, idx + 1);
        frag.appendChild(el);
      });
    } else {
      const items = groupSets[targetGroup];
      items.forEach((item, idx) => {
        const group = timeCards.filter((el) => getCardGroupKey(el, targetGroup) === item.name);
        if (!group.length) return;
        const divider = document.createElement('div');
        divider.className = 'group-divider';
        divider.id = `grp-${targetGroup}-${idx}`;
        const h2 = document.createElement('h2');
        h2.textContent = item.icon ? `${item.icon} ${item.name}` : item.name;
        const span = document.createElement('span');
        span.textContent = `${group.length} 篇`;
        divider.appendChild(h2);
        divider.appendChild(span);
        frag.appendChild(divider);
        group.forEach((el, groupIdx) => {
          setCardNum(el, groupIdx + 1);
          frag.appendChild(el);
        });
      });
    }

    cardsEl.innerHTML = '';
    cardsEl.appendChild(frag);
    renderRail(targetMode === 'time' ? yearNodes : buildGroupNodes(targetGroup), animate);

    // 3. INVERT & PLAY：仅对视口及相邻区域卡片执行硬件加速 FLIP 重排
    if (!animate) return;

    const animated: { el: HTMLAnchorElement; delay: number }[] = [];
    let visibleIdx = 0;

    for (const el of timeCards) {
      const first = firstRects.get(el);
      const last = el.getBoundingClientRect();
      const wasNear = Boolean(first && first.bottom >= -vh * 0.35 && first.top <= vh * 1.35);
      const isNear = last.bottom >= -vh * 0.35 && last.top <= vh * 1.35;
      if (!wasNear && !isNear) continue;

      const dx = first ? first.left - last.left : 0;
      const dy = first ? first.top - last.top : 0;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;

      const farJump = !wasNear || Math.abs(dy) > vh * 1.15;
      const delay = Math.min(visibleIdx * 16, 150);
      visibleIdx++;

      el.classList.add('is-flipping');
      el.style.transition = 'none';
      if (farJump) {
        const clampedDy = (dy >= 0 ? 1 : -1) * Math.min(Math.abs(dy), 54);
        el.style.transform = `translate3d(0, ${clampedDy}px, 0) scale(0.965)`;
        el.style.opacity = '0';
      } else {
        el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        el.style.opacity = '1';
      }
      animated.push({ el, delay });
    }

    cardsEl.getBoundingClientRect();

    requestAnimationFrame(() => {
      for (const { el, delay } of animated) {
        el.style.transition = `transform 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, opacity 360ms ease ${delay}ms`;
        el.style.transform = 'translate3d(0, 0, 0) scale(1)';
        el.style.opacity = '1';
      }
    });

    flipTimer = window.setTimeout(() => {
      for (const { el } of animated) {
        el.style.transition = '';
        el.style.transform = '';
        el.style.opacity = '';
        el.classList.remove('is-flipping');
      }
      rebindSpies();
    }, 740);
  };

  const setArrange = (nextMode: ArrangeMode, nextGroup: GroupBy, withFlip: boolean) => {
    if (nextMode === mode && nextGroup === groupBy) return;
    mode = nextMode;
    groupBy = nextGroup;
    syncToggleUi(mode, groupBy);
    try {
      sessionStorage.setItem(MODE_STORAGE_KEY, mode);
      sessionStorage.setItem(GROUP_STORAGE_KEY, groupBy);
    } catch {
      // ignore
    }
    syncUrlState(mode, groupBy);
    applyMode(mode, groupBy, withFlip);
  };

  const onClick = (ev: Event) => {
    if (!(ev.target instanceof Element)) return;
    const modeBtn = ev.target.closest<HTMLButtonElement>('button[data-set-mode]');
    if (modeBtn) {
      const nextMode: ArrangeMode = modeBtn.dataset.setMode === 'category' ? 'category' : 'time';
      setArrange(nextMode, groupBy, true);
      return;
    }
    const groupBtn = ev.target.closest<HTMLButtonElement>('button[data-set-group]');
    if (groupBtn) {
      const raw = groupBtn.dataset.setGroup;
      const nextGroup: GroupBy = raw === 'source' || raw === 'company' ? raw : 'topic';
      setArrange('category', nextGroup, true);
    }
  };

  // ARIA tablist 左右方向键 / Home / End 切换支持
  const onKeyDown = (ev: KeyboardEvent) => {
    if (!(ev.target instanceof HTMLButtonElement)) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return;
    const tablist = ev.target.closest<HTMLElement>('[role="tablist"]');
    if (!tablist) return;
    const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const idx = tabs.indexOf(ev.target);
    if (idx === -1 || tabs.length < 2) return;
    ev.preventDefault();
    let nextIdx = idx;
    if (ev.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (ev.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (ev.key === 'Home') nextIdx = 0;
    else if (ev.key === 'End') nextIdx = tabs.length - 1;
    const targetTab = tabs[nextIdx];
    targetTab.click();
    targetTab.focus();
  };

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKeyDown);

  const initial = readInitialState();
  mode = initial.mode;
  groupBy = initial.groupBy;
  try {
    sessionStorage.setItem(MODE_STORAGE_KEY, mode);
    sessionStorage.setItem(GROUP_STORAGE_KEY, groupBy);
  } catch {
    // ignore
  }

  if (mode === 'category') {
    syncToggleUi('category', groupBy);
    syncUrlState('category', groupBy);
    applyMode('category', groupBy, false);
    if (initial.initialHash.startsWith(`#grp-${groupBy}-`)) {
      const target = document.getElementById(initial.initialHash.slice(1));
      if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' }));
    }
  } else {
    syncToggleUi('time', groupBy);
    renderMobileJump(yearNodes);
    rebindSpies();
  }

  cleanupPage = () => {
    clearTimeout(flipTimer);
    clearTimeout(railSwapTimer);
    cleanupFade();
    document.removeEventListener('click', onClick);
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
