export interface ScrollSpyOptions {
  /** 强制使用 JS 驱动，便于在需要与正文元素同步联动时保证同一帧精确响应。 */
  forceJs?: boolean;
  /** 高亮项切换时触发，与 `.active` 类变更在同一帧同步执行。 */
  onChange?: (active: HTMLAnchorElement | null) => void;
}

// 渐进增强滚动高亮：
// 默认在支持原生 CSS `scroll-target-group: auto` + `:target-current`（Chrome/Edge 140+）时交由浏览器 CSS 引擎处理；
// 不支持时（Safari/Firefox 等）或显式指定 `forceJs`（需与页面卡片联动）时，使用基于有序锚点位置的 rAF 节流监听。
export function bindScrollSpy(
  containerSelector: string,
  activeClass = 'active',
  options?: ScrollSpyOptions
): () => void {
  if (typeof window === 'undefined') return () => {};
  if (!options?.forceJs && typeof CSS !== 'undefined' && CSS.supports?.('scroll-target-group', 'auto')) {
    return () => {};
  }

  const container = document.querySelector<HTMLElement>(containerSelector);
  if (!container) return () => {};

  const items: { link: HTMLAnchorElement; target: HTMLElement }[] = [];
  for (const link of container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    const raw = link.getAttribute('href')?.slice(1);
    if (!raw) continue;
    let id = raw;
    try {
      id = decodeURIComponent(raw);
    } catch {
      // 保留原始片段
    }
    const target = document.getElementById(id);
    if (target) items.push({ link, target });
  }
  if (!items.length) return () => {};

  let current: HTMLAnchorElement | null = null;
  let rafId = 0;

  const setActive = (next: HTMLAnchorElement | null) => {
    if (next === current) return;
    current?.classList.remove(activeClass);
    next?.classList.add(activeClass);
    current = next;
    options?.onChange?.(next);
  };

  const update = () => {
    rafId = 0;
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight;
    if (scrollY <= 4) {
      setActive(items[0].link);
      return;
    }
    if (window.innerHeight + scrollY >= docHeight - 4) {
      setActive(items[items.length - 1].link);
      return;
    }

    const triggerLine = Math.min(Math.max(window.innerHeight * 0.25, 80), 220);
    let active = items[0].link;
    for (const item of items) {
      if (item.target.getBoundingClientRect().top <= triggerLine) {
        active = item.link;
      } else {
        break;
      }
    }
    setActive(active);
  };

  const schedule = () => {
    if (!rafId) rafId = window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
}
