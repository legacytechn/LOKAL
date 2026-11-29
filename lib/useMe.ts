"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Me = { id: string; full_name: string | null; role: string; avatar_url: string | null; is_verified: boolean; is_admin: boolean; onboarded?: boolean };
type State = { ready: boolean; me: Me | null; unread: number };

let state: State = { ready: false, me: null, unread: 0 };
const listeners = new Set<(s: State) => void>();
let started = false;
let channel: any = null;
let channelUid = "";

function emit(next: State) {
  state = next;
  listeners.forEach((l) => l(next));
}

async function refreshUnread() {
  if (!state.me) return;
  const uid = state.me.id;
  const { data } = await createClient().from("conversations").select("user_id,last_message_at,last_sender_id,user_last_read_at,agent_last_read_at").not("last_message_at", "is", null);
  const n = (data ?? []).filter((c: any) => c.last_sender_id !== uid && new Date(c.last_message_at) > new Date(uid === c.user_id ? c.user_last_read_at : c.agent_last_read_at)).length;
  emit({ ...state, unread: n });
}

function syncChannel() {
  const supabase = createClient();
  const uid = state.me?.id ?? "";
  if (uid === channelUid) return;
  if (channel) { supabase.removeChannel(channel); channel = null; }
  channelUid = uid;
  if (uid) {
    channel = supabase
      .channel("unread-" + uid + "-" + Math.random().toString(36).slice(2))
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, refreshUnread)
      .subscribe();
    refreshUnread();
  }
}

export async function refreshMe() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    emit({ ready: true, me: null, unread: 0 });
    return syncChannel();
  }
  const { data: p } = await supabase.from("profiles").select("id,full_name,role,avatar_url,is_verified,is_admin,onboarded").eq("id", data.user.id).single();
  emit({ ...state, ready: true, me: (p as Me) ?? null });
  syncChannel();
}

export function useMe() {
  const [s, setS] = useState<State>({ ready: false, me: null, unread: 0 });
  useEffect(() => {
    listeners.add(setS);
    setS(state);
    if (!started) {
      started = true;
      refreshMe();
      createClient().auth.onAuthStateChange((event) => {
        if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") setTimeout(refreshMe, 0);
      });
    }
    return () => { listeners.delete(setS); };
  }, []);
  return s;
}
