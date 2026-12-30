/** Pháo hoa ảo: một canvas phủ màn hình, chỉ chạy khi còn hạt đang bay. */
import { config } from './config.js';
import { getAudio } from './sfx.js';
import { el, prefersReducedMotion } from './utils.js';

const COLORS = ['#ff4a3d', '#ffc52e', '#ff8fa3', '#2fc7b8', '#ffffff', '#ff8a3d'];
const MAX_PARTICLES = 520; // giữ mượt trên điện thoại yếu
const GRAVITY = 260; // pixel mỗi giây bình phương
const random = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

let canvas;
let context;
let shells = [];
let particles = [];
let frame = 0;
let previous = 0;

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function setup() {
  canvas = el('canvas', { className: 'fireworks', 'aria-hidden': 'true' });
  context = canvas.getContext('2d');
  document.body.append(canvas);
  resize();
  window.addEventListener('resize', resize);
}

/** Vận tốc ban đầu của từng hạt quyết định hình của bông pháo. */
const shapes = {
  heart(count) {
    return Array.from({ length: count }, (_, index) => {
      const t = (index / count) * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3;
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      return [x / 16, y / 16];
    });
  },
  ball(count) {
    return Array.from({ length: count }, () => {
      const angle = random(0, Math.PI * 2);
      const power = Math.sqrt(random(0.05, 1));
      return [Math.cos(angle) * power, Math.sin(angle) * power];
    });
  },
  ring(count) {
    return Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2;
      const power = index % 2 ? 1 : 0.55;
      return [Math.cos(angle) * power, Math.sin(angle) * power];
    });
  },
};

function burst({ x, y, shape, size }) {
  const main = pick(COLORS);
  const second = pick(COLORS);
  const count = shape === 'heart' ? 44 : 52;
  if (particles.length + count > MAX_PARTICLES) return;
  shapes[shape](count).forEach(([vx, vy], index) => {
    const life = random(1.1, 1.7);
    particles.push({
      x, y, vx: vx * size * 2.3, vy: vy * size * 2.3, life, full: life,
      radius: random(2.4, 4.2), color: index % 3 ? main : second, heart: index % 6 === 0,
    });
  });
}

function drawHeart(x, y, r) {
  context.beginPath();
  context.moveTo(x, y + r);
  context.bezierCurveTo(x - r * 2, y - r * 0.4, x - r * 0.9, y - r * 1.7, x, y - r * 0.5);
  context.bezierCurveTo(x + r * 0.9, y - r * 1.7, x + r * 2, y - r * 0.4, x, y + r);
  context.fill();
}

function drawDot(x, y, r) {
  context.beginPath();
  context.arc(x, y, r, 0, Math.PI * 2);
  context.fill();
}

function draw(now) {
  const step = Math.min((now - previous) / 1000, 0.05);
  previous = now;
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);

  shells = shells.filter((shell) => {
    shell.age += step;
    if (shell.age < 0) return true;
    const progress = Math.min(shell.age / shell.flight, 1);
    const eased = 1 - (1 - progress) ** 2;
    const x = shell.from.x + (shell.to.x - shell.from.x) * eased;
    const y = shell.from.y + (shell.to.y - shell.from.y) * eased;
    context.strokeStyle = '#ffe08a';
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - (shell.to.x - shell.from.x) * 0.07 * (1 - progress), y - (shell.to.y - shell.from.y) * 0.1 * (1 - progress));
    context.lineTo(x, y);
    context.stroke();
    if (progress < 1) return true;
    burst({ ...shell, x, y });
    return false;
  });

  const drag = 0.12 ** step;
  particles = particles.filter((particle) => {
    particle.life -= step;
    if (particle.life <= 0) return false;
    particle.vx *= drag;
    particle.vy = particle.vy * drag + GRAVITY * step * 0.55;
    particle.x += particle.vx * step;
    particle.y += particle.vy * step;
    context.fillStyle = particle.color;
    const r = particle.radius * Math.min(1, (particle.life / particle.full) * 1.8);
    if (particle.heart) drawHeart(particle.x, particle.y, r * 1.7);
    else drawDot(particle.x, particle.y, r);
    return true;
  });

  frame = shells.length || particles.length ? requestAnimationFrame(draw) : 0;
}

/** Tiếng chíu rồi bùm, tổng hợp bằng Web Audio nên không cần file âm thanh. */
function playSound(delay, flight) {
  const audio = getAudio();
  if (!audio) return;
  const start = audio.currentTime + delay;
  const boom = start + flight;

  const whistle = audio.createOscillator();
  const whistleGain = audio.createGain();
  whistle.frequency.setValueAtTime(700, start);
  whistle.frequency.exponentialRampToValueAtTime(2100, boom);
  whistleGain.gain.setValueAtTime(0.0001, start);
  whistleGain.gain.linearRampToValueAtTime(0.025, start + flight * 0.5);
  whistleGain.gain.linearRampToValueAtTime(0.0001, boom);
  whistle.connect(whistleGain).connect(audio.destination);
  whistle.start(start);
  whistle.stop(boom);

  const noise = audio.createBufferSource();
  const buffer = audio.createBuffer(1, audio.sampleRate * 0.5, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 650;
  const noiseGain = audio.createGain();
  noiseGain.gain.value = 0.3;
  noise.buffer = buffer;
  noise.connect(filter).connect(noiseGain).connect(audio.destination);
  noise.start(boom);
}

/**
 * Bắn một quả. from, to: { x, y } theo khung nhìn; delay, flight tính bằng giây.
 * Khách bật giảm chuyển động thì không bắn.
 */
export function fire({ from, to, shape = pick(['heart', 'ball', 'ring']), delay = 0, sound = false }) {
  if (prefersReducedMotion() || document.hidden) return;
  if (!canvas) setup();
  const flight = random(0.5, 0.72);
  const size = Math.min(window.innerWidth, 620) * random(0.24, 0.34);
  const goal = to ?? { x: window.innerWidth * random(0.15, 0.85), y: window.innerHeight * random(0.12, 0.42) };
  shells.push({ from, to: goal, shape, size, flight, age: -delay });
  if (sound && config.features.sound) playSound(delay, flight);
  if (!frame) {
    previous = performance.now();
    frame = requestAnimationFrame(draw);
  }
}

/** Bắn từ mọi nòng pháo có trong một cảnh SVG. */
export function fireFrom(svg, { rounds = 1, sound = false, shape } = {}) {
  const muzzles = [...svg.querySelectorAll('.muzzle')].map((node) => node.getBoundingClientRect());
  for (let round = 0; round < rounds; round += 1) {
    muzzles.forEach((box, index) => {
      const x = box.x + box.width / 2;
      fire({
        from: { x, y: box.y },
        to: { x: Math.min(Math.max(x + random(-50, 50), 50), window.innerWidth - 50), y: window.innerHeight * random(0.1, 0.36) },
        delay: round * 0.55 + index * 0.13,
        shape,
        sound: sound && index % 2 === 0,
      });
    });
  }
  svg.classList.add('is-firing');
  clearTimeout(svg.firingTimer);
  svg.firingTimer = setTimeout(() => svg.classList.remove('is-firing'), rounds * 550 + 350);
}
