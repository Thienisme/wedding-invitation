/** Công cụ cho gan-mat.html: khoanh đầu từ ảnh, viền trắng kiểu nhãn dán, xuất PNG. Website chính không dùng file này. */
import { scene } from './cast.js';
import { config } from './config.js';
import { $ } from './utils.js';

const FILES = { groom: 'chu-re', bride: 'co-dau', friend1: 'ban-toc-vang', friend2: 'ban-toc-cam' };
const SCENES = { groom: 'groom', bride: 'bride', friend1: 'crew', friend2: 'crew' };
const OUTPUT = { width: 656, height: 800, border: 22 }; // cùng tỷ lệ với PHOTO_RATIO trong cast.js
const MAX_SIDE = 1400;

const canvas = $('#photo');
const context = canvas.getContext('2d');
const [size, save, message, snippet] = ['#size', '#save', '#message', '#snippet'].map((id) => $(id));
let photo = null;
let points = [];
let drawing = false;

const who = () => $('[name=who]:checked').value;

function trace(target) {
  target.beginPath();
  points.forEach(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    if (index === 0) target.moveTo((x + nextX) / 2, (y + nextY) / 2);
    else target.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  });
  target.closePath();
}

function drawPhoto() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (!photo) return;
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  if (points.length < 3) return;
  trace(context);
  context.lineWidth = canvas.width / 110;
  context.setLineDash([canvas.width / 40, canvas.width / 60]);
  context.strokeStyle = '#e5372b';
  context.stroke();
  context.setLineDash([]);
}

function refresh() {
  const current = config.cast[who()];
  current.size = Number(size.value);
  $('#preview-body').replaceChildren(scene(SCENES[who()]));
  $('#preview-bike').replaceChildren(scene('bike'));
  snippet.textContent = `${who()}: { face: 'assets/images/faces/${FILES[who()]}.png', size: ${size.value} },`;
  save.disabled = !current.face.startsWith('data:');
}

function cutOut() {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  if (points.length < 12 || width < canvas.width * 0.06 || height < canvas.height * 0.06) {
    message.textContent = 'Vòng khoanh nhỏ quá, bạn vẽ lại sát quanh đầu nhé.';
    points = [];
    drawPhoto();
    return;
  }
  const { border } = OUTPUT;
  const scale = Math.min((OUTPUT.width - border * 2) / width, (OUTPUT.height - border * 2) / height);
  const output = document.createElement('canvas');
  output.width = OUTPUT.width;
  output.height = OUTPUT.height;
  const pen = output.getContext('2d');
  // Căn giữa theo chiều ngang, cằm sát đáy
  pen.translate((OUTPUT.width - width * scale) / 2 - left * scale, OUTPUT.height - border - height * scale - top * scale);
  pen.scale(scale, scale);
  trace(pen);
  pen.lineJoin = 'round';
  pen.strokeStyle = '#1c1830';
  pen.lineWidth = (border * 2) / scale;
  pen.stroke();
  pen.strokeStyle = '#ffffff';
  pen.lineWidth = (border * 1.1) / scale;
  pen.stroke();
  pen.clip();
  pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
  config.cast[who()].face = output.toDataURL('image/png');
  message.textContent = 'Được rồi! Chưa ưng thì vẽ lại vòng khác.';
  refresh();
}

const position = (event) => {
  const box = canvas.getBoundingClientRect();
  return [((event.clientX - box.x) / box.width) * canvas.width, ((event.clientY - box.y) / box.height) * canvas.height];
};

canvas.addEventListener('pointerdown', (event) => {
  if (!photo) return;
  canvas.setPointerCapture(event.pointerId);
  drawing = true;
  points = [position(event)];
});
canvas.addEventListener('pointermove', (event) => {
  if (!drawing) return;
  const [x, y] = position(event);
  const [lastX, lastY] = points.at(-1);
  if (Math.hypot(x - lastX, y - lastY) < canvas.width / 120) return;
  points.push([x, y]);
  drawPhoto();
});
['pointerup', 'pointercancel'].forEach((name) => canvas.addEventListener(name, () => {
  if (!drawing) return;
  drawing = false;
  cutOut();
}));

$('#file').addEventListener('change', async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
  } catch {
    message.textContent = 'Không đọc được ảnh này. Hãy đổi sang JPG hoặc PNG (ảnh HEIC của iPhone cần đổi trước).';
    return;
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = image.naturalWidth * scale;
  canvas.height = image.naturalHeight * scale;
  photo = image;
  points = [];
  message.textContent = 'Giờ giữ chuột hoặc ngón tay, vẽ một vòng quanh đầu.';
  drawPhoto();
});

$('#who').addEventListener('change', () => {
  size.value = config.cast[who()].size;
  refresh();
});
size.addEventListener('input', refresh);
save.addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = config.cast[who()].face;
  link.download = `${FILES[who()]}.png`;
  link.click();
});
refresh();
