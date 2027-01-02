"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Clapperboard,
  ExternalLink,
  Film,
  Globe,
  LogOut,
  Mail,
  PlusCircle,
  Shield,
  User,
} from "lucide-react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";
import { NotificationsBell } from "@/components/NotificationsBell";
import { GlobalSearchBar } from "@/components/GlobalSearchBar";

const OWNER_EMAIL = "amirancohen78@gmail.com";

export function Navbar() {
  const router = useRouter();
  const { lang, t, toggleLang } = useLanguage();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profileName, setProfileName] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [accountType, setAccountType] = useState<string>("viewer");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    async function syncUser() {
      const { data } = await supabase.auth.getUser();
      const currentUser = data.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        const isOwner = currentUser.email?.toLowerCase() === OWNER_EMAIL;
        const { data: prof } = await supabase
          .from("profiles")
          .select("full_name, is_admin, account_type, avatar_url")
          .eq("id", currentUser.id)
          .maybeSingle();

        setIsAdmin(Boolean(prof?.is_admin) || isOwner);
        setAccountType(prof?.account_type || "viewer");
        setAvatarUrl(prof?.avatar_url || "");
        if (prof?.full_name) {
          setProfileName(prof.full_name);
        }
      } else {
        setIsAdmin(false);
        setAccountType("viewer");
        setAvatarUrl("");
        setProfileName("");
      }
    }

    void syncUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        if (nextUser.email?.toLowerCase() === OWNER_EMAIL) setIsAdmin(true);
        void supabase
          .from("profiles")
          .select("full_name, is_admin, account_type, avatar_url")
          .eq("id", nextUser.id)
          .maybeSingle()
          .then(({ data: prof }) => {
            if (prof?.full_name) setProfileName(prof.full_name);
            if (prof?.is_admin) setIsAdmin(true);
            setAccountType(prof?.account_type || "viewer");
            setAvatarUrl(prof?.avatar_url || "");
          });
      } else {
        setIsAdmin(false);
        setAccountType("viewer");
        setAvatarUrl("");
        setProfileName("");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    setMenuOpen(false);
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
    setAccountType("viewer");
    setAvatarUrl("");
    setProfileName("");
    router.push("/");
    router.refresh();
  }

  const displayName =
    profileName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "";
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B0F17]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 group flex-shrink-0"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20 transition group-hover:scale-105">
              <Clapperboard className="h-5 w-5" />
            </div>
            <span className="text-xl font-black tracking-tight text-white">
              Take<span className="text-amber-400">One</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-5 text-xs font-bold text-zinc-300 whitespace-nowrap">
            <Link href="/" className="hover:text-white transition">
              {t.nav.explore}
            </Link>
            <Link href="/creators" className="hover:text-white transition">
              {t.nav.creators}
            </Link>
            <Link
              href="/for-creators"
              className="hover:text-amber-400 transition"
            >
              {lang === "he" ? "ליוצרים ובתי ספר" : "For Creators"}
            </Link>
          </nav>
        </div>

        <div className="flex-1 max-w-xs hidden sm:block">
          <GlobalSearchBar />
        </div>

        <div className="flex items-center gap-2.5 flex-shrink-0">
          {user && accountType !== "viewer" && (
            <Link
              href="/upload"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 px-3.5 py-1.5 text-xs font-black text-zinc-950 transition shadow-md whitespace-nowrap"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>{t.nav.upload}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={toggleLang}
            title={lang === "he" ? "Switch to English" : "החלף לעברית"}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
          >
            <Globe className="h-3.5 w-3.5 text-amber-400" />
            <span>{lang === "he" ? "EN" : "עברית"}</span>
          </button>

          {user ? (
            <>
              <NotificationsBell userId={user.id} />

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-amber-400/20 transition cursor-pointer whitespace-nowrap"
                >
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt={displayName}
                      className="h-5 w-5 rounded-full object-cover border border-amber-400/60"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                  <span className="max-w-[110px] truncate">{displayName}</span>
                  {isAdmin && (
                    <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-black text-zinc-950">
                      ADMIN
                    </span>
                  )}
                  <ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </button>

                {menuOpen && (
                  <div className="absolute left-0 mt-2 w-56 rounded-2xl border border-white/15 bg-zinc-900 p-2 shadow-2xl z-50 space-y-1 text-xs font-bold">
                    <Link
                      href="/studio"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-200 hover:bg-white/10 hover:text-white transition"
                    >
                      <Film className="h-4 w-4 text-amber-400" />
                      <span>
                        {accountType === "viewer"
                          ? lang === "he"
                            ? "האזור האישי שלי"
                            : "My Personal Hub"
                          : t.nav.dashboard}
                      </span>
                    </Link>

                    <Link
                      href="/messages"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-200 hover:bg-white/10 hover:text-white transition"
                    >
                      <Mail className="h-4 w-4 text-amber-400" />
                      <span>{lang === "he" ? "תיבת דואר" : "Inbox"}</span>
                    </Link>

                    {accountType !== "viewer" && (
                      <Link
                        href={`/creator/${user.id}`}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-zinc-200 hover:bg-white/10 hover:text-white transition"
                      >
                        <ExternalLink className="h-4 w-4 text-amber-400" />
                        <span>
                          {lang === "he"
                            ? "תיק העבודות הציבורי"
                            : "Public Portfolio"}
                        </span>
                      </Link>
                    )}

                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 transition"
                      >
                        <Shield className="h-4 w-4 text-amber-400" />
                        <span>
                          {lang === "he" ? "פאנל ניהול אדמין" : "Admin Console"}
                        </span>
                      </Link>
                    )}

                    <div className="my-1 border-t border-white/10" />

                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{lang === "he" ? "התנתקות" : "Sign Out"}</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 px-4 py-1.5 text-xs font-black text-zinc-950 transition shadow-md whitespace-nowrap"
            >
              <User className="h-3.5 w-3.5" />
              <span>{t.nav.login}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
