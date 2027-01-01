"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Film, Search, User, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

interface SearchHit {
  id: string;
  label: string;
  subLabel: string;
  href: string;
  kind: "project" | "creator";
  thumb?: string | null;
}

export function GlobalSearchBar() {
  const { lang } = useLanguage();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;

    const timer = window.setTimeout(async () => {
      setLoading(true);
      const [{ data: projs }, { data: creators }] = await Promise.all([
        supabase
          .from("projects")
          .select("id, title, type, poster_url")
          .eq("status", "published")
          .ilike("title", `%${q}%`)
          .limit(5),
        supabase
          .from("profiles")
          .select("id, full_name, primary_role, avatar_url")
          .in("account_type", ["creator", "production_company"])
          .ilike("full_name", `%${q}%`)
          .limit(4),
      ]);

      const combined: SearchHit[] = [
        ...(projs || []).map((p) => ({
          id: `p_${p.id}`,
          label: p.title,
          subLabel:
            p.type === "series"
              ? lang === "he"
                ? "סדרת רשת"
                : "Web Series"
              : lang === "he"
                ? "סרט קצר"
                : "Short Film",
          href: `/watch/${p.id}`,
          kind: "project" as const,
          thumb: p.poster_url,
        })),
        ...(creators || []).map((c) => ({
          id: `c_${c.id}`,
          label: c.full_name,
          subLabel:
            c.primary_role || (lang === "he" ? "יוצר / תעשייה" : "Filmmaker"),
          href: `/creator/${c.id}`,
          kind: "creator" as const,
          thumb: c.avatar_url,
        })),
      ];

      setHits(combined);
      setOpen(true);
      setLoading(false);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [query, lang]);

  return (
    <div ref={boxRef} className="relativesm :w-48 lg:w-56">
      <div className="relative">
        <Search className="pointer-events-none absolute inset-y-0 right-3 my-auto h-3.5 w-3.5 text-zinc-400" />
        <input
          type="text"
          value={query}
          onFocus={() => hits.length > 0 && setOpen(true)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            lang === "he"
              ? "חיפוש סרטים ויוצרים..."
              : "Search films & creators..."
          }
          className="w-full rounded-full border border-white/15 bg-white/5 py-1.5 pr-8 pl-7 text-xs text-white placeholder-zinc-400 focus:border-amber-400/50 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setHits([]);
              setOpen(false);
            }}
            className="absolute inset-y-0 left-2.5 my-auto text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && query.trim().length >= 2 && (
        <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl border border-white/15 bg-zinc-900 p-2 shadow-2xl z-50">
          {loading ? (
            <div className="py-4 text-center text-xs text-zinc-400">
              {lang === "he" ? "מחפש..." : "Searching..."}
            </div>
          ) : hits.length === 0 ? (
            <div className="py-4 text-center text-xs text-zinc-400">
              {lang === "he" ? "לא נמצאו תוצאות" : "No results found"}
            </div>
          ) : (
            <div className="space-y-1">
              {hits.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl p-2 hover:bg-white/10 transition"
                >
                  {item.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.thumb}
                      alt={item.label}
                      className="h-9 w-9 rounded-lg object-cover bg-black flex-shrink-0"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400 flex-shrink-0">
                      {item.kind === "project" ? (
                        <Film className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-extrabold text-white">
                      {item.label}
                    </div>
                    <div className="truncate text-[10px] text-amber-400 font-bold">
                      {item.subLabel}
                    </div>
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
