"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clapperboard,
  Film,
  Globe,
  LogOut,
  PlusCircle,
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
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function syncUser() {
      const { data } = await supabase.auth.getUser();
      const currentUser = data.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        const isOwner = currentUser.email?.toLowerCase() === OWNER_EMAIL;
        const { data: prof } = await supabase
          .from("profiles")
          .select("full_name, is_admin")
          .eq("id", currentUser.id)
          .maybeSingle();

        setIsAdmin(Boolean(prof?.is_admin) || isOwner);
        if (prof?.full_name) {
          setProfileName(prof.full_name);
        }
      } else {
        setIsAdmin(false);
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
          .select("full_name, is_admin")
          .eq("id", nextUser.id)
          .maybeSingle()
          .then(({ data: prof }) => {
            if (prof?.full_name) setProfileName(prof.full_name);
            if (prof?.is_admin) setIsAdmin(true);
          });
      } else {
        setIsAdmin(false);
        setProfileName("");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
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
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B0F17]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20 transition group-hover:scale-105">
            <Clapperboard className="h-5 w-5" />
          </div>
          <span className="text-xl font-black tracking-tight text-white">
            Take<span className="text-amber-400">One</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-4 text-xs font-semibold text-zinc-300">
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

          {user && (
            <>
              <Link
                href="/upload"
                className="inline-flex items-center gap-1.5 text-amber-400 hover:text-amber-300 transition"
              >
                <PlusCircle className="h-4 w-4" />
                <span>{t.nav.upload}</span>
              </Link>
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-white transition"
              >
                <Film className="h-4 w-4 text-amber-400" />
                <span>{t.nav.dashboard}</span>
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 px-3 py-1 text-xs font-black text-amber-300 hover:bg-amber-500/25 transition"
                >
                  <span>{lang === "he" ? "פאנל אדמין" : "Admin"}</span>
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleLang}
            title={lang === "he" ? "Switch to English" : "החלף לעברית"}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-zinc-200 hover:bg-white/10 transition cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5 text-amber-400" />
            <span>{lang === "he" ? "EN" : "עברית"}</span>
          </button>

          <GlobalSearchBar />
          {user ? (
            <div className="flex items-center gap-2">
              <NotificationsBell userId={user.id} />
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-amber-400/20 transition"
              >
                <User className="h-3.5 w-3.5" />
                <span className="max-w-[130px] truncate">{displayName}</span>
                {isAdmin && (
                  <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-black text-zinc-950">
                    ADMIN
                  </span>
                )}
              </Link>

              <button
                type="button"
                onClick={() => void handleLogout()}
                title={lang === "he" ? "התנתקות" : "Sign Out"}
                className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 p-2 text-zinc-300 hover:text-rose-400 hover:border-rose-400/40 transition cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 px-4 py-1.5 text-xs font-black text-zinc-950 transition shadow-md"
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
