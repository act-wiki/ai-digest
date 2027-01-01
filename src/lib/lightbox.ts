// 文章配图与一图流回顾全屏灯箱控制器（支持键盘聚焦、焦点锁定与深色 SVG 反相标记）。

const ZOOMABLE_SELECTOR = '.prose img, .article-overview img';

interface LightboxElements {
  overlay: HTMLElement;
  lbImg: HTMLImageElement;
  lbCap: HTMLElement;
  closeBtn: HTMLButtonElement;
}

function enhanceZoomableImages(): void {
  document.querySelectorAll<HTMLImageElement>(ZOOMABLE_SELECTOR).forEach((img) => {
    if (!img.hasAttribute('tabindex')) img.tabIndex = 0;
    if (!img.hasAttribute('role')) img.setAttribute('role', 'button');
    if (!img.hasAttribute('aria-label')) {
      const alt = img.alt?.trim();
      img.setAttribute('aria-label', alt ? `放大查看图片：${alt}` : '放大查看图片');
    }
  });
}

function isSvgSource(src: string): boolean {
  return /\.svg(?:$|[?&])/i.test(src) || /[?&]f=svg(?:$|&)/i.test(src) || /\.svg%3F/i.test(src);
}

function createLightboxController(els: LightboxElements) {
  let closeTimer = 0;
  let isOpen = false;
  let returnFocusEl: HTMLElement | null = null;

  const unlockScroll = () => {
    document.documentElement.style.overflow = '';
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    els.overlay.classList.remove('open');
    unlockScroll();
    const target = returnFocusEl;
    returnFocusEl = null;
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      if (!isOpen) {
        els.overlay.hidden = true;
        els.lbImg.removeAttribute('src');
        if (target && document.contains(target)) {
          target.focus({ preventScroll: true });
        }
      }
    }, 220);
  };

  const open = (sourceImg: HTMLImageElement) => {
    const src = sourceImg.currentSrc || sourceImg.src;
    if (!src) return;
    window.clearTimeout(closeTimer);
    returnFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : sourceImg;
    isOpen = true;
    els.lbImg.classList.toggle('is-svg', isSvgSource(src));
    els.lbImg.src = src;
    els.lbImg.alt = sourceImg.alt || '';
    const caption = sourceImg.alt?.trim() || '';
    els.lbCap.textContent = caption;
    els.lbCap.hidden = !caption;
    els.overlay.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        els.overlay.classList.add('open');
        els.closeBtn.focus({ preventScroll: true });
      });
    });
  };

  const destroy = () => {
    window.clearTimeout(closeTimer);
    unlockScroll();
  };

  return { open, close, destroy, getIsOpen: () => isOpen };
}

export function bindLightbox(): () => void {
  const overlay = document.getElementById('img-lightbox');
  const lbImg = document.getElementById('lightbox-img') as HTMLImageElement | null;
  const lbCap = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close') as HTMLButtonElement | null;
  if (!overlay || !lbImg || !lbCap || !closeBtn) return () => {};

  enhanceZoomableImages();
  const ctrl = createLightboxController({ overlay, lbImg, lbCap, closeBtn });

  const onDocClick = (ev: Event) => {
    const zoomImg = ev.target instanceof Element ? ev.target.closest<HTMLImageElement>(ZOOMABLE_SELECTOR) : null;
    if (zoomImg) {
      ev.preventDefault();
      ctrl.open(zoomImg);
    }
  };

  const onOverlayClick = (ev: Event) => {
    const t = ev.target;
    if (
      t === overlay ||
      t === lbImg ||
      t === closeBtn ||
      (t instanceof Element && t.classList.contains('lightbox-figure'))
    ) {
      ctrl.close();
    }
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (ctrl.getIsOpen()) {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ctrl.close();
      } else if (ev.key === 'Tab') {
        ev.preventDefault();
        closeBtn.focus();
      }
      return;
    }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target instanceof HTMLImageElement) {
      if (ev.target.matches(ZOOMABLE_SELECTOR)) {
        ev.preventDefault();
        ctrl.open(ev.target);
      }
    }
  };

  document.addEventListener('click', onDocClick);
  overlay.addEventListener('click', onOverlayClick);
  document.addEventListener('keydown', onKeyDown);

  return () => {
    ctrl.destroy();
    document.removeEventListener('click', onDocClick);
    overlay.removeEventListener('click', onOverlayClick);
    document.removeEventListener('keydown', onKeyDown);
  };
}
