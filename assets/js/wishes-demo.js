/** Kho lời chúc trong bộ nhớ (Demo Mode). Tải lại trang là mất. Không bao giờ dùng ở Live Mode. */

const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();

const SAMPLES = [
  ['Khách mẫu 1', 'Chúc hai bạn trăm năm hạnh phúc, sớm có tin vui!'],
  ['Khách mẫu 2', 'Cỗ có gà luộc không để em còn nhịn sáng?'],
  ['Khách mẫu 3', 'Chúc cô dâu chú rể một đời bình an, một nhà ấm áp.'],
  ['Khách mẫu 4', 'Chú rể nhớ rửa bát xong rồi hẵng đi uống nha!\nHẹn gặp ở tiệc cưới.'],
  ['Khách mẫu 5', 'Nhìn hai đứa mà thấy vui quá. Chúc hai em luôn nắm tay nhau thật chặt, ngày nào cũng là ngày đầu.'],
  ['Khách mẫu 6', 'Thế là phố mình mất một tay chơi.'],
];

export function createDemoStore() {
  let sequence = 0;
  let listener = null;
  const create = (name, message, createdAt) => {
    sequence += 1;
    return { id: `demo-${sequence}`, name, message, created_at: createdAt };
  };
  const wishes = SAMPLES.map(([name, message], index) => create(name, message, minutesAgo(12 + index * 95)));

  return {
    async list(limit) {
      return wishes.slice(0, limit);
    },
    async add({ name, message }) {
      await new Promise((resolve) => { setTimeout(resolve, 500); }); // để thấy được trạng thái đang gửi
      const wish = create(name, message, new Date().toISOString());
      wishes.unshift(wish);
      listener?.onUpsert(wish);
    },
    async subscribe(callbacks) {
      listener = callbacks;
      callbacks.onStatus(true);
      return () => { listener = null; };
    },
  };
}
