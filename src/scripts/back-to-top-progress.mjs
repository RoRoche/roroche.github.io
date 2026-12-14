export function initializeBackToTopProgress(document = window.document) {
  const backToTop = document.querySelector('.back-to-top');

  if (!(backToTop instanceof HTMLElement)) return;

  const updateScrollProgress = () => {
    const root = document.documentElement;
    const maxScrollable = root.scrollHeight - window.innerHeight;
    const progress =
      maxScrollable > 0 ? Math.min(window.scrollY / maxScrollable, 1) : 0;
    backToTop.style.setProperty('--scroll-progress', progress.toFixed(4));
  };

  let isTicking = false;
  const requestUpdate = () => {
    if (isTicking) return;
    isTicking = true;
    window.requestAnimationFrame(() => {
      updateScrollProgress();
      isTicking = false;
    });
  };

  updateScrollProgress();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
}
