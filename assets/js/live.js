/** Lời chúc trôi trên màn hình kiểu livestream. Dữ liệu do wishes.js phát qua sự kiện wishes:change. */
import { config } from './config.js';
import { play } from './sfx.js';
import { $, el, prefersReducedMotion } from './utils.js';

const LIFETIME_MS = 13000;
const REST_MS = 9000; // nghỉ sau khi chiếu hết một vòng, để danh sách ngắn không lặp dồn dập
const MAX_HEARTS = 24;
const HEARTS = ['❤️', '💖', '😍', '🎉', '🧨', '🍻'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function initLive() {
  const root = $('#live');
  if (!root) return;

  const feed = $('#live-feed');
  const sheet = $('#live-sheet');
  const toggle = $('#live-toggle');
  const heart = $('#live-heart');
  const faces = Object.values(config.cast).map(({ face }) => face).filter(Boolean);
  const known = new Set();
  let rows = [];
  let cursor = 0;
  let timer;
  let ready = false;
  let off = false;

  /* ---------- Dòng bình luận ---------- */
  const isQuiet = () => off || document.hidden || root.classList.contains('is-tucked');

  // Ở trang bìa chỉ chiếu một dòng để không che mặt cô dâu chú rể
  const maxLines = () => (root.classList.contains('is-short') ? 1 : 3);

  function push(name, message, kind = '') {
    const line = el('li', { className: `live__line ${kind}` },
      el('span', { className: 'live__avatar' }, [...name][0].toUpperCase()),
      el('p', { className: 'live__text' }, el('b', {}, name), ' ', message));
    feed.append(line);
    while (feed.childElementCount > maxLines()) feed.firstElementChild.remove();
    if (!prefersReducedMotion()) {
      feed.animate([{ transform: `translateY(${line.offsetHeight + 6}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
    }
    setTimeout(() => {
      line.classList.add('is-gone');
      setTimeout(() => line.remove(), 500);
    }, LIFETIME_MS);
  }

  function next() {
    clearTimeout(timer);
    let delay = config.live.everySeconds * 1000;
    if (rows.length && !isQuiet()) {
      const { name, message } = rows[cursor % rows.length];
      push(name, message);
      if (Math.random() < 0.35) floatUp();
      cursor += 1;
      if (cursor % rows.length === 0) delay += REST_MS;
    }
    timer = setTimeout(next, delay);
  }

  document.addEventListener('wishes:change', ({ detail }) => {
    rows = [...detail.rows].reverse(); // cũ trước, mới sau như một buổi phát trực tiếp
    $('#live-count').textContent = rows.length ? `${rows.length} lời chúc` : detail.failed ? 'Mất sóng' : 'Mời bạn mở hàng!';
    const fresh = rows.filter(({ id }) => !known.has(id));
    rows.forEach(({ id }) => known.add(id));
    if (detail.loaded || detail.failed) root.hidden = false; // lỗi mạng vẫn cho mở khung để bấm Thử lại
    if (!detail.loaded) return;
    if (!ready) { // lần tải đầu tiên
      ready = true;
      timer = setTimeout(next, 1500);
      return;
    }
    if (off || document.hidden) return;
    fresh.slice(-3).forEach(({ name, message }) => { // lời chúc vừa gửi chen ngang lên sóng ngay
      push(name, message, 'live__line--new');
      for (let i = 0; i < 6; i += 1) setTimeout(floatUp, i * 110);
      play('pop');
    });
  });

  /* ---------- Thả tim ---------- */
  function floatUp() {
    if (prefersReducedMotion() || isQuiet() || root.querySelectorAll('.live__float').length >= MAX_HEARTS) return;
    const isFace = faces.length && Math.random() < 0.3;
    const node = isFace ? el('img', { className: 'live__float', src: pick(faces), alt: '' }) : el('span', { className: 'live__float', 'aria-hidden': 'true' }, pick(HEARTS));
    $('.live__bar', root).append(node);
    const sway = 14 + Math.random() * 26;
    const rise = window.innerHeight * (0.3 + Math.random() * 0.25);
    node.animate([
      { transform: 'scale(0.2)', opacity: 0 },
      { transform: `translate(${-sway}px, ${-rise * 0.25}px) scale(1.15) rotate(-14deg)`, opacity: 1, offset: 0.2 },
      { transform: `translate(${sway * 0.4}px, ${-rise * 0.6}px) rotate(12deg)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${-sway * 0.6}px, ${-rise}px) scale(0.8) rotate(-10deg)`, opacity: 0 },
    ], { duration: 2000 + Math.random() * 900, easing: 'ease-out' }).finished.then(() => node.remove(), () => node.remove());
  }

  heart.addEventListener('click', () => {
    for (let i = 0; i < 3; i += 1) setTimeout(floatUp, i * 90);
    if (!prefersReducedMotion()) heart.animate([{ transform: 'scale(0.7)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], 260);
    navigator.vibrate?.(12);
    play('pop');
  });

  /* ---------- Khung viết và đọc lời chúc ---------- */
  $('#live-open').addEventListener('click', () => {
    $('#wish-result').textContent = '';
    sheet.showModal();
    sheet.scrollTop = 0;
    $($('#wish-name').value ? '#wish-message' : '#wish-name').focus();
  });
  $('#live-close').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', (event) => { if (event.target === sheet) sheet.close(); });
  // Lời chúc đã lên sóng: đóng khung cho khách xem, trừ khi khách đang viết tiếp
  document.addEventListener('wishes:sent', () => {
    setTimeout(() => { if (sheet.open && !$('#wish-message').value) sheet.close(); }, 1100);
  });

  /* ---------- Ẩn hiện ---------- */
  toggle.addEventListener('click', () => {
    off = !off;
    root.classList.toggle('is-off', off);
    toggle.textContent = off ? 'Hiện' : 'Ẩn';
    if (off) feed.replaceChildren();
  });

  // Nhường chỗ cho trò chơi và nút cấm bấm.
  const inView = new Set();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => inView[isIntersecting ? 'add' : 'delete'](target));
    const has = (selector) => [...inView].some((node) => node.matches(selector));
    root.classList.toggle('is-tucked', has('.game, .danger'));
    root.classList.toggle('is-short', has('.hero'));
  }, { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('.game, .danger, .hero').forEach((node) => observer.observe(node));
}
