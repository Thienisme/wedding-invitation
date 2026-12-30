/**
 * Bộ cuộn dọc vô hạn, từ dưới lên trên.
 *
 *  - static:  nội dung ngắn hơn khung, đứng yên.
 *  - running: nhân đôi danh sách, dịch chuyển bằng transform, lấy dư theo chiều cao một bản.
 *  - manual:  tạm dừng hoặc giảm chuyển động: bỏ bản sao, cuộn tay như bình thường.
 *
 * Mỗi mục trong danh sách cần có data-id để giữ đúng vị trí đang đọc khi dữ liệu đổi.
 */
const MAX_FRAME_SECONDS = 0.05;
const RESUME_AFTER_TOUCH_MS = 2500;
const RESUME_AFTER_HOVER_MS = 500;

export function createMarquee({ viewport, track, list, speed, onModeChange }) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let mode = null;
  let offset = 0;
  let period = 0;
  let paused = false;
  let held = false;
  let onScreen = false;
  let frame = 0;
  let lastTime = 0;
  let resumeTimer;
  let measured = '';

  const position = () => (mode === 'manual' ? viewport.scrollTop : offset);

  function moveTo(value) {
    if (mode === 'running') {
      offset = period ? ((value % period) + period) % period : 0;
      track.style.transform = `translate3d(0, ${-offset}px, 0)`;
    } else {
      offset = 0;
      track.style.transform = '';
      viewport.scrollTop = mode === 'manual' ? value : 0;
    }
  }

  /** Mục đang nằm ở mép trên của khung, và phần đã cuộn qua của mục đó. */
  function findAnchor() {
    const top = position();
    const item = [...list.children].find((node) => node.offsetTop + node.offsetHeight > top);
    return item && { id: item.dataset.id, delta: top - item.offsetTop };
  }

  function restoreAnchor(anchor) {
    const item = anchor && [...list.children].find((node) => node.dataset.id === anchor.id);
    moveTo(item ? item.offsetTop + anchor.delta : Math.min(position(), Math.max(0, period - 1)));
  }

  function layout() {
    track.querySelector('[data-clone]')?.remove();
    period = list.getBoundingClientRect().height;

    const wasStatic = viewport.classList.contains('is-static');
    viewport.classList.remove('is-static'); // đo theo chiều cao đầy đủ của khung
    const overflowing = period > viewport.clientHeight;
    if (wasStatic && !overflowing) viewport.classList.add('is-static');

    const next = !overflowing ? 'static' : paused || reducedMotion.matches ? 'manual' : 'running';
    if (next === 'running') {
      const clone = list.cloneNode(true);
      clone.removeAttribute('id');
      clone.dataset.clone = '';
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('.is-new').forEach((node) => node.classList.remove('is-new'));
      track.append(clone);
    }

    if (next !== mode) {
      mode = next;
      for (const name of ['static', 'running', 'manual']) viewport.classList.toggle(`is-${name}`, name === mode);
      if (mode === 'manual') viewport.tabIndex = 0;
      else viewport.removeAttribute('tabindex');
      onModeChange?.({ mode, canPause: mode !== 'static' && !reducedMotion.matches });
    }
    measured = `${viewport.clientWidth}|${Math.round(period)}`;
  }

  /** Chạy thay đổi DOM mà vẫn giữ nguyên vị trí đang đọc. */
  function update(change) {
    const anchor = findAnchor();
    change?.();
    layout();
    restoreAnchor(anchor);
    schedule();
  }

  function tick(time) {
    frame = 0;
    if (!canRun()) return;
    const elapsed = lastTime ? Math.min((time - lastTime) / 1000, MAX_FRAME_SECONDS) : 0;
    lastTime = time;
    moveTo(offset + speed * elapsed);
    frame = requestAnimationFrame(tick);
  }

  const canRun = () => mode === 'running' && onScreen && !held && !document.hidden;

  function schedule() {
    if (frame || !canRun()) return;
    lastTime = 0;
    frame = requestAnimationFrame(tick);
  }

  function hold() {
    clearTimeout(resumeTimer);
    held = true;
  }

  function release(delay) {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { held = false; schedule(); }, delay);
  }

  viewport.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') hold(); });
  viewport.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') release(RESUME_AFTER_HOVER_MS); });
  viewport.addEventListener('touchstart', hold, { passive: true });
  viewport.addEventListener('touchend', () => release(RESUME_AFTER_TOUCH_MS));
  viewport.addEventListener('touchcancel', () => release(RESUME_AFTER_TOUCH_MS));
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => { mode = null; update(); });

  new IntersectionObserver((entries) => {
    onScreen = entries.at(-1).isIntersecting; // nhiều thay đổi có thể dồn vào một lần gọi, chỉ cái cuối là hiện tại
    // Khung bị ẩn khi đang được chạm hoặc di chuột thì không có sự kiện "rời ra": tự bỏ trạng thái giữ.
    if (!viewport.offsetParent) { clearTimeout(resumeTimer); held = false; }
    schedule();
  }).observe(viewport);

  // Xoay màn hình hoặc font tải xong làm chiều cao đổi: đo lại.
  const resizeObserver = new ResizeObserver(() => {
    const size = `${viewport.clientWidth}|${Math.round(list.getBoundingClientRect().height)}`;
    if (size !== measured) update();
  });
  resizeObserver.observe(viewport);
  resizeObserver.observe(list);

  return {
    update,
    setPaused(value) { paused = value; update(); },
    /** Về đầu danh sách và dừng lại một lúc để khách kịp thấy lời chúc của mình. */
    showStart(holdMs = 3500) { moveTo(0); hold(); release(holdMs); },
  };
}
