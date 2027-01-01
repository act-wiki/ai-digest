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

export interface RailNode {
  id: string;
  name: string;
  count: number;
}

export interface HomeViewState {
  mode: ArrangeMode;
  groupBy: GroupBy;
  query: string;
  tag: string;
  catJump: string;
  initialHash: string;
}

const MODE_STORAGE_KEY = 'agd-home-mode';
const GROUP_STORAGE_KEY = 'agd-home-group';

export function readHomeViewState(targetUrl?: URL): HomeViewState {
  const url = targetUrl ?? new URL(window.location.href);
  const viewParam = url.searchParams.get('view');
  const query = (url.searchParams.get('q') ?? '').trim();
  const tag = (url.searchParams.get('tag') ?? '').trim();
  const catJump = (url.searchParams.get('cat') ?? '').trim();
  const hash = url.hash || '';
  const grpMatch = hash.match(/^#grp-(topic|source|company)-\d+$/);

  if (catJump) {
    return { mode: 'category', groupBy: 'topic', query, tag, catJump, initialHash: hash };
  }
  if (viewParam === 'topic' || viewParam === 'source' || viewParam === 'company') {
    return { mode: 'category', groupBy: viewParam, query, tag, catJump: '', initialHash: hash };
  }
  if (viewParam === 'time') {
    return { mode: 'time', groupBy: 'topic', query, tag, catJump: '', initialHash: hash };
  }
  if (grpMatch) {
    return { mode: 'category', groupBy: grpMatch[1] as GroupBy, query, tag, catJump: '', initialHash: hash };
  }
  if (/^#year-\d+$/.test(hash)) {
    return { mode: 'time', groupBy: 'topic', query, tag, catJump: '', initialHash: hash };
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
  return { mode: savedMode, groupBy: savedGroup, query, tag, catJump: '', initialHash: hash };
}

export function persistHomeSession(mode: ArrangeMode, groupBy: GroupBy): void {
  try {
    sessionStorage.setItem(MODE_STORAGE_KEY, mode);
    sessionStorage.setItem(GROUP_STORAGE_KEY, groupBy);
  } catch {
    // ignore
  }
}

export function syncHomeUrlState(state: Pick<HomeViewState, 'mode' | 'groupBy' | 'query' | 'tag'>): void {
  try {
    const url = new URL(window.location.href);
    if (state.mode === 'category') {
      url.searchParams.set('view', state.groupBy);
      if (url.hash && !url.hash.startsWith(`#grp-${state.groupBy}-`)) url.hash = '';
    } else {
      url.searchParams.delete('view');
      if (url.hash && url.hash.startsWith('#grp-')) url.hash = '';
    }
    url.searchParams.delete('cat');

    const q = state.query.trim();
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');

    if (state.tag) url.searchParams.set('tag', state.tag);
    else url.searchParams.delete('tag');

    const nextHref = `${url.pathname}${url.search}${url.hash}`;
    const curHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextHref !== curHref) {
      window.history.replaceState(window.history.state, '', nextHref);
    }
  } catch {
    // ignore
  }
}
