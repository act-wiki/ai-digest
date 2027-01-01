import { bindScrollSpy } from './scrollspy';

let cleanupSpy: (() => void) | undefined;
let cleanupProgress: (() => void) | undefined;
let cleanupLightbox: (() => void) | undefined;
let cleanupMobileToc: (() => void) | undefined;

function bindLightbox(): () => void {
  const overlay = document.getElementById('img-lightbox');
  const lbImg = document.getElementById('lightbox-img') as HTMLImageElement | null;
  const lbCap = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close') as HTMLButtonElement | null;
  if (!overlay || !lbImg || !lbCap || !closeBtn) return () => {};

  // 为正文图片和一图流回顾补齐键盘可聚焦语义，方便无鼠标用户放大预览
  const zoomableImgs = Array.from(
    document.querySelectorAll<HTMLImageElement>('.prose img, .article-overview img')
  );
  zoomableImgs.forEach((img) => {
    if (!img.hasAttribute('tabindex')) img.tabIndex = 0;
    if (!img.hasAttribute('role')) img.setAttribute('role', 'button');
    if (!img.hasAttribute('aria-label')) {
      const alt = img.alt?.trim();
      img.setAttribute('aria-label', alt ? `放大查看图片：${alt}` : '放大查看图片');
    }
  });

  let closeTimer = 0;
  let isOpen = false;
  let returnFocusEl: HTMLElement | null = null;

  const unlockScroll = () => {
    document.documentElement.style.overflow = '';
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    overlay.classList.remove('open');
    unlockScroll();
    const target = returnFocusEl;
    returnFocusEl = null;
    clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      if (!isOpen) {
        overlay.hidden = true;
        lbImg.removeAttribute('src');
        if (target && document.contains(target)) {
          target.focus({ preventScroll: true });
        }
      }
    }, 220);
  };

  const open = (sourceImg: HTMLImageElement) => {
    const src = sourceImg.currentSrc || sourceImg.src;
    if (!src) return;
    clearTimeout(closeTimer);
    returnFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : sourceImg;
    isOpen = true;
    const isSvg = /\.svg(?:$|[?&])/i.test(src) || /[?&]f=svg(?:$|&)/i.test(src) || /\.svg%3F/i.test(src);
    lbImg.classList.toggle('is-svg', isSvg);
    lbImg.src = src;
    lbImg.alt = sourceImg.alt || '';
    if (sourceImg.alt?.trim()) {
      lbCap.textContent = sourceImg.alt.trim();
      lbCap.hidden = false;
    } else {
      lbCap.textContent = '';
      lbCap.hidden = true;
    }
    overlay.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.classList.add('open');
        closeBtn.focus({ preventScroll: true });
      });
    });
  };

  const onDocClick = (ev: Event) => {
    const target = ev.target;
    if (!(target instanceof Element)) return;
    const zoomImg = target.closest<HTMLImageElement>('.prose img, .article-overview img');
    if (zoomImg) {
      ev.preventDefault();
      open(zoomImg);
    }
  };

  const onOverlayClick = (ev: Event) => {
    const target = ev.target;
    if (
      target === overlay ||
      target === lbImg ||
      target === closeBtn ||
      (target instanceof Element && target.classList.contains('lightbox-figure'))
    ) {
      close();
    }
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (isOpen) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        close();
        return;
      }
      // 模态打开时将 Tab 焦点锁定在关闭按钮内，避免焦点穿透到背后页面
      if (ev.key === 'Tab') {
        ev.preventDefault();
        closeBtn.focus();
      }
      return;
    }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target instanceof HTMLImageElement) {
      if (ev.target.matches('.prose img, .article-overview img')) {
        ev.preventDefault();
        open(ev.target);
      }
    }
  };

  document.addEventListener('click', onDocClick);
  overlay.addEventListener('click', onOverlayClick);
  document.addEventListener('keydown', onKeyDown);

  return () => {
    clearTimeout(closeTimer);
    unlockScroll();
    document.removeEventListener('click', onDocClick);
    overlay.removeEventListener('click', onOverlayClick);
    document.removeEventListener('keydown', onKeyDown);
  };
}

function bindReadProgress(): () => void {
  const bar = document.getElementById('read-progress');
  if (!bar) return () => {};
  if (typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'scroll()')) {
    return () => {};
  }
  let rafId = 0;
  const paint = () => {
    rafId = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
    bar.style.transform = `scaleX(${ratio})`;
  };
  const schedule = () => {
    if (!rafId) rafId = window.requestAnimationFrame(paint);
  };
  paint();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  };
}

function bindMobileToc(): () => void {
  const mobileToc = document.querySelector<HTMLDetailsElement>('.toc-mobile');
  if (!mobileToc) return () => {};
  const onClick = (ev: Event) => {
    if (ev.target instanceof Element && ev.target.closest('a[href^="#"]')) {
      mobileToc.open = false;
    }
  };
  mobileToc.addEventListener('click', onClick);
  return () => mobileToc.removeEventListener('click', onClick);
}

export function initArticleInteractions(): void {
  destroyArticleInteractions();
  cleanupSpy = bindScrollSpy('.toc nav');
  cleanupProgress = bindReadProgress();
  cleanupLightbox = bindLightbox();
  cleanupMobileToc = bindMobileToc();
}

export function destroyArticleInteractions(): void {
  cleanupSpy?.();
  cleanupSpy = undefined;
  cleanupProgress?.();
  cleanupProgress = undefined;
  cleanupLightbox?.();
  cleanupLightbox = undefined;
  cleanupMobileToc?.();
  cleanupMobileToc = undefined;
}
