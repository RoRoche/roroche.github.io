const MOBILE_GALLERY_QUERY = '(max-width: 1100px)';

function getActiveIndex(track, cards) {
  const left = track.scrollLeft;
  let closestIndex = 0;
  let minDistance = Number.POSITIVE_INFINITY;
  cards.forEach((card, index) => {
    const distance = Math.abs(card.offsetLeft - left);
    if (distance < minDistance) {
      minDistance = distance;
      closestIndex = index;
    }
  });
  return closestIndex;
}

function setupGallery(gallery) {
  const track = gallery.querySelector('[data-article-track]');
  const controls = gallery.querySelector('[data-article-controls]');
  const progress = gallery.querySelector('[data-article-progress]');
  const dots = gallery.querySelector('[data-article-dots]');
  if (!track || !controls || !progress || !dots) return;

  const cards = Array.from(track.querySelectorAll('.article-card'));
  if (cards.length < 2) return;

  const dotButtons = cards.map((_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'article-gallery-dot';
    button.setAttribute('aria-label', `Go to article ${index + 1}`);
    button.addEventListener('click', () => {
      cards[index].scrollIntoView({
        block: 'nearest',
        inline: 'start',
        behavior: 'smooth',
      });
    });
    dots.append(button);
    return button;
  });

  const mediaQuery = window.matchMedia(MOBILE_GALLERY_QUERY);
  const update = () => {
    const enabled = mediaQuery.matches;
    controls.hidden = !enabled;
    if (!enabled) return;

    const activeIndex = getActiveIndex(track, cards);
    progress.textContent = `${activeIndex + 1} / ${cards.length}`;
    dotButtons.forEach((button, index) => {
      const active = index === activeIndex;
      button.toggleAttribute('aria-current', active);
    });
  };

  track.addEventListener('scroll', update, { passive: true });
  mediaQuery.addEventListener('change', update);
  window.addEventListener('resize', update);
  update();
}

export function initializeArticleGallery() {
  document
    .querySelectorAll('[data-article-gallery]')
    .forEach((gallery) => setupGallery(gallery));
}
