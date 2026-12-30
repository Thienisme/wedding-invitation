/** Nhạc nền. File chỉ được tải khi khách mở thiệp hoặc bấm nút. */
import { config } from './config.js';
import { $ } from './utils.js';

export function initMusic() {
  const root = $('#music');
  if (!root) return { play() {} };

  const button = $('#music-button');
  const message = $('#music-message');
  let audio = null;
  let resumeOnReturn = false;
  let messageTimer;

  function setState(state) {
    root.dataset.state = state;
    const playing = state === 'playing';
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', playing ? 'Tắt nhạc nền' : 'Bật nhạc nền');
  }

  function notify(text) {
    clearTimeout(messageTimer);
    message.textContent = text;
    messageTimer = setTimeout(() => { message.textContent = ''; }, 4000);
  }

  function fail() {
    audio = null; // lần bấm sau sẽ thử tải lại từ đầu
    setState('error');
  }

  function createAudio() {
    const element = new Audio();
    element.loop = true;
    element.volume = Math.min(1, Math.max(0, config.music.volume));
    element.addEventListener('playing', () => setState('playing'));
    element.addEventListener('pause', () => setState('paused'));
    element.src = config.music.src;
    return element;
  }

  async function play({ silent = false } = {}) {
    audio ??= createAudio();
    try {
      await audio.play();
    } catch (error) {
      if (error.name === 'AbortError') return; // khách bấm tắt trong lúc đang tải
      if (error.name === 'NotAllowedError') {
        setState('paused'); // trình duyệt chặn tự phát: khách vẫn bật được bằng nút
        return;
      }
      fail();
      if (!silent) notify('Không tải được nhạc nền');
    }
  }

  button.addEventListener('click', () => {
    if (audio && !audio.paused) audio.pause();
    else play();
  });

  document.addEventListener('visibilitychange', () => {
    if (!audio) return;
    if (document.hidden) {
      resumeOnReturn = !audio.paused;
      audio.pause();
    } else if (resumeOnReturn) {
      resumeOnReturn = false;
      play({ silent: true });
    }
  });

  root.hidden = false;
  return { play };
}
