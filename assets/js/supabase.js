/** Xác định chế độ hoạt động và khởi tạo Supabase Client (chỉ ở Live Mode). */
import { config } from './config.js';

// Phiên bản cố định kèm SRI. Khi nâng cấp phải đổi cả hai giá trị, xem docs/DATABASE.md.
const LIBRARY_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js';
const LIBRARY_INTEGRITY = 'sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7';
const LOAD_TIMEOUT_MS = 20000;

let clientPromise = null;

function isPublicKey(key) {
  if (/^sb_publishable_\S+$/.test(key)) return true;
  // Key kiểu cũ là JWT: chỉ chấp nhận role "anon".
  try {
    const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).role === 'anon';
  } catch {
    return false;
  }
}

function isProjectUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.pathname === '/' && !url.search;
  } catch {
    return false;
  }
}

/** @returns {{ mode: 'demo' | 'live' | 'invalid', reason?: string }} */
export function getConnectionMode({ url = '', publishableKey = '' } = config.supabase) {
  const [projectUrl, key] = [url.trim(), publishableKey.trim()];
  if (!projectUrl && !key) return { mode: 'demo' };
  if (!projectUrl) return { mode: 'invalid', reason: 'Thiếu supabase.url trong config.js.' };
  if (!key) return { mode: 'invalid', reason: 'Thiếu supabase.publishableKey trong config.js.' };
  if (!isProjectUrl(projectUrl)) {
    return { mode: 'invalid', reason: 'supabase.url phải có dạng https://<project-ref>.supabase.co, không kèm đường dẫn phía sau.' };
  }
  if (!isPublicKey(key)) {
    return { mode: 'invalid', reason: 'supabase.publishableKey không phải Publishable Key. Nếu bạn vừa dán Secret Key, hãy thu hồi key đó ngay trong Supabase Dashboard.' };
  }
  return { mode: 'live' };
}

function loadLibrary() {
  if (window.supabase?.createClient) return Promise.resolve(window.supabase);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => finish(new Error('Hết thời gian tải thư viện Supabase')), LOAD_TIMEOUT_MS);
    function finish(error) {
      clearTimeout(timer);
      if (!error) return resolve(window.supabase);
      script.remove();
      return reject(error);
    }
    script.src = LIBRARY_URL;
    script.integrity = LIBRARY_INTEGRITY;
    script.crossOrigin = 'anonymous';
    script.onload = () => finish(window.supabase?.createClient ? null : new Error('Thư viện Supabase không hợp lệ'));
    script.onerror = () => finish(new Error('Không tải được thư viện Supabase'));
    document.head.append(script);
  });
}

/** Trả về cùng một client cho mọi lần gọi. Nếu tải thất bại, lần gọi sau sẽ thử lại. */
export function getSupabaseClient() {
  clientPromise ??= loadLibrary()
    .then(({ createClient }) => createClient(
      new URL(config.supabase.url.trim()).origin,
      config.supabase.publishableKey.trim(),
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    ))
    .catch((error) => {
      clientPromise = null;
      throw error;
    });
  return clientPromise;
}
