/** Tiện ích dùng chung: tạo DOM an toàn, ngày giờ Việt Nam. */

const TIME_ZONE = 'Asia/Ho_Chi_Minh';

export const $ = (selector, root = document) => root.querySelector(selector);

/**
 * Tạo phần tử. Nội dung chữ luôn đi qua text node, không bao giờ thành HTML.
 * el('p', { className: 'x' }, 'chữ', phanTuCon)
 */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((child) => child != null && child !== ''));
  return node;
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Đọc thời gian trong config. Thiếu múi giờ thì hiểu là giờ Việt Nam. */
export function parseVietnamTime(value) {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(value);
  const date = new Date(hasZone ? value : `${value}+07:00`);
  if (Number.isNaN(date.getTime())) throw new Error(`Thời gian không hợp lệ trong config.js: "${value}"`);
  return date;
}

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const pad = (number) => String(number).padStart(2, '0');

/** Các thành phần ngày theo giờ Việt Nam, bất kể máy khách đang ở múi giờ nào. */
export function vietnamParts(date) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
  const { year, month, day, hour, minute } = parts;
  return { year, month, day, hour, minute, weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay() };
}

export function formatVietnamDate(date, style) {
  const p = vietnamParts(date);
  const short = `${pad(p.day)}.${pad(p.month)}.${p.year}`;
  switch (style) {
    case 'short': return short;
    case 'long': return `${WEEKDAYS[p.weekday]}, ${short}`;
    case 'weekday': return WEEKDAYS[p.weekday];
    case 'day': return pad(p.day);
    case 'month': return `Tháng ${p.month}`;
    case 'year': return `Năm ${p.year}`;
    case 'time': return `${pad(p.hour)}:${pad(p.minute)}`;
    default: throw new Error(`Kiểu ngày không hỗ trợ: ${style}`);
  }
}
