/** Màn mở đầu: khách châm ngòi, hội boy phố bắn pháo rồi trang chính hiện ra. */
import { config } from './config.js';
import { fireFrom } from './fireworks.js';
import { play } from './sfx.js';
import { $, prefersReducedMotion } from './utils.js';

const FUSE_MS = 550; // khớp với animation "fuse" trong animation.css
const FIZZLE_MS = 1000; // pháo xịt, cả hội đứng hình
const SHOW_MS = 2300;
const LEAVING_MS = 700;
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export function initInvitation({ onOpen }) {
  const opening = $('#opening');
  const button = $('#open-button');
  const crew = $('#crew');
  const main = $('#main');
  const behind = [main, $('.footer'), $('#music'), $('#blast'), $('#live')].filter(Boolean);
  let started = false;

  behind.forEach((node) => { node.inert = true; });

  async function open() {
    if (started) return;
    started = true;
    // Gọi đồng bộ trong sự kiện bấm: trình duyệt chỉ cho phát nhạc ngay sau tương tác thật.
    onOpen?.();

    const reduced = prefersReducedMotion();
    if (!reduced) {
      opening.classList.add('is-lit');
      await wait(FUSE_MS);
      const bubble = $('#opening-bubble');
      opening.classList.replace('is-lit', 'is-fizzled');
      bubble.textContent = config.jokes.fizzle;
      play('fizz', { force: true });
      await wait(FIZZLE_MS);
      opening.classList.replace('is-fizzled', 'is-firing');
      bubble.textContent = config.texts.openingShout;
      const svg = $('svg', crew);
      if (svg) fireFrom(svg, { rounds: 3, sound: true });
      await wait(SHOW_MS);
    }

    window.scrollTo(0, 0);
    behind.forEach((node) => { node.inert = false; });
    document.body.classList.remove('is-locked');
    document.documentElement.classList.add('is-opened');
    document.dispatchEvent(new Event('invitation:open'));
    main.focus({ preventScroll: true });
    opening.classList.add('is-leaving');
    await wait(reduced ? 300 : LEAVING_MS);
    opening.remove();
  }

  button.addEventListener('click', open);
  crew.addEventListener('click', open);
  button.focus({ preventScroll: true, focusVisible: false });
  if (document.documentElement.dataset.openRequested) open(); // khách đã bấm trong lúc trang còn đang tải
}
