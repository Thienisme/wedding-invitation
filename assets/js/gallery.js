/** Album ảnh và lightbox (dùng <dialog> gốc: có sẵn khóa focus và phím Escape). */
import { config } from './config.js';
import { $, el } from './utils.js';

const SWIPE_DISTANCE = 45;

export function initGallery() {
  const grid = $('#gallery-grid');
  if (!grid) return;

  const photos = config.gallery;
  const dialog = $('#lightbox');
  const image = $('#lightbox-image');
  const count = $('#lightbox-count');
  let current = 0;

  function show(index) {
    current = (index + photos.length) % photos.length;
    const { src, alt } = photos[current];
    Object.assign(image, { src, alt });
    count.textContent = `${current + 1} / ${photos.length}`;
    // Nạp sẵn hai ảnh kề để chuyển ảnh không bị chờ.
    for (const step of [1, -1]) new Image().src = photos[(current + step + photos.length) % photos.length].src;
  }

  grid.append(...photos.map(({ src, alt, width, height }, index) => {
    const button = el('button', { className: 'gallery__button', type: 'button', 'aria-label': `Phóng to: ${alt}` },
      el('img', { loading: 'lazy', decoding: 'async', width, height, alt: '', src }));
    button.addEventListener('click', () => {
      show(index);
      dialog.showModal();
      document.body.classList.add('is-locked');
    });
    const item = el('li', { className: 'gallery__item' }, button);
    item.style.setProperty('--r', (width / height).toFixed(4));
    return item;
  }));

  $('#lightbox-prev').addEventListener('click', () => show(current - 1));
  $('#lightbox-next').addEventListener('click', () => show(current + 1));
  $('#lightbox-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => document.body.classList.remove('is-locked'));
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') show(current - 1);
    if (event.key === 'ArrowRight') show(current + 1);
  });

  let startX = null;
  dialog.addEventListener('touchstart', (event) => {
    startX = event.touches.length === 1 ? event.touches[0].clientX : null;
  }, { passive: true });
  dialog.addEventListener('touchend', (event) => {
    if (startX === null) return;
    const distance = event.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(distance) > SWIPE_DISTANCE) show(current + (distance < 0 ? 1 : -1));
  });
}
