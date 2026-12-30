/** Đếm ngược và lịch tháng cưới. */
import { config } from './config.js';
import { $, el, parseVietnamTime, vietnamParts } from './utils.js';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Khoảng thời gian còn lại, không bao giờ âm. */
export function getRemaining(target, now = Date.now()) {
  const total = Math.max(0, target - now);
  return {
    total,
    days: Math.floor(total / DAY),
    hours: Math.floor((total % DAY) / HOUR),
    minutes: Math.floor((total % HOUR) / MINUTE),
    seconds: Math.floor((total % MINUTE) / SECOND),
  };
}

const sameVietnamDay = (a, b) => {
  const [x, y] = [vietnamParts(a), vietnamParts(b)];
  return x.year === y.year && x.month === y.month && x.day === y.day;
};

function renderCalendar(container, weddingDate) {
  const { year, month, day } = vietnamParts(weddingDate);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // tuần bắt đầu từ thứ Hai

  const cells = [
    ...Array.from({ length: firstWeekday }, () => el('td')),
    ...Array.from({ length: daysInMonth }, (_, index) => {
      const number = index + 1;
      if (number !== day) return el('td', {}, String(number));
      return el('td', {}, el('span', { className: 'calendar__day--wedding', title: 'Ngày cưới' }, String(number)));
    }),
  ];
  while (cells.length % 7) cells.push(el('td'));

  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(el('tr', {}, ...cells.slice(i, i + 7)));

  container.append(el('table', {},
    el('caption', {}, `Tháng ${month}, ${year}`),
    el('thead', {}, el('tr', {}, ...['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((name) => el('th', { scope: 'col' }, name)))),
    el('tbody', {}, ...rows)));
}

export function initCountdown() {
  const clock = $('#clock');
  if (!clock) return;

  const weddingDate = parseVietnamTime(config.wedding.dateTime);
  const message = $('#countdown-message');
  const values = Object.fromEntries([...clock.querySelectorAll('[data-unit]')].map((node) => [node.dataset.unit, node]));
  let timer;

  renderCalendar($('#calendar'), weddingDate);

  function tick() {
    clearTimeout(timer);
    const now = Date.now();
    const remaining = getRemaining(weddingDate.getTime(), now);

    if (remaining.total === 0) {
      clock.hidden = true;
      message.hidden = false;
      message.textContent = sameVietnamDay(weddingDate, new Date(now))
        ? config.texts.countdownToday
        : config.texts.countdownFinished;
      return;
    }

    values.days.textContent = String(remaining.days);
    for (const unit of ['hours', 'minutes', 'seconds']) {
      values[unit].textContent = String(remaining[unit]).padStart(2, '0');
    }
    // Canh theo thời điểm đổi giây kế tiếp để không bị trôi dần như setInterval.
    if (!document.hidden) timer = setTimeout(tick, (remaining.total % SECOND) + 5);
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  tick();
}
