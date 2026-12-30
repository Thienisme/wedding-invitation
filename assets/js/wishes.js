/** Lời chúc: form gửi, danh sách lời chúc và đồng bộ dữ liệu. */
import { config } from './config.js';
import { createMarquee } from './marquee.js';
import { getConnectionMode } from './supabase.js';
import { $, el } from './utils.js';
import { createDemoStore } from './wishes-demo.js';
import { createLiveStore } from './wishes-live.js';

const NAME_MAX = 80;
const MESSAGE_MAX = 300;
const LIMIT = Math.min(50, Math.max(1, config.wishes.limit));
const REQUEST_TIMEOUT_MS = 15000;
const POLL_CONNECTED_MS = 60000; // phát hiện lời chúc bị ẩn, Realtime có thể không báo
const POLL_FALLBACK_MS = 15000; // khi Realtime mất kết nối

const wishes = new Map(); // id -> lời chúc, nhờ vậy không bao giờ trùng
let store = null;
let ui = null;
let marquee = null;
let isLive = false;
let connected = false;
let loaded = false;
let failed = false;
let subscription = null; // Promise của hàm hủy: chặn tạo hai subscription
let fetching = null;
let changedWhileFetching = false;
let pollTimer;
let submitting = false;
let started = false;
let lastSubmitAt = -Infinity;

/* ---------- Kiểm tra dữ liệu ---------- */

const countCharacters = (text) => [...text].length; // khớp cách PostgreSQL đếm, kể cả emoji
const isBlank = (text) => !/[^\s\u200B-\u200D\u2060\uFEFF]/u.test(text);

export function normalizeWish({ name, message }) {
  return {
    name: name.normalize('NFC').replace(/\s+/g, ' ').trim(),
    message: message.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
  };
}

export function validateWish({ name, message }) {
  const errors = {};
  if (isBlank(name)) errors.name = 'Bạn hãy nhập tên người gửi.';
  else if (countCharacters(name) > NAME_MAX) errors.name = `Tên tối đa ${NAME_MAX} ký tự.`;
  if (isBlank(message)) errors.message = 'Bạn hãy viết đôi lời chúc.';
  else if (countCharacters(message) > MESSAGE_MAX) errors.message = `Lời chúc tối đa ${MESSAGE_MAX} ký tự.`;
  return errors;
}

/* ---------- Gọi kho dữ liệu ---------- */

async function withTimeout(request) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(Object.assign(new Error('Quá thời gian chờ'), { code: 'TIMEOUT' }));
    }, REQUEST_TIMEOUT_MS);
  });
  try {
    return await Promise.race([request(controller.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Tải danh sách mới nhất. Các lần gọi chồng nhau dùng chung một request. Trả về true nếu thành công. */
export function fetchWishes() {
  fetching ??= (async () => {
    try {
      let rows;
      do { // có thay đổi Realtime chen giữa thì ảnh chụp có thể đã cũ: tải lại
        changedWhileFetching = false;
        rows = await withTimeout((signal) => store.list(LIMIT, signal));
      } while (changedWhileFetching);
      wishes.clear();
      rows.forEach((row) => wishes.set(row.id, row));
      loaded = true;
      failed = false;
      return true;
    } catch (error) {
      failed = true;
      console.warn('[wishes] Không tải được danh sách:', error.message);
      return false;
    } finally {
      fetching = null;
      renderWishes();
      schedulePoll();
    }
  })();
  return fetching;
}

export async function submitWish(wish) {
  await withTimeout((signal) => store.add(wish, signal));
}

/* ---------- Hiển thị ---------- */

function formatTime(value) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(value));
}

function createCard({ id, name, message, created_at: createdAt }) {
  const item = el('li', {},
    el('article', { className: 'wish' },
      el('span', { className: 'wish__initial', 'aria-hidden': 'true' }, [...name][0].toUpperCase()),
      el('p', { className: 'wish__message' }, message),
      el('p', { className: 'wish__meta' },
        el('span', { className: 'wish__name' }, name),
        el('time', { className: 'wish__time', dateTime: createdAt }, formatTime(createdAt)))));
  item.dataset.id = id;
  item.dataset.version = `${name}\n${message}`;
  return item;
}

const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at) || (a.id < b.id ? 1 : -1);

/** Cập nhật danh sách, chỉ tạo card mới khi nội dung thực sự đổi. */
export function renderWishes() {
  const rows = [...wishes.values()].sort(byNewest);
  rows.slice(LIMIT).forEach(({ id }) => wishes.delete(id));
  const visible = rows.slice(0, LIMIT);

  // Hiện khung trước khi cập nhật, vì bộ cuộn cần đo được chiều cao thật.
  const isEmpty = visible.length === 0;
  ui.viewport.hidden = isEmpty;

  const existing = new Map([...ui.list.children].map((node) => [node.dataset.id, node]));
  const next = visible.map((wish) => {
    const node = existing.get(String(wish.id));
    return node?.dataset.version === `${wish.name}\n${wish.message}` ? node : createCard(wish);
  });
  const current = [...ui.list.children];
  if (next.length !== current.length || next.some((node, index) => node !== current[index])) {
    marquee.update(() => ui.list.replaceChildren(...next));
  }

  ui.state.hidden = !isEmpty;
  ui.retry.hidden = !failed;
  if (failed) ui.stateText.textContent = 'Chưa tải được lời chúc. Bạn kiểm tra kết nối mạng rồi thử lại nhé.';
  else if (loaded) ui.stateText.textContent = 'Chưa có lời chúc nào. Bạn hãy là người đầu tiên nhé!';
  else ui.stateText.textContent = 'Đang tải lời chúc…';
  renderStatus();
  document.dispatchEvent(new CustomEvent('wishes:change', { detail: { rows: visible, loaded, failed } }));
}

function renderStatus() {
  let text = '';
  if (loaded && wishes.size) {
    if (!isLive) text = 'Lời chúc mẫu (Demo Mode)';
    else if (failed) text = 'Mất kết nối, đang hiển thị danh sách đã tải';
    else text = connected ? 'Đang cập nhật trực tiếp' : 'Đang kết nối lại, danh sách có thể chậm vài giây';
  }
  if (ui.status.textContent !== text) ui.status.textContent = text;
}

/* ---------- Đồng bộ ---------- */

function schedulePoll() {
  clearTimeout(pollTimer);
  if (!isLive || document.hidden) return;
  pollTimer = setTimeout(refresh, connected && !failed ? POLL_CONNECTED_MS : POLL_FALLBACK_MS);
}

async function refresh() {
  await fetchWishes();
  subscribeToWishes(); // không làm gì nếu đã có subscription
}

function noteChange() {
  if (fetching) changedWhileFetching = true;
}

export function subscribeToWishes() {
  subscription ??= store.subscribe({
    onUpsert(row) {
      if (!row?.id || !row.created_at) { fetchWishes(); return; } // thiếu dữ liệu thì hỏi lại Database
      noteChange();
      if (row.is_approved === false) wishes.delete(row.id);
      else wishes.set(row.id, row);
      loaded = true;
      renderWishes();
    },
    onRemove(id) {
      noteChange();
      // Danh sách có thể đang đủ 50, xóa bớt thì lấy thêm lời chúc cũ hơn vào chỗ trống.
      const wasFull = wishes.size >= LIMIT;
      if (!wishes.delete(id)) return;
      renderWishes();
      if (wasFull) fetchWishes();
    },
    onStatus(isConnected) {
      const recovered = isConnected && !connected;
      connected = isConnected;
      renderStatus();
      if (recovered && isLive) fetchWishes(); // lấy những gì đã lỡ trong lúc mất kết nối
      else schedulePoll();
    },
  }).catch((error) => {
    console.warn('[wishes] Không đăng ký được Realtime:', error.message);
    subscription = null;
    return null;
  });
  return subscription;
}

export async function unsubscribeFromWishes() {
  const pending = subscription;
  subscription = null;
  connected = false;
  clearTimeout(pollTimer);
  const unsubscribe = await pending;
  await unsubscribe?.();
}

async function reconnect() {
  if (!connected) await unsubscribeFromWishes();
  await refresh();
}

/* ---------- Cuộn ---------- */

export function initializeWishAnimation() {
  let paused = false;
  marquee = createMarquee({
    viewport: ui.viewport,
    track: ui.track,
    list: ui.list,
    speed: config.wishes.scrollSpeed,
    onModeChange({ canPause }) { ui.pause.hidden = !canPause; },
  });
  ui.pause.addEventListener('click', () => {
    paused = !paused;
    ui.pause.textContent = paused ? 'Tiếp tục cuộn' : 'Tạm dừng';
    marquee.setPaused(paused);
  });
}

/* ---------- Form ---------- */

function describeSubmitError(error) {
  if (error.code === 'TIMEOUT') return 'Mạng đang chậm nên chưa nhận được xác nhận. Bạn xem danh sách lời chúc trước khi gửi lại để tránh trùng nhé.';
  if (!navigator.onLine) return 'Bạn đang mất kết nối mạng. Nội dung vẫn được giữ lại, hãy gửi lại khi có mạng.';
  if (error.code === '23514' || error.code === '22001') return 'Tên hoặc lời chúc chưa hợp lệ. Bạn kiểm tra lại độ dài và nội dung nhé.';
  if (error.code === '42501') return 'Thiệp hiện chưa nhận lời chúc mới.';
  return 'Chưa gửi được lời chúc. Nội dung vẫn được giữ lại, bạn thử lại sau ít phút nhé.';
}

function initForm() {
  const { form, name, message, count, submit, result } = ui;

  const showResult = (text, isError = false) => {
    result.textContent = text;
    result.classList.toggle('is-error', isError);
  };
  const showError = (field, text = '') => {
    field.setAttribute('aria-invalid', String(Boolean(text)));
    $(`#${field.id}-error`).textContent = text;
  };
  const updateCount = () => {
    const length = countCharacters(normalizeWish({ name: '', message: message.value }).message);
    count.textContent = `${length}/${MESSAGE_MAX}`;
    count.classList.toggle('is-over', length > MESSAGE_MAX);
  };
  const setSubmitting = (value) => {
    submitting = value;
    name.readOnly = value;
    message.readOnly = value;
    submit.setAttribute('aria-disabled', String(value));
    submit.textContent = value ? 'Đang gửi…' : 'Gửi lời chúc';
  };

  name.addEventListener('input', () => showError(name));
  message.addEventListener('input', () => { showError(message); updateCount(); });
  updateCount();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;

    const wish = normalizeWish({ name: name.value, message: message.value });
    const errors = validateWish(wish);
    showError(name, errors.name);
    showError(message, errors.message);
    if (errors.name || errors.message) {
      showResult('');
      (errors.name ? name : message).focus();
      return;
    }

    const waitSeconds = Math.ceil(config.wishes.cooldownSeconds - (performance.now() - lastSubmitAt) / 1000);
    if (waitSeconds > 0) {
      showResult(`Bạn vừa gửi một lời chúc. Vui lòng chờ ${waitSeconds} giây nữa nhé.`, true);
      return;
    }

    setSubmitting(true);
    showResult('');
    try {
      await submitWish(wish);
    } catch (error) {
      console.warn('[wishes] Gửi thất bại:', error.code ?? '', error.message);
      showResult(describeSubmitError(error), true);
      setSubmitting(false);
      if (error.code === 'TIMEOUT') fetchWishes();
      return;
    }

    // Database đã xác nhận: lúc này mới xóa form.
    lastSubmitAt = performance.now();
    name.value = wish.name; // giữ tên để khách gửi tiếp cho tiện
    message.value = '';
    updateCount();
    setSubmitting(false);
    showResult('Cảm ơn bạn! Lời chúc đã được gửi.');

    noteChange();
    const refreshed = await fetchWishes();
    const mine = [...wishes.values()].sort(byNewest).find((row) => row.name === wish.name && row.message === wish.message);
    if (mine) {
      document.dispatchEvent(new Event('wishes:sent'));
      marquee.showStart();
      const item = [...ui.list.children].find((node) => node.dataset.id === String(mine.id));
      item?.firstElementChild.classList.add('is-new');
    } else if (refreshed) {
      showResult('Cảm ơn bạn! Lời chúc đã được lưu và sẽ hiển thị sau khi được duyệt.');
    }
  });
}

/* ---------- Khởi động ---------- */

function collectUi() {
  const ids = {
    form: 'wish-form', name: 'wish-name', message: 'wish-message', count: 'wish-count', submit: 'wish-submit',
    result: 'wish-result', mode: 'wish-mode', status: 'wish-status', pause: 'wish-pause', viewport: 'wish-viewport',
    track: 'wish-track', list: 'wish-list', state: 'wish-state', stateText: 'wish-state-text', retry: 'wish-retry',
  };
  return Object.fromEntries(Object.entries(ids).map(([key, id]) => [key, document.getElementById(id)]));
}

function lockForm(reason) {
  console.error('[supabase] Cấu hình không hợp lệ:', reason);
  ui.mode.textContent = 'Phần lời chúc tạm thời chưa hoạt động. Mong bạn quay lại sau.';
  ui.mode.hidden = false;
  ui.form.querySelectorAll('input, textarea, button').forEach((node) => { node.disabled = true; });
  ui.stateText.textContent = 'Chưa kết nối được với nơi lưu lời chúc.';
  ui.viewport.hidden = true;
}

function start() {
  if (started) return;
  started = true;
  refresh();
  if (!isLive) return;

  window.addEventListener('online', reconnect);
  window.addEventListener('offline', () => { connected = false; renderStatus(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(pollTimer);
    else reconnect();
  });
  // Trang được cất vào bộ nhớ đệm khi khách bấm Back: đóng kênh, mở lại khi quay về.
  window.addEventListener('pagehide', unsubscribeFromWishes);
  window.addEventListener('pageshow', (event) => { if (event.persisted) reconnect(); });
}

export function initWishes() {
  if (!$('#wish-form')) return;

  ui = collectUi();
  const { mode, reason } = getConnectionMode();
  if (mode === 'invalid') {
    lockForm(reason);
    return;
  }

  isLive = mode === 'live';
  store = isLive ? createLiveStore() : createDemoStore();
  if (!isLive) {
    ui.mode.textContent = 'Demo Mode: chưa kết nối Database. Lời chúc chỉ hiện tạm trên máy này và sẽ mất khi tải lại trang.';
    ui.mode.hidden = false;
  }

  initializeWishAnimation();
  initForm();
  ui.retry.addEventListener('click', () => {
    failed = false;
    loaded = false;
    renderWishes();
    reconnect();
  });

  // Chỉ tải thư viện và dữ liệu sau khi khách mở thiệp.
  document.addEventListener('invitation:open', start, { once: true });
}
