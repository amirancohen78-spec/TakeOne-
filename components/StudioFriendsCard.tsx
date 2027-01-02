"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

interface FriendProfile {
  id: string;
  full_name: string;
  primary_role: string | null;
  avatar_url: string | null;
}

export function StudioFriendsCard({ userId }: { userId: string }) {
  const { lang } = useLanguage();
  const [friends, setFriends] = useState<FriendProfile[]>([]);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    async function loadFriends() {
      const { data: dms } = await supabase
        .from("direct_messages")
        .select("sender_id, receiver_id")
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);

      const idsSet = new Set<string>();
      (dms || []).forEach((m) => {
        const otherId = m.sender_id === userId ? m.receiver_id : m.sender_id;
        if (otherId && otherId !== userId) idsSet.add(otherId);
      });

      const ids = Array.from(idsSet);
      if (ids.length === 0) return;

      const { data: profs } = await supabase
        .from("profiles")
        .select("id, full_name, primary_role, avatar_url")
        .in("id", ids);

      if (active) {
        setFriends((profs as FriendProfile[]) || []);
      }
    }

    void loadFriends();
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/80 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-amber-400">
          <Users className="h-5 w-5" />
          <h2 className="text-lg font-black text-white">
            {lang === "he"
              ? `החברים ואנשי הקשר שלי (${friends.length})`
              : `My Friends & Connections (${friends.length})`}
          </h2>
        </div>

        <Link
          href="/messages"
          className="text-xs font-bold text-amber-400 hover:underline"
        >
          {lang === "he" ? "לתיבת הדואר המלאה" : "Open Inbox"}
        </Link>
      </div>

      {friends.length === 0 ? (
        <p className="text-xs text-zinc-400">
          {lang === "he"
            ? "עדיין אין חברים ברשימה. ברגע שתשלח או תקבל הודעה בתיבת הדואר, איש הקשר יופיע כאן אוטומטית!"
            : "No connections yet. Once you send or receive a message, your contacts will appear here automatically."}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {friends.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-3.5"
            >
              <Link
                href={`/creator/${f.id}`}
                className="flex items-center gap-3 min-w-0 group"
              >
                {f.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.avatar_url}
                    alt={f.full_name}
                    className="h-10 w-10 rounded-full object-cover border border-amber-400/40 flex-shrink-0"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 font-black flex-shrink-0">
                    {f.full_name.charAt(0)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-xs font-black text-white group-hover:text-amber-300 transition">
                    {f.full_name}
                  </div>
                  <div className="truncate text-[11px] text-zinc-400">
                    {f.primary_role || "TakeOne Member"}
                  </div>
                </div>
              </Link>

              <Link
                href={`/messages?to=${f.id}`}
                title={lang === "he" ? "שלח הודעה" : "Send Message"}
                className="rounded-lg border border-white/15 bg-white/5 hover:bg-amber-500 hover:text-zinc-950 p-2 text-amber-400 transition flex-shrink-0"
              >
                <Mail className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
