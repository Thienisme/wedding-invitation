/** Điểm khởi động. Lỗi ở một phần không làm hỏng các phần còn lại. */
import { initContent } from './content.js';
import { initCountdown } from './countdown.js';
import { initFun, initScenes } from './fun.js';
import { initGame } from './game.js';
import { initGallery } from './gallery.js';
import { initInvitation } from './invitation.js';
import { initLive } from './live.js';
import { initMusic } from './music.js';
import { initPranks } from './pranks.js';
import { initWishes } from './wishes.js';

function run(name, init) {
  try {
    return init();
  } catch (error) {
    console.error(`[${name}] Không khởi động được:`, error);
    return undefined;
  }
}

document.documentElement.classList.add('js');

run('content', initContent);
run('scenes', initScenes);
const music = run('music', initMusic);
run('invitation', () => initInvitation({ onOpen: () => music?.play({ silent: true }) }));
run('countdown', initCountdown);
run('gallery', initGallery);
run('fun', initFun);
run('game', initGame);
run('pranks', initPranks);
run('live', initLive); // đăng ký nghe trước khi sổ lưu bút phát dữ liệu
run('wishes', initWishes);
