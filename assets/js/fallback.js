/**
 * Lưới an toàn khi mạng yếu. Script thường, tải trước và độc lập với các module.
 *  - Khách bấm khi module chưa tải xong: ghi nhớ, invitation.js sẽ mở ngay khi sẵn sàng.
 *  - Module tải lỗi: tự tải lại trang một lần. Vẫn lỗi thì nút trở thành "Tải lại thiệp".
 */
(function () {
  var RETRY_KEY = 'invitation-retried';
  var root = document.documentElement;
  var failed = false;

  function storage(action, value) {
    try { return sessionStorage[action](RETRY_KEY, value); } catch (error) { return 'unavailable'; }
  }

  document.addEventListener('click', function (event) {
    var button = document.getElementById('open-button');
    if (root.classList.contains('js') || !button || !event.target.closest('#open-button, #crew')) return;
    if (failed) {
      window.location.reload();
      return;
    }
    root.dataset.openRequested = 'true';
    button.textContent = 'Đang mở…';
  });

  document.getElementById('main-script').addEventListener('error', function () {
    failed = true;
    if (!storage('getItem')) {
      storage('setItem', '1');
      window.location.reload();
      return;
    }
    document.getElementById('open-button').textContent = 'Tải lại thiệp';
  });

  window.addEventListener('load', function () {
    if (root.classList.contains('js')) storage('removeItem');
  });
}());
