/** Trò phá: chọc nhân vật, chữ nảy khi nhấp, tiêu đề rụng chữ, nút cấm bấm, tin nhắn nhóm chat. */
import { scene } from './cast.js';
import { config } from './config.js';
import { fire } from './fireworks.js';
import { play, wantsSound } from './sfx.js';
import { $, el, prefersReducedMotion } from './utils.js';

const { jokes } = config;
const THROWN = ['slipper', 'chicken', 'lixi', 'beer', 'slipper'];
const MAX_THROWN = 45;
const IDLE_MS = 20000;
const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const isOpened = () => document.documentElement.classList.contains('is-opened') && !$('#opening');

let layer;

/* ---------- Vật thể bay ---------- */

/** Ném một món đồ: nảy lên rồi rơi khỏi màn hình. */
function toss(x, y, { name = pick(THROWN), size = random(34, 60), up = random(120, 240), delay = 0 } = {}) {
  if (layer.querySelectorAll('.tossed').length >= MAX_THROWN) return;
  const node = el('i', { className: 'tossed' }, scene(name));
  node.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
  layer.append(node);
  const side = random(-150, 150);
  const turn = random(-540, 540);
  node.animate([
    { transform: 'scale(0.3)', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
    { transform: `translate(${side * 0.5}px, ${-up}px) rotate(${turn * 0.4}deg)`, offset: 0.35, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
    { transform: `translate(${side}px, ${window.innerHeight - y + 120}px) rotate(${turn}deg)` },
  ], { duration: random(1100, 1600), delay, fill: 'backwards' }).finished.then(() => node.remove(), () => node.remove());
}

function shoutWord(x, y) {
  const word = el('b', { className: 'word sticker' }, pick(jokes.clicks));
  word.style.color = pick(['#ffffff', '#ff9aa8', '#7fd6c2', '#ffc52e']);
  layer.append(word);
  const half = word.offsetWidth / 2;
  word.style.left = `${Math.min(Math.max(x, half + 6), window.innerWidth - half - 6) - half}px`;
  word.style.top = `${Math.max(y - 70, 6)}px`;
  const tilt = random(-16, 16);
  word.animate([
    { transform: `rotate(${tilt * 2}deg) scale(0)` },
    { transform: `rotate(${tilt}deg) scale(1.25)`, offset: 0.2 },
    { transform: `rotate(${tilt}deg) scale(1)`, offset: 0.75 },
    { transform: `rotate(${tilt}deg) scale(0)` },
  ], { duration: 850 }).finished.then(() => word.remove(), () => word.remove());
}

/* ---------- Bong bóng thoại ---------- */
let speech;
function say(text, x, y, { length = 2300, below = false } = {}) {
  speech?.end();
  const bubble = el('p', { className: `bubble speech${below ? ' speech--below' : ''}`, role: 'status' }, text);
  layer.append(bubble);
  const width = bubble.offsetWidth;
  const left = Math.min(Math.max(x - width / 2, 8), window.innerWidth - width - 8);
  bubble.style.left = `${left}px`;
  bubble.style.top = `${below ? Math.min(y + 22, window.innerHeight - bubble.offsetHeight - 8) : Math.max(y - bubble.offsetHeight - 26, 8)}px`;
  bubble.style.setProperty('--tail', `${Math.min(Math.max(x - left, 28), width - 28)}px`);
  const current = {
    end() {
      clearTimeout(current.timer);
      bubble.remove();
      if (speech === current) speech = null;
    },
  };
  current.timer = setTimeout(current.end, length);
  speech = current;
}

/* ---------- Chọc nhân vật ---------- */
const origin = { transformOrigin: '50% 100%' };
const stunts = [
  (actor) => actor.animate([{ transform: 'none' }, { transform: 'scale(1.15, 0.8)', offset: 0.15 }, { transform: 'translateY(-230px) scale(0.92, 1.12)', offset: 0.45 }, { transform: 'scale(1.18, 0.78)', offset: 0.8 }, { transform: 'none' }], 700),
  (actor, head) => head.animate([{ transform: 'none', ...origin }, { transform: 'scale(1.75)', ...origin, offset: 0.3 }, { transform: 'scale(1.6) rotate(8deg)', ...origin, offset: 0.55 }, { transform: 'scale(1.75) rotate(-8deg)', ...origin, offset: 0.8 }, { transform: 'none', ...origin }], 1400),
  (actor) => actor.animate([{ transform: 'none' }, { transform: 'scaleX(-1)' }, { transform: 'none' }, { transform: 'scaleX(-1)' }, { transform: 'none' }], 700),
  // Văng đầu lên trời, xoay vài vòng rồi rơi lại đúng cổ
  (actor, head) => head.animate([{ transform: 'none', transformOrigin: '50% 50%' }, { transform: 'translateY(-520px) rotate(400deg)', transformOrigin: '50% 50%', offset: 0.5, easing: 'ease-in' }, { transform: 'translateY(0) rotate(720deg)', transformOrigin: '50% 50%', offset: 0.85 }, { transform: 'translateY(-50px) rotate(720deg)', transformOrigin: '50% 50%', offset: 0.92 }, { transform: 'rotate(720deg)', transformOrigin: '50% 50%' }], 1500),
  (actor) => actor.animate([{ transform: 'none' }, { transform: 'rotate(-85deg)', offset: 0.35 }, { transform: 'rotate(-85deg)', offset: 0.75 }, { transform: 'none' }], 1500),
];
const pokes = {};

function poke(actor) {
  const { who } = actor.dataset;
  const lines = jokes.poke[who];
  const count = pokes[who] ?? 0;
  pokes[who] = count + 1;
  const head = $('.head', actor);
  const box = head.getBoundingClientRect();
  if (!prefersReducedMotion()) stunts[count % stunts.length](actor, head);
  say(lines[count % lines.length], box.x + box.width / 2, box.bottom, { below: true }); // nằm dưới cằm để không che cái đầu đang phồng to
  play('boing');
  navigator.vibrate?.(20);
}

/* ---------- Tiêu đề rụng chữ ---------- */
function collapse(title) {
  if (title.dataset.falling || prefersReducedMotion()) return;
  const text = title.textContent;
  title.dataset.falling = 'true';
  title.setAttribute('aria-label', text);
  const letters = [];
  title.replaceChildren(...text.split(' ').flatMap((word, index) => {
    const spans = [...word].map((letter) => el('span', { className: 'letter', 'aria-hidden': 'true' }, letter));
    letters.push(...spans);
    return [index ? ' ' : null, el('span', { className: 'letter-word' }, ...spans)].filter(Boolean);
  }));
  const falls = letters.map((letter, index) => letter.animate([
    { transform: 'none', easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
    { transform: `translate(${random(-24, 24)}px, ${random(70, 150)}px) rotate(${random(-160, 160)}deg)`, offset: 0.35 },
    { transform: `translate(${random(-24, 24)}px, ${random(70, 150)}px) rotate(${random(-160, 160)}deg)`, offset: 0.65, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' },
    { transform: 'none' },
  ], { duration: 1900, delay: index * 22 }).finished);
  play('sad');
  Promise.allSettled(falls).then(() => {
    title.textContent = text;
    title.removeAttribute('aria-label');
    delete title.dataset.falling;
  });
}

/* ---------- Nút cấm bấm ---------- */
function spinSections() {
  document.querySelectorAll('main > section, .footer').forEach((section) => {
    const box = section.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) return;
    [...section.children].forEach((child, index) => child.animate([
      { transform: 'none' }, { transform: `rotate(${index % 2 ? -360 : 360}deg) scale(0.6)`, offset: 0.6 }, { transform: `rotate(${index % 2 ? -360 : 360}deg)` },
    ], { duration: 1500, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }));
  });
  play('boing');
}

function rain() {
  for (let i = 0; i < 40; i += 1) toss(random(0, window.innerWidth), -40, { up: 20, delay: i * 55, size: random(44, 84) });
  play('slap');
}

function jumpscare() {
  const face = el('div', { className: 'jumpscare' }, scene('face'), el('p', { className: 'sticker' }, jokes.dangerShout));
  layer.append(face);
  face.animate([{ translate: '0' }, { translate: '-9px 5px' }, { translate: '8px -6px' }, { translate: '0' }], { duration: 130, iterations: 5 });
  play('horn');
  setTimeout(() => face.remove(), 1800);
}

function chase() {
  const pair = el('div', { className: 'chase' }, scene('chase'));
  layer.append(pair);
  const width = pair.offsetWidth;
  pair.animate([
    { transform: `translateX(${-width}px)` },
    { transform: `translateX(${window.innerWidth}px)`, offset: 0.48 },
    { transform: `translateX(${window.innerWidth}px) scaleX(-1)`, offset: 0.5 },
    { transform: `translateX(${-width}px) scaleX(-1)` },
  ], 4200).finished.then(() => pair.remove(), () => pair.remove());
  play('horn');
}

function initDanger() {
  const button = $('#danger-button');
  if (!button) return;
  const events = [spinSections, rain, jumpscare, chase];
  let count = 0;
  [button.textContent] = jokes.danger;
  button.addEventListener('click', () => {
    if (!prefersReducedMotion()) events[count % events.length]();
    count += 1;
    button.textContent = jokes.danger[count % jokes.danger.length];
  });
}

/* ---------- Nhóm chat và nhắc khách ngủ gật ---------- */
function initChat() {
  const marks = ['.couple', '.story', '.countdown', '.events', '.gallery'].map((selector) => $(selector)).filter(Boolean);
  const queue = [...jokes.chat];
  let current;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || !queue.length || !isOpened()) return;
      observer.unobserve(entry.target);
      const [sender, text] = queue.shift();
      current?.remove();
      const toast = el('button', { className: 'chat', type: 'button', tabIndex: -1, 'aria-hidden': 'true' },
        el('span', { className: 'chat__avatar' }, sender.charAt(0)), el('span', {}, el('b', {}, sender), text));
      toast.addEventListener('click', () => toast.remove());
      toast.addEventListener('animationend', () => toast.remove());
      layer.append(toast);
      current = toast;
      play('pop');
    });
  }, { rootMargin: '-35% 0px -35% 0px' });
  marks.forEach((mark) => observer.observe(mark));
}

function initIdle() {
  let timer;
  const reset = (event) => {
    // Trình duyệt tự phát pointermove khi nội dung trôi dưới con trỏ đứng yên, không tính là khách cử động
    if (event?.type === 'pointermove' && !event.movementX && !event.movementY) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!isOpened() || document.hidden || document.activeElement?.closest('form') || $('dialog[open]')) return;
      const face = el('div', { className: 'lurker' }, scene('face'));
      layer.append(face);
      setTimeout(() => {
        const box = face.getBoundingClientRect();
        say(jokes.idle, box.x + box.width / 2, box.y + 20, { length: 2600 });
      }, 500);
      setTimeout(() => face.remove(), 3600);
    }, IDLE_MS);
  };
  ['pointerdown', 'pointermove', 'scroll', 'keydown'].forEach((name) => window.addEventListener(name, reset, { passive: true }));
  reset();
}

function initTitle() {
  const { title } = document;
  document.addEventListener('visibilitychange', () => { document.title = document.hidden ? jokes.awayTitle : title; });
}

function handleClick(event) {
  if (!isOpened() || !(event.target instanceof Element) || !event.detail) return; // detail = 0 là bấm bằng bàn phím
  const { target, clientX: x, clientY: y } = event;
  const actor = target.closest('.actor');
  const title = target.closest('.section__title');
  if (actor) poke(actor);
  else if (title) collapse(title);
  if (target.closest('.road')) {
    play('horn');
    $('.road__bike .scene')?.animate([{ transform: 'none' }, { transform: 'rotate(-32deg) translateY(-14px)', offset: 0.35 }, { transform: 'rotate(-32deg) translateY(-14px)', offset: 0.7 }, { transform: 'none' }], 1000);
  }
  if (actor || prefersReducedMotion() || target.closest('button, a, input, textarea, label, summary, dialog, .game__field, .wish-board')) return;
  shoutWord(x, y);
  toss(x, y);
  if (Math.random() < 0.5) toss(x, y);
  if (!target.closest('.hero') && Math.random() < 0.3) fire({ from: { x, y }, sound: wantsSound() });
  play('pop');
}

/** Tải trước ảnh của các trò bất ngờ để lúc bấm là hiện ngay. */
function warmUp() {
  ['face', 'chase', ...new Set(THROWN)].forEach((name) => {
    scene(name).querySelectorAll('image').forEach((image) => { new Image().src = image.getAttribute('href'); });
  });
}

export function initPranks() {
  layer = el('div', { className: 'pranks' });
  document.body.append(layer);
  initDanger();
  if (!config.features.pranks) return;
  document.documentElement.classList.add('has-pranks');
  document.addEventListener('click', handleClick);
  initChat();
  initIdle();
  initTitle();
  window.addEventListener('load', () => setTimeout(warmUp, 1500));
}
