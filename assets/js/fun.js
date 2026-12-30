/** Các trò vui: cảnh hoạt hình, pháo hoa trang bìa, nút bắn pháo và nút "Bận mất rồi" biết chạy. */
import { scene } from './cast.js';
import { config } from './config.js';
import { fire, fireFrom } from './fireworks.js';
import { wantsSound } from './sfx.js';
import { $, prefersReducedMotion } from './utils.js';

const HERO_INTERVAL = 2300;
const BEAT_MS = 470;

export function initScenes() {
  // Cảnh ngoài màn hình thì đứng yên để điện thoại đỡ nóng.
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => entry.target.classList.toggle('is-asleep', !entry.isIntersecting));
  }, { rootMargin: '80px' });
  // Mỗi cảnh chỉ được dựng (và tải ảnh) khi khách cuộn tới gần.
  const build = (node) => {
    if (!node.childElementCount || !$('.scene', node)) node.append(scene(node.dataset.scene, node.dataset.label));
  };
  const builder = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      builder.unobserve(entry.target);
      build(entry.target);
    });
  }, { rootMargin: '900px' });
  // Lắc đầu theo nhịp nhạc, chỉ những cảnh đang nhìn thấy
  if (!prefersReducedMotion()) {
    let beat = false;
    setInterval(() => {
      if (document.hidden) return;
      beat = !beat;
      document.querySelectorAll('[data-scene]:not(.is-asleep):not(.blast__popup) > .scene').forEach((node) => node.classList.toggle('is-beat', beat));
    }, BEAT_MS);
  }
  document.querySelectorAll('[data-scene]').forEach((node) => {
    if (node.closest('.opening, .hero, .blast')) build(node);
    else builder.observe(node);
    observer.observe(node);
  });
}

/** Trang bìa: tự bắn lác đác khi đang nhìn thấy, chạm vào trời là có thêm một quả. */
function initHero() {
  const hero = $('.hero');
  let visible = false;
  const launch = (to, sound) => {
    const box = hero.getBoundingClientRect();
    fire({ from: { x: box.left + box.width * (0.2 + Math.random() * 0.6), y: box.bottom - box.height * 0.3 }, to, sound });
  };
  new IntersectionObserver((entries) => { visible = entries.at(-1).intersectionRatio > 0.45; }, { threshold: [0, 0.45, 0.6] }).observe(hero);
  setInterval(() => {
    if (visible && !document.body.classList.contains('is-locked')) launch();
  }, HERO_INTERVAL);
  hero.addEventListener('click', (event) => launch({ x: event.clientX, y: event.clientY }, wantsSound()));
}

/** Nút góc trái: chú rể ló lên từ mép dưới, bắn một loạt rồi thụt xuống. */
function initBlast() {
  const button = $('#blast-button');
  if (!button) return;
  const popup = $('#blast-popup');
  let timer;
  button.addEventListener('click', () => {
    popup.classList.add('is-up');
    clearTimeout(timer);
    setTimeout(() => fireFrom($('svg', popup), { rounds: 2, sound: wantsSound() }), prefersReducedMotion() ? 0 : 320);
    timer = setTimeout(() => popup.classList.remove('is-up'), 2000);
  });
}

/** Hỏi vui. Không gửi dữ liệu đi đâu, và có nói rõ điều đó sau khi khách bấm. */
function initAttend() {
  const yes = $('#attend-yes');
  if (!yes) return;
  const no = $('#attend-no');
  const result = $('#attend-result');
  const { refusals, accepted } = config.attend;
  let attempts = 0;

  function agree() {
    result.textContent = accepted;
    no.hidden = true;
    yes.disabled = true;
    const box = yes.getBoundingClientRect();
    for (let i = 0; i < 6; i += 1) {
      fire({ from: { x: box.x + box.width / 2, y: box.y }, delay: i * 0.16, shape: i % 2 ? 'ball' : 'heart', sound: wantsSound() && i % 2 === 0 });
    }
  }

  function dodge() {
    if (attempts >= refusals.length) {
      agree();
      return;
    }
    no.textContent = refusals[attempts];
    attempts += 1;
    if (attempts === refusals.length) {
      no.style.transform = '';
      return;
    }
    const arena = no.parentElement.getBoundingClientRect();
    const roomX = Math.max(0, (arena.width - no.offsetWidth) / 2);
    const side = attempts % 2 ? 1 : -1;
    no.style.transform = `translate(${side * roomX * (0.55 + Math.random() * 0.45)}px, ${Math.random() * 70}px) rotate(${side * 7}deg)`;
  }

  yes.addEventListener('click', agree);
  no.addEventListener('click', dodge);
  no.addEventListener('pointerenter', (event) => { // chuột vừa tới là chạy; màn hình cảm ứng thì đợi chạm
    if (event.pointerType === 'mouse' && attempts < refusals.length) dodge();
  });
}

export function initFun() {
  initHero();
  initBlast();
  initAttend();
}
