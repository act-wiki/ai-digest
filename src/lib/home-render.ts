import {
  readHomeViewState,
  type ArrangeMode,
  type GroupBy,
  type GroupSets,
  type HomeViewState,
  type RailNode,
} from './home-state';

export function getCardGroupKey(el: HTMLAnchorElement, by: GroupBy): string {
  if (by === 'source') return el.dataset.sourceGroup || '其他';
  if (by === 'company') return el.dataset.companyGroup || '其他';
  return el.dataset.category || '';
}

export function cardMatchesFilter(el: HTMLAnchorElement, tokens: string[], tag: string): boolean {
  if (tag) {
    const tags = (el.dataset.tags || '').split('|').filter(Boolean);
    if (!tags.includes(tag)) return false;
  }
  if (tokens.length > 0) {
    const hay = el.dataset.search || '';
    for (const tk of tokens) {
      if (!hay.includes(tk)) return false;
    }
  }
  return true;
}

export function parseQueryTokens(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function setCardNum(el: HTMLAnchorElement, num: number): void {
  const numEl = el.querySelector<HTMLElement>('.art-num');
  if (numEl) numEl.textContent = String(num).padStart(2, '0');
}

export function layoutCardsDom(
  doc: Document,
  cardsEl: HTMLElement,
  timeCards: HTMLAnchorElement[],
  groupSets: GroupSets,
  state: Pick<HomeViewState, 'mode' | 'groupBy' | 'query' | 'tag'>
): { railNodes: RailNode[]; matchedCount: number; visibleCards: HTMLAnchorElement[] } {
  const tokens = parseQueryTokens(state.query);
  const frag = doc.createDocumentFragment();
  const railNodes: RailNode[] = [];
  const visibleCards: HTMLAnchorElement[] = [];

  for (const el of timeCards) {
    el.removeAttribute('id');
    el.hidden = false;
  }

  if (state.mode === 'time') {
    const yearCountMap = new Map<string, number>();
    let seq = 0;
    for (const el of timeCards) {
      const matched = cardMatchesFilter(el, tokens, state.tag);
      el.hidden = !matched;
      if (matched) {
        seq++;
        visibleCards.push(el);
        setCardNum(el, seq);
        const y = el.dataset.year;
        if (y && /^\d+$/.test(y)) {
          if (!yearCountMap.has(y)) el.id = `year-${y}`;
          yearCountMap.set(y, (yearCountMap.get(y) || 0) + 1);
        }
      }
      frag.appendChild(el);
    }
    for (const [y, count] of yearCountMap.entries()) {
      railNodes.push({ id: `year-${y}`, name: `${y}年`, count });
    }
  } else {
    const items = groupSets[state.groupBy] || [];
    items.forEach((item, idx) => {
      const group = timeCards.filter((el) => getCardGroupKey(el, state.groupBy) === item.name);
      if (!group.length) return;
      const matchedGroup = group.filter((el) => cardMatchesFilter(el, tokens, state.tag));
      const divider = doc.createElement('div');
      divider.className = 'group-divider';
      divider.id = `grp-${state.groupBy}-${idx}`;
      divider.dataset.groupName = item.name;
      divider.hidden = matchedGroup.length === 0;
      const h2 = doc.createElement('h2');
      h2.textContent = item.icon ? `${item.icon} ${item.name}` : item.name;
      const span = doc.createElement('span');
      span.textContent = `${matchedGroup.length}篇`;
      divider.appendChild(h2);
      divider.appendChild(span);
      frag.appendChild(divider);

      let groupSeq = 0;
      for (const el of group) {
        const matched = matchedGroup.includes(el);
        el.hidden = !matched;
        if (matched) {
          groupSeq++;
          visibleCards.push(el);
          setCardNum(el, groupSeq);
        }
        frag.appendChild(el);
      }
      if (matchedGroup.length > 0) {
        railNodes.push({
          id: `grp-${state.groupBy}-${idx}`,
          name: item.icon ? `${item.icon} ${item.name}` : item.name,
          count: matchedGroup.length,
        });
      }
    });
  }

  cardsEl.innerHTML = '';
  cardsEl.appendChild(frag);
  return { railNodes, matchedCount: visibleCards.length, visibleCards };
}

export function renderRailNodesDom(
  doc: Document,
  railEl: HTMLElement,
  mobileJumpEl: HTMLElement | null,
  nodes: RailNode[],
  matchedCount: number,
  totalCount: number
): void {
  const isFiltered = matchedCount !== totalCount;
  const totalText = isFiltered ? `筛选${matchedCount}/${totalCount}篇` : `合计${totalCount}篇`;

  doc.querySelectorAll<HTMLElement>('.mobile-total').forEach((el) => {
    el.textContent = totalText;
  });

  if (mobileJumpEl) {
    const mFrag = doc.createDocumentFragment();
    for (const n of nodes) {
      const a = doc.createElement('a');
      a.className = 'mjump-chip';
      a.href = `#${n.id}`;
      a.title = `${n.name}（${n.count}篇）`;
      const nameSpan = doc.createElement('span');
      nameSpan.textContent = n.name;
      const countSpan = doc.createElement('span');
      countSpan.className = 'mjump-count';
      countSpan.textContent = String(n.count);
      a.appendChild(nameSpan);
      a.appendChild(countSpan);
      mFrag.appendChild(a);
    }
    mobileJumpEl.innerHTML = '';
    mobileJumpEl.appendChild(mFrag);
    mobileJumpEl.scrollLeft = 0;
  }

  const rFrag = doc.createDocumentFragment();
  const totalDiv = doc.createElement('div');
  totalDiv.className = 'tnode total';
  totalDiv.textContent = totalText;
  rFrag.appendChild(totalDiv);

  for (const n of nodes) {
    const a = doc.createElement('a');
    a.className = 'tnode';
    a.href = `#${n.id}`;
    a.title = `${n.name}（${n.count}篇）`;
    const dot = doc.createElement('span');
    dot.className = 'dot';
    const nameSpan = doc.createElement('span');
    nameSpan.className = 'tnode-name';
    nameSpan.textContent = n.name;
    const countSpan = doc.createElement('span');
    countSpan.className = 'tnode-count';
    countSpan.textContent = `(${n.count})`;
    a.appendChild(dot);
    a.appendChild(nameSpan);
    a.appendChild(countSpan);
    rFrag.appendChild(a);
  }
  railEl.innerHTML = '';
  railEl.appendChild(rFrag);
}

export function syncHomeControlsDom(
  doc: Document,
  mode: ArrangeMode,
  groupBy: GroupBy,
  query: string,
  tag: string,
  matchedCount: number
): void {
  doc.querySelectorAll<HTMLElement>('.mode-toggle').forEach((wrap) => {
    wrap.dataset.mode = mode;
    wrap.querySelectorAll<HTMLButtonElement>('button[data-set-mode]').forEach((btn) => {
      const isActive = btn.dataset.setMode === mode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
      btn.tabIndex = isActive ? 0 : -1;
    });
  });

  const isSubOpen = mode === 'category';
  doc.querySelectorAll<HTMLElement>('.sub-toggle-wrap').forEach((wrap) => {
    wrap.dataset.open = String(isSubOpen);
    wrap.setAttribute('aria-hidden', String(!isSubOpen));
    wrap.querySelectorAll<HTMLButtonElement>('button[data-set-group]').forEach((btn) => {
      const isActive = btn.dataset.setGroup === groupBy;
      btn.tabIndex = isSubOpen && isActive ? 0 : -1;
    });
  });

  doc.querySelectorAll<HTMLElement>('.sub-toggle').forEach((wrap) => {
    wrap.dataset.group = groupBy;
    wrap.querySelectorAll<HTMLButtonElement>('button[data-set-group]').forEach((btn) => {
      const isActive = btn.dataset.setGroup === groupBy;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
  });

  const searchInput = doc.getElementById('home-search') as HTMLInputElement | null;
  if (searchInput && searchInput.value !== query) searchInput.value = query;
  const clearBtn = doc.getElementById('search-clear');
  if (clearBtn) clearBtn.hidden = query.length === 0;
  const kbdHint = doc.getElementById('search-kbd');
  if (kbdHint) kbdHint.hidden = query.length > 0;

  doc.querySelectorAll<HTMLButtonElement>('button[data-filter-tag]').forEach((btn) => {
    const active = Boolean(tag) && btn.dataset.filterTag === tag;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  const activeTagChip = doc.getElementById('active-tag-chip');
  const activeTagLabel = doc.getElementById('active-tag-label');
  if (activeTagChip && activeTagLabel) {
    if (tag) {
      const matchedBtn = doc.querySelector<HTMLButtonElement>(`button[data-filter-tag="${CSS.escape(tag)}"]`);
      const icon = matchedBtn?.dataset.tagIcon || '';
      activeTagLabel.textContent = icon ? `${icon} ${tag}` : tag;
      activeTagChip.hidden = false;
    } else {
      activeTagChip.hidden = true;
    }
  }

  const drawerToggle = doc.getElementById('tag-drawer-toggle');
  if (drawerToggle) drawerToggle.classList.toggle('has-active', Boolean(tag));

  const emptyEl = doc.getElementById('cards-empty');
  if (emptyEl) emptyEl.hidden = matchedCount > 0;
}

export function runFlipAnimation(
  cardsEl: HTMLElement,
  visibleCards: HTMLAnchorElement[],
  firstRects: Map<HTMLElement, DOMRect>,
  onDone: () => void
): number {
  const vh = window.innerHeight;
  const animated: { el: HTMLAnchorElement; delay: number }[] = [];
  let visibleIdx = 0;

  for (const el of visibleCards) {
    const first = firstRects.get(el);
    const last = el.getBoundingClientRect();
    const wasNear = Boolean(first && first.bottom >= -vh * 0.35 && first.top <= vh * 1.35);
    const isNear = last.bottom >= -vh * 0.35 && last.top <= vh * 1.35;
    if (!wasNear && !isNear) continue;

    const dx = first ? first.left - last.left : 0;
    const dy = first ? first.top - last.top : 0;
    if (first && Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;

    const farJump = !wasNear || Math.abs(dy) > vh * 1.15;
    const delay = Math.min(visibleIdx * 16, 150);
    visibleIdx++;

    el.classList.add('is-flipping');
    el.style.transition = 'none';
    if (farJump) {
      const clampedDy = (dy >= 0 ? 1 : -1) * Math.min(Math.abs(dy || 24), 54);
      el.style.transform = `translate3d(0, ${clampedDy}px, 0) scale(0.965)`;
      el.style.opacity = '0';
    } else {
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      el.style.opacity = '1';
    }
    animated.push({ el, delay });
  }

  if (!animated.length) {
    onDone();
    return 0;
  }

  cardsEl.getBoundingClientRect();
  requestAnimationFrame(() => {
    for (const { el, delay } of animated) {
      el.style.transition = `transform 520ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, opacity 360ms ease ${delay}ms`;
      el.style.transform = 'translate3d(0, 0, 0) scale(1)';
      el.style.opacity = '1';
    }
  });

  return window.setTimeout(() => {
    for (const { el } of animated) {
      el.style.transition = '';
      el.style.transform = '';
      el.style.opacity = '';
      el.classList.remove('is-flipping');
    }
    onDone();
  }, 740);
}

// 在 ClientRouter swap 之前对新首页文档预排分类/筛选状态，消除 ViewTransition 主角卡片动画与后退滚动落点错位。
export function prepareHomeDocumentBeforeSwap(doc: Document, toUrl: URL): void {
  const cardsEl = doc.getElementById('cards');
  const railEl = doc.getElementById('rail');
  if (!cardsEl || !railEl) return;

  const state = readHomeViewState(toUrl);
  if (state.mode === 'time' && !state.query && !state.tag) return;

  const rawGroups = cardsEl.getAttribute('data-groups');
  const groupSets: GroupSets = rawGroups ? JSON.parse(rawGroups) : { topic: [], source: [], company: [] };
  const totalCount = Number(railEl.getAttribute('data-total') || '0');
  const timeCards = Array.from(cardsEl.querySelectorAll<HTMLAnchorElement>('a.art[data-slug]'))
    .sort((a, b) => Number(a.dataset.order || 0) - Number(b.dataset.order || 0));

  const { railNodes, matchedCount } = layoutCardsDom(doc, cardsEl, timeCards, groupSets, state);
  const mobileJumpEl = doc.getElementById('mobile-jump');
  renderRailNodesDom(doc, railEl, mobileJumpEl, railNodes, matchedCount, totalCount);
  syncHomeControlsDom(doc, state.mode, state.groupBy, state.query, state.tag, matchedCount);
  cardsEl.dataset.prearranged = '1';
}
