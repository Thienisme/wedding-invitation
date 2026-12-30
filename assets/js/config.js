/**
 * CẤU HÌNH THIỆP CƯỚI
 * Đây là file duy nhất cần sửa để dùng lại website cho đám cưới khác.
 *
 * Quy tắc:
 *  - Thời gian viết dạng 'YYYY-MM-DDTHH:mm:ss+07:00' (+07:00 là giờ Việt Nam).
 *  - Đường dẫn ảnh, nhạc viết tương đối, không có dấu / ở đầu.
 *  - Khi đổi tên hoặc ngày cưới, nhớ sửa cả các thẻ <title>, description và og:*
 *    trong index.html (Zalo, Facebook không đọc được file này).
 */

const WEDDING_TIME = '2027-01-02T16:00:00+07:00';

const GROOM_HOME = {
  venue: 'Tư gia nhà trai',
  address: 'Số 99, đường 16, khu Cả, thôn Xuân Kỳ, xã Sóc Sơn, Hà Nội',
  // Dán link chia sẻ từ Google Maps. Để trống thì website tự tạo link chỉ đường theo địa chỉ.
  mapUrl: '',
};

const BRIDE_HOME = {
  venue: 'Tư gia nhà gái',
  address: 'Số 5, đường Lương Châu, xóm 1, thôn Lương Châu, xã Sóc Sơn, Hà Nội',
  mapUrl: '',
};

export const config = {
  /* ---------- Cô dâu, chú rể ---------- */
  couple: {
    bride: {
      fullName: 'Nguyễn Thị Thanh Thanh',
      shortName: 'Thanh Thanh',
      title: 'Nóc nhà tương lai',
      bio: 'Giữ thẻ lương, giữ remote và giữ luôn trái tim chú rể.',
      // Chỉ số vui: value từ 0 đến 100, note hiện thay cho con số (có thể bỏ)
      stats: [
        { label: 'Độ xinh', value: 100, note: 'vượt khung' },
        { label: 'Quyền lực', value: 100 },
        { label: 'Biết mình muốn ăn gì', value: 4 },
      ],
    },
    groom: {
      fullName: 'Lê Văn Nam',
      shortName: 'Lê Nam',
      title: 'Boy phố cấp 99, vừa giải nghệ',
      bio: 'Từng ngầu nhất phố, giờ đi đâu cũng phải xin phép.',
      stats: [
        { label: 'Độ ngầu', value: 99 },
        { label: 'Nghe lời vợ', value: 100, note: 'tối đa' },
        { label: 'Rửa bát', value: 12, note: 'đang học' },
      ],
    },
  },

  /* ---------- Đầu thật cho nhân vật ----------
   * Mở http://localhost:5500/gan-mat.html để khoanh đầu từ ảnh và lấy file PNG.
   * face: file PNG đã tách nền, vd 'assets/images/faces/chu-re.png'. Để '' thì tạm dùng đầu vẽ.
   * size: đầu to hay nhỏ, vd 1.2. */
  cast: {
    groom: { face: 'assets/images/faces/chu-re.webp', size: 1.15 },
    bride: { face: 'assets/images/faces/co-dau.webp', size: 1.02 },
    friend1: { face: 'assets/images/faces/ban-toc-vang.webp', size: 1.15 }, // áo hoa, bên trái
    friend2: { face: 'assets/images/faces/ban-toc-cam.webp', size: 1.15 }, // áo ba lỗ, bên phải
  },

  /* ---------- Trò đùa ---------- */
  jokes: {
    // Lời thoại khi khách chọc vào nhân vật, đọc lần lượt rồi quay lại từ đầu
    poke: {
      groom: ['Ê! Vest thuê đấy, đừng sờ.', 'Chọc nữa anh méc vợ.', 'Vợ ơi, có người chọc anh!', 'Rơi cả đầu rồi đây này!', 'Đi cỗ nhớ mang phong bì, đừng mang người yêu cũ.'],
      bride: ['Chọc chồng chị thì được, chọc chị thì không.', 'Lương tháng này chị giữ rồi nhé.', 'Em ăn gì cũng được. Trừ mấy món anh vừa kể.', 'Chị đang tìm đôi dép...', 'Ảnh này chị chưa duyệt, xóa đi.'],
      friend1: ['Em chỉ đến ăn cỗ thôi.', 'Bàn nào có thanh huệ thì xếp em vào.', 'Không thì Trần Thu Trang cũng được', 'Nó hứa bao em chầu trà đá từ đời nào rồi.'],
      friend2: ['Bao giờ tới lượt em?', 'Kính này đeo để giấu nước mắt.', 'Nam ơi, trả tao 200 nghìn!', 'Nhà gái còn ai chưa có đôi không?'],
    },
    // Chữ nảy lên khi khách nhấp vào chỗ trống
    clicks: ['BÙM!', 'BỐP!', 'CHỤT!', 'Á HỰ!', 'KENG!', 'DZÔ!', 'ỐI DỒI ÔI!', 'QUÁC!', 'TÉT!'],
    // Tin nhắn nhóm chat hiện dần khi khách cuộn trang
    chat: [
      ['Nhóm "Hội ế bền vững"', 'Nam đã rời khỏi nhóm.'],
      ['Tí áo hoa', 'Ủa nó lấy vợ thật à? Tưởng nói chơi?'],
      ['Tèo kính râm', 'Ai đi cỗ cho quá giang với, em trả bằng tình cảm.'],
      ['Mẹ chú rể', 'Con ơi, đi đôi giày tử tế vào. Dép tổ ong là không được!'],
      ['Chú rể', 'Mẹ yên tâm, con mua đôi dép mới rồi.'],
    ],
    idle: 'Ngủ gật rồi à? Cuộn tiếp đi chứ!',
    awayTitle: 'Ê, đi đâu đấy? Quay lại ăn cỗ!',
    fizzle: 'Ủa... xịt rồi?',
    // Nút cấm bấm: chữ trên nút sau mỗi lần bấm
    danger: ['TUYỆT ĐỐI ĐỪNG BẤM', 'ĐÃ BẢO ĐỪNG BẤM MÀ!', 'BẤM NỮA LÀ CÓ CHUYỆN', 'THÔI XIN ĐẤY'],
    dangerShout: 'ĐÃ BẢO LÀ ĐỪNG BẤM!',
  },

  /* ---------- Trò chơi đập dép: [điểm tối thiểu, lời phán] ---------- */
  game: {
    seconds: 15,
    ranks: [
      [0, 'Tay này chỉ hợp ngồi bóc lạc.'],
      [6, 'Khá đấy! Đủ trình ngồi mâm trên.'],
      [12, 'Cao thủ! Cô dâu muốn nhận bạn làm đệ tử.'],
      [18, 'Chú rể xin đầu hàng và đi rửa bát ngay.'],
    ],
  },

  /* ---------- Hai bên gia đình ---------- */
  families: {
    groom: {
      title: 'Nhà trai',
      parents: ['Ông Lê Văn Sơn', 'Bà Đỗ Thị Thuần'],
      address: 'Thôn Xuân Kỳ, Sóc Sơn, Hà Nội',
    },
    bride: {
      title: 'Nhà gái',
      parents: ['Ông Nguyễn Văn Chín', 'Bà Nguyễn Thị Xuân'],
      address: 'Thôn Lương Châu, Sóc Sơn, Hà Nội',
    },
  },

  /* ---------- Lễ cưới (dùng cho hero, lời mời, đếm ngược, footer) ---------- */
  wedding: {
    dateTime: WEDDING_TIME,
    // Ngày âm lịch không tự tính. Để '' nếu không muốn hiển thị.
    lunarDate: 'Tức ngày 25 tháng 11 năm Bính Ngọ',
    ...GROOM_HOME,
  },

  /* ---------- Câu chữ ---------- */
  texts: {
    guests: 'cô bác, anh em, bạn bè', // lời mời chung cho mọi khách
    openingAsk: 'châm ngòi giúp chú rể!',
    openingShout: 'Bà con ơi, Nam lấy vợ rồi!',
    heroTitle: 'Boy phố lấy vợ!',
    countdownTitle: 'Chú rể còn được tự do',
    invitation: 'tới dự bữa tiệc chung vui cùng gia đình chúng mình',
    countdownToday: 'Hôm nay là ngày cưới của chúng mình!',
    countdownFinished: 'Hôn lễ đã diễn ra. Cảm ơn bạn đã là một phần của ngày đặc biệt này.',
    thanks: 'Sự hiện diện và lời chúc của bạn là món quà quý nhất với chúng mình. Cảm ơn bạn thật nhiều.',
  },

  /* ---------- Chuyện tình yêu ---------- */
  // scene: meet (quán trà đá), ride (đi xe máy), propose (cầu hôn), wedding (ngày cưới)
  story: [
    {
      date: 'Tập 1',
      title: 'Gặp nhau',
      scene: 'meet',
      bubble: 'Ghế này có ai ngồi chưa em?',
      text: 'Quán trà đá đầu ngõ. Anh gọi hai ly, run quá nên đổ hết cả hai.',
    },
    {
      date: 'Tập 2',
      title: 'Yêu nhau',
      scene: 'ride',
      bubble: 'Ôm chặt vào, anh chạy 20 cây số một giờ đấy!',
      text: 'Chở nhau đi khắp phố, hết không biết bao nhiêu bình xăng mới dám nói thương.',
    },
    {
      date: 'Tập 3',
      title: 'Lời cầu hôn',
      scene: 'propose',
      bubble: 'Để em xem thái độ đã.',
      text: 'Anh định quỳ một gối cho lãng mạn, nhưng ngồi xổm quen rồi. Hoa hết hàng nên thay bằng bó hành.',
    },
    {
      date: 'Tập cuối',
      title: 'Ngày cưới',
      scene: 'wedding',
      bubble: 'Hết đường lui rồi nha!',
      text: 'Phố mất một tay chơi, nhà có thêm một người rửa bát. Mong bạn tới chứng kiến.',
    },
  ],

  /* ---------- Hỏi vui (không gửi hay lưu câu trả lời) ---------- */
  attend: {
    // Nút từ chối đổi chữ qua từng lần bấm, lần cuối thì thành đồng ý.
    refusals: ['Thật không đó?', 'Cỗ ngon lắm nha', 'Có cả gà luộc', 'Thôi được, tôi đi!'],
    accepted: 'Chốt kèo! Nút này chỉ để vui thôi, bạn nhớ nhắn riêng cho cô dâu chú rể để giữ chỗ nhé.',
  },

  /* ---------- Sự kiện ---------- */
  events: [
    { name: 'Tiệc nhà trai', icon: 'toast', dateTime: WEDDING_TIME, ...GROOM_HOME }, // icon: home, rings hoặc toast
    { name: 'Tiệc nhà gái', icon: 'home', dateTime: WEDDING_TIME, ...BRIDE_HOME },
  ],

  /* ---------- Album: width và height là kích thước thật của file ảnh ---------- */
  gallery: [
    { src: 'assets/images/gallery/01.webp', width: 800, height: 1200, alt: 'Tranh minh họa: cô dâu bế bổng chú rể' },
    { src: 'assets/images/gallery/02.webp', width: 800, height: 1200, alt: 'Tranh minh họa: cô dâu cầm thẻ lương và chiếc dép' },
    { src: 'assets/images/gallery/03.webp', width: 1200, height: 800, alt: 'Tranh minh họa: cặp đôi trên xe máy' },
    { src: 'assets/images/gallery/04.webp', width: 800, height: 1200, alt: 'Tranh minh họa: chú rể đeo tạp dề rửa bát' },
    { src: 'assets/images/gallery/08.webp', width: 800, height: 1200, alt: 'Tranh minh họa: chú rể ú òa' },
    { src: 'assets/images/gallery/05.webp', width: 1200, height: 800, alt: 'Tranh minh họa: quán trà đá ngày đầu gặp nhau' },
    { src: 'assets/images/gallery/06.webp', width: 1200, height: 800, alt: 'Tranh minh họa: hội bạn thân bắn pháo hoa' },
    { src: 'assets/images/gallery/07.webp', width: 1200, height: 800, alt: 'Tranh minh họa: màn cầu hôn ngồi xổm' },
  ],

  /* ---------- Nhạc nền ---------- */
  music: {
    src: 'assets/audio/background.mp3',
    volume: 0.5, // 0 đến 1. iPhone bỏ qua giá trị này và dùng âm lượng của máy.
  },

  /* ---------- Mừng cưới ----------
   * Chưa có thông tin thật. Điền đủ bank, accountNumber, accountName và ảnh QR
   * trước khi gửi thiệp, hoặc đặt features.gift = false để ẩn cả section. */
  gifts: [
    { label: 'Mừng cô dâu', qrImage: 'assets/images/qr-placeholder.svg', bank: '', accountNumber: '', accountName: '' },
    { label: 'Mừng chú rể', qrImage: 'assets/images/qr-placeholder.svg', bank: '', accountNumber: '', accountName: '' },
  ],

  /* ---------- Lời chúc ---------- */
  wishes: {
    limit: 50, // số lời chúc mới nhất được hiển thị (tối đa 50)
    scrollSpeed: 26, // pixel mỗi giây
    cooldownSeconds: 15, // thời gian chờ giữa hai lần gửi trên cùng trình duyệt
  },

  /* ---------- Lời chúc trôi kiểu livestream ---------- */
  live: {
    everySeconds: 2.8, // khoảng cách giữa hai lời chúc
  },

  /* ---------- Bật hoặc tắt từng phần ---------- */
  features: {
    story: true,
    countdown: true,
    gallery: true,
    guestbook: true, // lời chúc trôi trên màn hình như livestream, kèm khung viết lời chúc
    gift: false, // đang ẩn phần mừng cưới; muốn hiện lại thì điền gifts ở trên rồi đổi thành true
    music: true,
    attend: true, // câu hỏi vui "Hôm đó bạn rảnh chứ?"
    blast: true, // nút bắn pháo hoa ở góc trái
    game: true, // trò đập dép bắt chú rể trốn rửa bát
    danger: true, // nút "tuyệt đối đừng bấm"
    pranks: true, // chọc nhân vật, chữ nảy khi nhấp chuột, tin nhắn nhóm chat, con trỏ hình dép
    sound: true, // tiếng pháo và tiếng động, chỉ kêu khi khách đang bật nhạc
  },

  /* ---------- Supabase ----------
   * Để trống cả hai: Demo Mode, lời chúc chỉ nằm trong bộ nhớ trình duyệt.
   * Điền cả hai: Live Mode. Chỉ dùng Publishable Key (sb_publishable_...).
   * TUYỆT ĐỐI KHÔNG dán Secret Key hoặc service_role key vào đây. */
  supabase: {
    url: 'https://rtyvlsmnviqaueqzwuhj.supabase.co',
    publishableKey: 'sb_publishable_qutV8JhOT2OQNQHXWTREsw_xwV0SYC6',
  },
};
