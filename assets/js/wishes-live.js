/** Kho lời chúc trên Supabase (Live Mode). Cùng giao diện với wishes-demo.js. */
import { getSupabaseClient } from './supabase.js';

// Không yêu cầu is_approved: khách không có quyền đọc cột này, RLS đã tự lọc.
const COLUMNS = 'id,name,message,created_at';

export function createLiveStore() {
  return {
    async list(limit, signal) {
      const client = await getSupabaseClient();
      const { data, error } = await client
        .from('wishes')
        .select(COLUMNS)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit)
        .abortSignal(signal);
      if (error) throw error;
      return data;
    },

    /** Chỉ gửi name và message. Không gọi .select() vì không cần đọc lại dòng vừa ghi. */
    async add({ name, message }, signal) {
      const client = await getSupabaseClient();
      const { error } = await client.from('wishes').insert({ name, message }).abortSignal(signal);
      if (error) throw error;
    },

    /** Mở một kênh Realtime và trả về hàm hủy. */
    async subscribe({ onUpsert, onRemove, onStatus }) {
      const client = await getSupabaseClient();
      let active = true;
      const channel = client
        .channel('wishes-feed')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'wishes' }, (payload) => {
          if (!active) return;
          if (payload.eventType === 'DELETE') onRemove(payload.old?.id);
          else onUpsert(payload.new);
        })
        .subscribe((status, error) => {
          if (!active) return;
          if (error) console.warn('[wishes] Realtime:', status, error.message);
          onStatus(status === 'SUBSCRIBED');
        });
      return () => {
        active = false;
        return client.removeChannel(channel);
      };
    },
  };
}
