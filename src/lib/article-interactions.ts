import { bindScrollSpy } from './scrollspy';
import { bindLightbox } from './lightbox';

let cleanupSpy: (() => void) | undefined;
let cleanupProgress: (() => void) | undefined;
let cleanupLightbox: (() => void) | undefined;
let cleanupMobileToc: (() => void) | undefined;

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
  const articleEl = document.querySelector<HTMLElement>('article.article');
  if (!articleEl || articleEl.dataset.articleInit === '1') return;
  articleEl.dataset.articleInit = '1';

  destroyArticleInteractions();
  articleEl.dataset.articleInit = '1';
  const tocContainer = document.querySelector<HTMLElement>('.toc');
  cleanupSpy = bindScrollSpy('.toc nav', 'active', tocContainer);
  cleanupProgress = bindReadProgress();
  cleanupLightbox = bindLightbox();
  cleanupMobileToc = bindMobileToc();
}

export function destroyArticleInteractions(): void {
  const articleEl = document.querySelector<HTMLElement>('article.article');
  if (articleEl) delete articleEl.dataset.articleInit;
  cleanupSpy?.();
  cleanupSpy = undefined;
  cleanupProgress?.();
  cleanupProgress = undefined;
  cleanupLightbox?.();
  cleanupLightbox = undefined;
  cleanupMobileToc?.();
  cleanupMobileToc = undefined;
}
