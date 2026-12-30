/** Đổ dữ liệu từ config.js vào khung HTML. */
import { config } from './config.js';
import { $, el, formatVietnamDate, parseVietnamTime } from './utils.js';

const readPath = (path) => path.split('.').reduce((value, key) => value?.[key], config);

function each(selector, callback) {
  document.querySelectorAll(selector).forEach(callback);
}

function directionsUrl({ mapUrl, venue, address }) {
  if (mapUrl) return mapUrl;
  // Tư gia không có trên bản đồ, kèm tên vào chỉ làm kết quả lệch đi
  const destination = encodeURIComponent(/tư gia/i.test(venue) ? address : `${venue}, ${address}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

function renderBindings() {
  each('[data-feature]', (node) => {
    if (!config.features[node.dataset.feature]) node.remove();
  });

  each('[data-text]', (node) => {
    const value = readPath(node.dataset.text);
    if (value) node.textContent = value;
    else node.remove();
  });

  const weddingDate = parseVietnamTime(config.wedding.dateTime);
  each('[data-date]', (node) => {
    node.textContent = formatVietnamDate(weddingDate, node.dataset.date);
    if (node.tagName === 'TIME') node.dateTime = config.wedding.dateTime;
  });

  const { bride, groom } = config.couple;
  const initial = (person) => person.shortName.trim().split(/\s+/).at(-1).charAt(0);
  each('[data-monogram]', (node) => { node.textContent = `${initial(bride)}${initial(groom)}`; });
  document.title = `${groom.shortName} & ${bride.shortName} | Thiệp cưới ${formatVietnamDate(weddingDate, 'short')}`;

}

function renderFamilies() {
  each('[data-family]', (node) => {
    const { title, parents, address } = config.families[node.dataset.family];
    node.append(
      el('p', { className: 'family__title' }, title),
      ...parents.map((name) => el('p', {}, name)),
      el('p', { className: 'family__address' }, address),
    );
  });
}

/** Thẻ nhân vật kiểu trò chơi: hình, danh hiệu và các chỉ số vui. */
function renderPeople() {
  each('[data-person]', (node) => {
    const person = config.couple[node.dataset.person];
    const { role } = node.dataset;
    node.append(
      el('div', { className: 'person__stage', 'data-scene': node.dataset.person }),
      el('p', { className: 'person__role' }, role),
      el('h3', { className: 'person__name' }, person.fullName),
      el('p', { className: 'person__title' }, person.title),
      el('p', { className: 'person__bio' }, person.bio),
      el('dl', { className: 'stats' }, ...(person.stats ?? []).map(({ label, value, note }) => {
        const bar = el('i', { 'aria-hidden': 'true' });
        bar.style.setProperty('--value', Math.min(Math.max(value, 0), 100) / 100);
        return el('div', { className: 'stat' }, el('dt', {}, label), el('dd', {}, note ?? String(value)), bar);
      })),
    );
  });
}

function renderStory() {
  $('#timeline')?.append(
    ...config.story.map(({ date, title, text, scene, bubble }) => el('li', { className: 'panel reveal' },
      el('div', { className: 'panel__stage', 'data-scene': scene },
        bubble ? el('p', { className: 'bubble panel__bubble' }, bubble) : null),
      el('div', { className: 'panel__caption' },
        el('p', { className: 'panel__date' }, date),
        el('h3', { className: 'panel__title' }, title),
        el('p', {}, text)))),
  );
}

/** Biểu tượng nét mảnh lấy từ sprite trong index.html: home, rings, toast. */
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#icon-${name ?? 'rings'}`);
  svg.setAttribute('class', 'event__icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

function renderEvents() {
  $('#events-list').append(
    ...config.events.map((event) => {
      const date = parseVietnamTime(event.dateTime);
      return el('li', { className: 'event reveal' },
        icon(event.icon),
        el('h3', { className: 'event__name' }, event.name),
        el('p', { className: 'event__time' }, formatVietnamDate(date, 'time')),
        el('p', { className: 'event__date' }, formatVietnamDate(date, 'long')),
        el('p', { className: 'event__venue' }, event.venue),
        el('address', { className: 'event__address' }, event.address),
        el('a', {
          className: 'button button--solid', href: directionsUrl(event), target: '_blank', rel: 'noopener noreferrer',
          'aria-label': `Chỉ đường đến ${event.venue}, mở Google Maps`,
        }, 'Chỉ đường'));
    }),
  );
}

function renderGifts() {
  $('#gift-grid')?.append(
    ...config.gifts.map(({ label, qrImage, bank, accountNumber, accountName }) => el('div', { className: 'gift__item' },
      el('h3', { className: 'gift__label' }, label),
      el('img', { className: 'gift__qr', src: qrImage, alt: `Mã QR ${label.toLowerCase()}`, loading: 'lazy', width: 240, height: 240 }),
      ...(accountNumber
        ? [el('p', {}, bank), el('p', { className: 'gift__number' }, accountNumber), el('p', {}, accountName)]
        : [el('p', {}, 'Thông tin sẽ được cập nhật.')]))),
  );
}

/** Hiện dần các phần tử .reveal khi cuộn tới. */
function initReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  each('.reveal', (node) => observer.observe(node));
}

export function initContent() {
  renderBindings();
  renderFamilies();
  renderPeople();
  renderStory();
  renderEvents();
  renderGifts();
  initReveal();
}
