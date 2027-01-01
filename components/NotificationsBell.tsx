"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: "credit_request" | "new_content" | "review_received" | "general";
  reference_id: string | null;
  is_read: boolean;
  created_at: string;
}

export function NotificationsBell({ userId }: { userId: string }) {
  const { lang } = useLanguage();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    async function loadNotifications() {
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(15);

      if (active) {
        setItems((data as NotificationRow[]) || []);
      }
    }

    void loadNotifications();
    return () => {
      active = false;
    };
  }, [userId]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  async function handleMarkAllRead() {
    if (unreadCount === 0) return;
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  function resolveHref(n: NotificationRow): string {
    if (n.type === "credit_request") return "/studio";
    if (n.reference_id) return `/watch/${n.reference_id}`;
    return "/studio";
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={lang === "he" ? "התראות" : "Notifications"}
        className="relative inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 p-2 text-zinc-300 hover:text-amber-400 hover:border-amber-400/40 transition cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-black text-zinc-950">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl border border-white/15 bg-zinc-900 p-4 shadow-2xl z-50 space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <span className="text-xs font-black text-white">
              {lang === "he" ? "התראות ועדכונים" : "Notifications"}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>{lang === "he" ? "סמן הכל כנקרא" : "Mark all read"}</span>
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-400">
              {lang === "he"
                ? "אין התראות חדשות כרגע."
                : "No notifications yet."}
            </p>
          ) : (
            <div className="max-h-80 overflow-y-auto space-y-2">
              {items.map((n) => (
                <Link
                  key={n.id}
                  href={resolveHref(n)}
                  onClick={() => setOpen(false)}
                  className={`block rounded-xl border p-3 text-xs transition ${
                    n.is_read
                      ? "border-white/5 bg-black/30 text-zinc-400"
                      : "border-amber-400/30 bg-amber-500/10 text-white"
                  }`}
                >
                  <div className="font-extrabold text-amber-300">{n.title}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed">
                    {n.message}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
