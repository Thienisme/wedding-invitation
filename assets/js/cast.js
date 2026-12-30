/**
 * Dàn nhân vật chibi: mỗi người gồm ảnh thân và ảnh đầu tách rời, xếp lớp trong một SVG.
 * Có ảnh trong config.cast[...].face (đã tách nền) thì ảnh đó thay cho đầu vẽ.
 * Tọa độ tính theo pixel của tranh gốc, lấy từ lúc cắt ảnh trong assets/images/cast.
 */
import { config } from './config.js';

const SVG = 'http://www.w3.org/2000/svg';
const FOLDER = 'assets/images/cast/';

function node(tag, attributes = {}, ...children) {
  const element = document.createElementNS(SVG, tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  element.append(...children.filter(Boolean));
  return element;
}

const image = (href, [x, y, width, height], extra = {}) => node('image', { href, x, y, width, height, ...extra });
const art = (name, box) => image(`${FOLDER}${name}.webp`, box);

/** Chỗ đặt đầu trên thân: [trái, trên, rộng, cao], đo từ tranh gốc. mark: ký hiệu cảm xúc; left: đặt ký hiệu bên trái;
 * helmet: đội mũ bảo hiểm; tilt: độ nghiêng đầu; grow: chỉnh riêng cỡ đầu của cảnh. */
const spots = {
  fire: { at: [370, 184, 339, 434] },
  friend1: { at: [410, 257, 329, 432] },
  friend2: { at: [441, 214, 367, 487] },
  groom: { at: [381, 158, 349, 451], tilt: -4, mark: 'sweat' },
  bride: { at: [378, 176, 364, 478] },
  meetG: { at: [328, 158, 245, 323], tilt: -7, mark: 'sweat' },
  meetB: { at: [1243, 157, 241, 317], tilt: 5 },
  proposeG: { at: [277, 202, 225, 303], tilt: 8, mark: 'sweat' },
  proposeB: { at: [1363, 166, 226, 293], tilt: -8, mark: 'angry' },
  bikeB: { at: [464, 86, 215, 282], tilt: -8, helmet: true },
  bikeG: { at: [817, 219, 222, 295], tilt: 6, helmet: true },
  weddingG: { at: [283, 284, 272, 338], tilt: -12, mark: 'sweat', left: true, grow: 0.94 },
  weddingB: { at: [560, 153, 301, 382], tilt: 4, grow: 0.94 },
  chaseB: { at: [293, 176, 231, 296], tilt: 9, mark: 'angry' },
  chaseG: { at: [1193, 183, 218, 279], tilt: 13, mark: 'sweat' },
  portrait: { at: [519, 47, 493, 645], grow: 0.92 },
};

const INK = { stroke: '#1c1830', 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
/** Ký hiệu truyện tranh vẽ trong ô 100 x 100, đặt cạnh trán. */
const marks = {
  sweat: () => [
    node('path', { d: 'M38 8C58 38 62 50 54 62C45 74 27 72 21 58C16 45 26 32 38 8Z', fill: '#8fd6ff', ...INK }),
    node('path', { d: 'M80 46C91 63 93 70 88 77C82 84 72 82 69 74C67 67 73 60 80 46Z', fill: '#8fd6ff', ...INK }),
  ],
  angry: () => ['#fff', '#e5352b'].map((stroke, index) => node('path', {
    d: 'M38 10Q40 38 10 40M62 10Q60 38 90 40M38 90Q40 62 10 60M62 90Q60 62 90 60',
    fill: 'none', stroke, 'stroke-width': index ? 12 : 24, 'stroke-linecap': 'round',
  })),
};

function head(name, who) {
  const { at: [left, top, width, height], mark, left: onLeft, helmet, tilt = 0, grow = 1 } = spots[name];
  const { face, size = 1 } = config.cast[who];
  const center = left + width / 2;
  const chin = top + height * 1.04; // cằm đè nhẹ lên cổ áo nên không hở cổ
  const tall = height * (face ? 1.12 * size : 1.05) * grow;
  const box = [center - tall * 0.55, chin - tall, tall * 1.1, tall];
  return node('g', { transform: `rotate(${tilt} ${center} ${chin})` }, node('g', { class: 'head' },
    image(face || `${FOLDER}head-${who}.webp`, box, { preserveAspectRatio: 'xMidYMax meet' }),
    helmet && art('helmet', [center - tall * 0.44, chin - tall * 1.08, tall * 0.88, tall * 0.54]),
    mark && node('g', { transform: `translate(${center + tall * (onLeft ? -0.5 : 0.27)} ${chin - tall * 1.02}) scale(${tall * 0.0027})` }, ...marks[mark]())));
}

/** Cổ ngắn cũn, chỉ lộ ra lúc đầu nảy hoặc văng đi. */
function neck(name) {
  const { at: [left, top, width, height] } = spots[name];
  return node('rect', { x: left + width * 0.36, y: top + height * 0.8, width: width * 0.28, height: height * 0.32, rx: width * 0.1, fill: '#f0b98a', ...INK });
}

/** Nhân vật khách chọc được: cổ dưới cùng, rồi thân (nếu tách riêng được), đầu nằm trên. */
const actor = (who, name, body) => node('g', { class: 'actor', 'data-who': who }, body && neck(name), body, head(name, who));
const place = (x, y, scale, ...children) => node('g', { transform: `translate(${x} ${y}) scale(${scale})` }, ...children);

/** Miệng nòng pháo, kèm tia lửa chỉ hiện lúc bắn. */
const muzzle = (x, y, tilt = 0) => node('g', { transform: `translate(${x} ${y}) rotate(${tilt})` },
  node('path', { class: 'spark', d: 'M0 -92L14 -48L50 -68L32 -28L66 -8L-66 -8L-32 -28L-50 -68L-14 -48Z', fill: '#ffc52e', stroke: '#1c1830', 'stroke-width': 7, 'stroke-linejoin': 'round' }),
  node('circle', { class: 'muzzle', r: 3, fill: 'none' }));

const groomFire = () => [actor('groom', 'fire', art('fire', [136, 94, 813, 1310])), muzzle(284, 112, 12), muzzle(800, 112, -12)];
const groomCook = () => [actor('groom', 'groom', art('groom', [61, 85, 1110, 1152])), muzzle(272, 100, 15)];
const brideBoss = () => [actor('bride', 'bride', art('bride', [17, 52, 970, 1349]))];
const riders = () => [neck('bikeG'), neck('bikeB'), art('bike', [36, 21, 1401, 977]), actor('groom', 'bikeG'), actor('bride', 'bikeB')];

/** Cảnh dựng sẵn: khung nhìn, các lớp, và crop = cắt phần dưới khung nhìn. Dùng trong HTML bằng data-scene="tên". */
const scenes = {
  crew: { view: [0, 0, 1560, 1500], layers: () => [
    place(236, 0, 1, ...groomFire()),
    place(-88, 625, 0.72, actor('friend1', 'friend1', art('friend1', [140, 20, 1060, 1187])), muzzle(272, 40, 8)),
    place(752, 640, 0.72, actor('friend2', 'friend2', art('friend2', [81, 34, 1024, 1167])), muzzle(1025, 52, 8)),
  ] },
  bike: { view: [36, -50, 1401, 1048], layers: riders },
  ride: { view: [36, -50, 1401, 1048], layers: riders },
  groom: { view: [40, 0, 1150, 1240], crop: true, layers: groomCook },
  bride: { view: [0, 20, 1010, 1385], crop: true, layers: brideBoss },
  meet: { view: [40, 30, 1400, 800], layers: () => [actor('groom', 'meetG', art('meet-groom', [57, 155, 786, 664])), place(-125, 0, 1, actor('bride', 'meetB', art('meet-bride', [983, 87, 565, 732])))] },
  propose: { view: [10, 20, 1330, 800], layers: () => [actor('groom', 'proposeG', art('propose-groom', [22, 191, 785, 617])), place(-335, 0, 1, actor('bride', 'proposeB', art('propose-bride', [1179, 91, 450, 728])))] },
  wedding: { view: [15, 0, 1150, 1195], layers: () => [neck('weddingG'), neck('weddingB'), art('wedding', [28, 47, 1120, 1142]), actor('bride', 'weddingB'), actor('groom', 'weddingG')] },
  chase: { view: [25, 50, 1690, 780], layers: () => [actor('bride', 'chaseB', art('chase-bride', [36, 91, 821, 716])), actor('groom', 'chaseG', art('chase-groom', [795, 125, 914, 683]))] },
  face: { view: [105, -40, 1322, 1045], layers: () => [actor('groom', 'portrait', art('portrait', [111, 44, 1310, 954]))] },
  peek: { view: [120, -20, 845, 860], crop: true, layers: groomFire },
  moleGroom: { view: [265, -70, 1000, 1000], crop: true, layers: () => scenes.face.layers() },
  moleBride: { view: [160, 0, 800, 800], crop: true, layers: brideBoss },
};
['slipper', 'chicken', 'lixi', 'beer'].forEach((name) => {
  scenes[name] = { view: [0, 0, 200, 200], layers: () => [art(name, [0, 0, 200, 200])] };
});

let sequence = 0;

/** Dựng một cảnh thành phần tử <svg>. */
export function scene(name, label) {
  const { view, layers, crop } = scenes[name];
  const [x, y, width, height] = view;
  const svg = node('svg', { viewBox: view.join(' '), class: `scene scene--${name}`, ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) });
  if (!crop) {
    svg.append(...layers());
    return svg;
  }
  // Chỉ cắt cạnh dưới: đầu vẫn được phép văng lên khỏi khung
  sequence += 1;
  const id = `crop-${sequence}`;
  svg.append(
    node('clipPath', { id }, node('rect', { x: x - width, y: y - height * 2, width: width * 3, height: height * 3 })),
    node('g', { 'clip-path': `url(#${id})` }, ...layers()),
  );
  return svg;
}
