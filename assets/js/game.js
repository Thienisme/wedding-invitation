/** Trò đập dép: chú rể ló lên từ chậu bát thì được điểm, đập nhầm cô dâu thì mất điểm. */
import { scene } from './cast.js';
import { config } from './config.js';
import { play } from './sfx.js';
import { $, el } from './utils.js';

const BASINS = 6;
const BRIDE_CHANCE = 0.22;

export function initGame() {
  const field = $('#game-field');
  if (!field) return;
  const [scoreText, timeText, result, start] = ['#game-score', '#game-time', '#game-result', '#game-start'].map((id) => $(id));
  let score = 0;
  let deadline = 0;
  let timer;
  let active = null;

  const basins = Array.from({ length: BASINS }, (_, index) => {
    const mole = el('span', { className: 'basin__mole' });
    const node = el('button', { className: 'basin', type: 'button', disabled: true, 'aria-label': `Chậu số ${index + 1}` },
      el('span', { className: 'basin__window' }, mole), el('span', { className: 'basin__tub' }));
    const basin = { node, mole, who: null };
    node.addEventListener('pointerdown', () => hit(basin));
    node.addEventListener('keydown', (event) => { if (!event.repeat && ['Enter', ' '].includes(event.key)) hit(basin); });
    return basin;
  });
  field.append(...basins.map(({ node }) => node));
  timeText.textContent = String(config.game.seconds);

  /** Lúc chưa chơi: chú rể thập thò để trêu khách. */
  function tease() {
    [1, 3].forEach((index) => {
      basins[index].mole.replaceChildren(scene('moleGroom'));
      basins[index].node.classList.add('is-up');
    });
  }
  tease();

  function hit(basin) {
    if (!deadline || !basin.who) return;
    const bride = basin.who === 'bride';
    basin.who = null; // mỗi lần ló lên chỉ tính một cú
    score = Math.max(0, score + (bride ? -5 : 1));
    scoreText.textContent = String(score);
    const mark = el('span', { className: `basin__mark${bride ? ' is-bad' : ''}` }, bride ? '-5 Toang!' : '+1');
    basin.node.append(mark);
    setTimeout(() => mark.remove(), 600);
    basin.node.classList.add('is-hit');
    navigator.vibrate?.(bride ? [60, 40, 90] : 25);
    play(bride ? 'sad' : 'slap');
  }

  function hide(basin) {
    basin.who = null;
    basin.node.classList.remove('is-up', 'is-hit');
  }

  function next() {
    if (active) hide(active);
    const left = deadline - Date.now();
    if (left <= 0) {
      finish();
      return;
    }
    const pace = 0.55 + 0.45 * (left / (config.game.seconds * 1000)); // càng về cuối càng nhanh
    const choices = basins.filter((basin) => basin !== active);
    active = choices[Math.floor(Math.random() * choices.length)];
    const who = Math.random() < BRIDE_CHANCE ? 'bride' : 'groom';
    active.mole.replaceChildren(scene(who === 'bride' ? 'moleBride' : 'moleGroom'));
    active.who = who;
    active.node.classList.add('is-up');
    timer = setTimeout(next, 1000 * pace);
  }

  function clock() {
    if (!deadline) return;
    timeText.textContent = String(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    setTimeout(clock, 200);
  }

  function finish() {
    clearTimeout(timer);
    deadline = 0;
    active = null;
    timeText.textContent = '0';
    basins.forEach(({ node }) => { node.disabled = true; });
    const rank = config.game.ranks.filter(([minimum]) => score >= minimum).at(-1);
    result.textContent = `${score} điểm. ${rank[1]}`;
    tease();
    start.hidden = false;
    start.textContent = 'Phang tiếp ván nữa';
  }

  start.addEventListener('click', () => {
    score = 0;
    scoreText.textContent = '0';
    result.textContent = '';
    start.hidden = true;
    basins.forEach((basin) => { hide(basin); basin.node.disabled = false; });
    deadline = Date.now() + config.game.seconds * 1000;
    clock();
    next();
  });
}
