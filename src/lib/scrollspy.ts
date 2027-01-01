// 渐进增强滚动高亮：
// 支持原生 CSS `scroll-target-group: auto` + `:target-current`（Chrome/Edge 140+）时交由浏览器 CSS 引擎控制高亮，
// 不额外添加 `.active` 以避免双高亮；仅在传入的 scrollContainer 实际溢出时将当前项微调滚入可视安全区。
// 不支持原生特性时（Safari/Firefox 等）回退到 rAF 节流监听并同步 `.active` 与容器滚动跟随。
export function bindScrollSpy(
  containerSelector: string,
  activeClass = 'active',
  scrollContainer?: HTMLElement | null
): () => void {
  if (typeof window === 'undefined') return () => {};
  const nativeSupported = typeof CSS !== 'undefined' && Boolean(CSS.supports?.('scroll-target-group', 'auto'));
  if (nativeSupported && !scrollContainer) {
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

  const ensureVisible = (link: HTMLAnchorElement) => {
    if (!scrollContainer) return;
    const isHorizontal = scrollContainer.scrollWidth > scrollContainer.clientWidth + 4;
    const isVertical = scrollContainer.scrollHeight > scrollContainer.clientHeight + 4;
    if (!isHorizontal && !isVertical) return;

    const cRect = scrollContainer.getBoundingClientRect();
    const lRect = link.getBoundingClientRect();
    const pad = 28;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';

    if (isVertical) {
      if (lRect.top < cRect.top + pad) {
        scrollContainer.scrollTo({
          top: scrollContainer.scrollTop + (lRect.top - cRect.top - pad),
          behavior,
        });
      } else if (lRect.bottom > cRect.bottom - pad) {
        scrollContainer.scrollTo({
          top: scrollContainer.scrollTop + (lRect.bottom - cRect.bottom + pad),
          behavior,
        });
      }
    }

    if (isHorizontal) {
      if (lRect.left < cRect.left + pad) {
        scrollContainer.scrollTo({
          left: scrollContainer.scrollLeft + (lRect.left - cRect.left - pad),
          behavior,
        });
      } else if (lRect.right > cRect.right - pad) {
        scrollContainer.scrollTo({
          left: scrollContainer.scrollLeft + (lRect.right - cRect.right + pad),
          behavior,
        });
      }
    }
  };

  const setActive = (next: HTMLAnchorElement | null) => {
    if (next === current) return;
    if (!nativeSupported) {
      current?.classList.remove(activeClass);
      next?.classList.add(activeClass);
    }
    current = next;
    if (next) ensureVisible(next);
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
