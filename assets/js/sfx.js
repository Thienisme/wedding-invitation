/** Âm thanh vui tổng hợp bằng Web Audio, không cần file. Chỉ kêu khi khách đang để nhạc bật. */
import { config } from './config.js';
import { $ } from './utils.js';

let audio;

export const wantsSound = () => config.features.sound && $('#music')?.dataset.state === 'playing';

export function getAudio() {
  if (!window.AudioContext) return null;
  audio ??= new AudioContext();
  audio.resume();
  return audio;
}

function tone({ from, to, length, type = 'sine', volume = 0.12, delay = 0 }) {
  const context = getAudio();
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + length);
}

const sounds = {
  boing: () => tone({ from: 160, to: 620, length: 0.28, type: 'triangle' }),
  slap: () => { tone({ from: 900, to: 90, length: 0.09, type: 'square', volume: 0.1 }); tone({ from: 220, to: 60, length: 0.14 }); },
  horn: () => [0, 0.2].forEach((delay) => { tone({ from: 415, to: 410, length: 0.15, type: 'square', volume: 0.05, delay }); tone({ from: 523, to: 518, length: 0.15, type: 'square', volume: 0.05, delay }); }),
  sad: () => [392, 370, 349, 262].forEach((note, index) => tone({ from: note, to: note * 0.97, length: index === 3 ? 0.7 : 0.26, type: 'triangle', delay: index * 0.28 })),
  pop: () => tone({ from: 420, to: 1200, length: 0.07 }),
  fizz: () => tone({ from: 900, to: 70, length: 0.7, type: 'sawtooth', volume: 0.04 }),
};

export function play(name, { force = false } = {}) {
  if (force ? config.features.sound : wantsSound()) sounds[name]();
}
