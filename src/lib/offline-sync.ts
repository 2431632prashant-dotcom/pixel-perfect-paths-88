// Uploads trips that were planned offline once the user is back online and signed in.
import { supabase } from "@/integrations/supabase/client";
import { listOffline, removeOffline, saveOffline } from "./offline";
import type { Trip } from "./trips";

export async function syncPendingTrips(): Promise<number> {
  if (!navigator.onLine) return 0;
  const pending = (await listOffline()).filter((t) => t.pendingSync);
  let synced = 0;
  for (const t of pending) {
    const { id, created_at: _c, updated_at: _u, user_id: _uid, savedAt: _s, pendingSync: _p, ...rest } = t;
    const { data, error } = await supabase.from("trips").insert({ ...rest, itinerary: rest.itinerary as never }).select("*").single();
    if (error || !data) continue;
    await removeOffline(id);
    await saveOffline(data as unknown as Trip);
    synced++;
  }
  return synced;
}
