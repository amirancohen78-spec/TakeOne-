"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Send, User } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

interface DmRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

interface PeerProfile {
  id: string;
  full_name: string;
  primary_role: string | null;
  avatar_url: string | null;
}

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPeerId = searchParams.get("to");
  const { lang } = useLanguage();

  const [myId, setMyId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DmRow[]>([]);
  const [peers, setPeers] = useState<Record<string, PeerProfile>>({});
  const [activePeerId, setActivePeerId] = useState<string | null>(
    initialPeerId,
  );
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;

    async function loadInbox() {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData.user?.id;
      if (!uid) {
        router.push("/login");
        return;
      }
      if (active) setMyId(uid);

      const { data: dmList } = await supabase
        .from("direct_messages")
        .select("*")
        .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
        .order("created_at", { ascending: true });

      const allMsgs = (dmList as DmRow[]) || [];
      const peerIdSet = new Set<string>();
      allMsgs.forEach((m) => {
        peerIdSet.add(m.sender_id === uid ? m.receiver_id : m.sender_id);
      });
      if (initialPeerId && initialPeerId !== uid) {
        peerIdSet.add(initialPeerId);
      }

      const ids = Array.from(peerIdSet);
      const profileMap: Record<string, PeerProfile> = {};

      if (ids.length > 0) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, full_name, primary_role, avatar_url")
          .in("id", ids);

        ((profs as PeerProfile[]) || []).forEach((p) => {
          profileMap[p.id] = p;
        });
      }

      if (active) {
        setMessages(allMsgs);
        setPeers(profileMap);
        if (!activePeerId && ids.length > 0) {
          setActivePeerId(initialPeerId || ids[0]);
        }
        setLoading(false);
      }
    }

    void loadInbox();
    return () => {
      active = false;
    };
  }, [initialPeerId, router, activePeerId]);

  useEffect(() => {
    if (!myId || !activePeerId) return;
    void supabase
      .from("direct_messages")
      .update({ is_read: true })
      .eq("receiver_id", myId)
      .eq("sender_id", activePeerId)
      .eq("is_read", false);
  }, [myId, activePeerId, messages.length]);

  const threadMessages = useMemo(() => {
    if (!myId || !activePeerId) return [];
    return messages.filter(
      (m) =>
        (m.sender_id === myId && m.receiver_id === activePeerId) ||
        (m.sender_id === activePeerId && m.receiver_id === myId),
    );
  }, [messages, myId, activePeerId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [threadMessages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!myId || !activePeerId || !draft.trim()) return;
    setSending(true);

    const text = draft.trim();
    const { data: inserted, error } = await supabase
      .from("direct_messages")
      .insert({
        sender_id: myId,
        receiver_id: activePeerId,
        content: text,
      })
      .select("*")
      .single();

    if (!error && inserted) {
      setMessages((prev) => [...prev, inserted as DmRow]);
      setDraft("");

      await supabase.from("notifications").insert({
        user_id: activePeerId,
        title:
          lang === "he"
            ? "הודעה פרטית חדשה בתיבת הדואר"
            : "New Direct Message in Inbox",
        message: text.slice(0, 80),
        type: "general",
        reference_id: null,
      });
    }
    setSending(false);
  }
  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-zinc-400">
        {lang === "he" ? "טוען תיבת דואר..." : "Loading inbox..."}
      </div>
    );
  }

  const peerList = Object.values(peers);
  const currentPeer = activePeerId ? peers[activePeerId] : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center gap-2.5">
        <Mail className="h-6 w-6 text-amber-400" />
        <h1 className="text-2xl font-black text-white">
          {lang === "he" ? "תיבת דואר ושיחות (Inbox)" : "Messages & Inbox"}
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 min-h-[520px]">
        {/* רשימת שיחות */}
        <aside className="lg:col-span-4 rounded-2xl border border-white/10 bg-zinc-900/80 p-3 space-y-1.5">
          {peerList.length === 0 ? (
            <p className="p-6 text-center text-xs text-zinc-400">
              {lang === "he"
                ? "אין שיחות עדיין. היכנסו לעמוד של יוצר או איש צוות ולחצו 'שלח הודעה'."
                : "No conversations yet. Visit any creator profile and click 'Send Message'."}
            </p>
          ) : (
            peerList.map((peer) => {
              const isSelected = peer.id === activePeerId;
              const unread = messages.some(
                (m) =>
                  m.sender_id === peer.id &&
                  m.receiver_id === myId &&
                  !m.is_read,
              );
              return (
                <button
                  key={peer.id}
                  type="button"
                  onClick={() => setActivePeerId(peer.id)}
                  className={`flex w-full items-center justify-between rounded-xl p-3 text-right transition cursor-pointer ${
                    isSelected
                      ? "bg-amber-500/20 border border-amber-400/40 text-white"
                      : "hover:bg-white/5 text-zinc-300"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {peer.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={peer.avatar_url}
                        alt={peer.full_name}
                        className="h-10 w-10 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 font-black flex-shrink-0">
                        {peer.full_name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold">
                        {peer.full_name}
                      </div>
                      <div className="truncate text-[10px] text-zinc-400">
                        {peer.primary_role || "TakeOne Member"}
                      </div>
                    </div>
                  </div>
                  {unread && (
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400 flex-shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </aside>

        {/* חלון השיחה */}
        <section className="lg:col-span-8 flex flex-col justify-between rounded-2xl border border-white/10 bg-zinc-900/80 overflow-hidden">
          {currentPeer ? (
            <>
              <div className="flex items-center justify-between border-b border-white/10 bg-black/40 px-5 py-3.5">
                <Link
                  href={`/creator/${currentPeer.id}`}
                  className="flex items-center gap-2.5 hover:text-amber-400 transition"
                >
                  <User className="h-4 w-4 text-amber-400" />
                  <span className="text-sm font-black text-white">
                    {currentPeer.full_name}
                  </span>
                </Link>
                <span className="text-[11px] text-zinc-400">
                  {currentPeer.primary_role || ""}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[380px]">
                {threadMessages.length === 0 ? (
                  <p className="py-12 text-center text-xs text-zinc-500">
                    {lang === "he"
                      ? `התחילו שיחה מקצועית עם ${currentPeer.full_name}...`
                      : `Start a conversation with ${currentPeer.full_name}...`}
                  </p>
                ) : (
                  threadMessages.map((msg) => {
                    const isMine = msg.sender_id === myId;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMine ? "justify-start" : "justify-end"}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                            isMine
                              ? "bg-amber-500 text-zinc-950 font-bold"
                              : "bg-zinc-800 text-zinc-100 border border-white/10"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-white/10 bg-black/40 p-3.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    lang === "he" ? "כתבו הודעה..." : "Write a message..."
                  }
                  className="flex-1 rounded-xl border border-white/15 bg-zinc-950 px-4 py-2.5 text-xs text-white focus:border-amber-400/50 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-5 py-2.5 text-xs font-black text-zinc-950 cursor-pointer disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{lang === "he" ? "שלח" : "Send"}</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-10 text-xs text-zinc-500">
              {lang === "he"
                ? "בחרו שיחה מהרשימה כדי להציג הודעות"
                : "Select a conversation to view messages"}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs text-zinc-400">...</div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
