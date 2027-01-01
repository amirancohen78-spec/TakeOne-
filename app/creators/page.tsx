"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpLeft, Briefcase, Building2, Search, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

interface IndustryMember {
  id: string;
  full_name: string;
  account_type: "viewer" | "creator" | "production_company";
  primary_role: string | null;
  bio: string | null;
  avatar_url?: string | null;
}

export default function CreatorsDirectoryPage() {
  const { lang } = useLanguage();
  const [members, setMembers] = useState<IndustryMember[]>([]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<
    "all" | "creator" | "production_company"
  >("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadDirectory() {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, account_type, primary_role, bio , avatar_url")
        .in("account_type", ["creator", "production_company"])
        .order("created_at", { ascending: false });

      if (active) {
        setMembers((data as IndustryMember[]) || []);
        setLoading(false);
      }
    }
    void loadDirectory();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (typeFilter !== "all" && m.account_type !== typeFilter) return false;
      if (!q) return true;
      return (
        m.full_name.toLowerCase().includes(q) ||
        (m.primary_role || "").toLowerCase().includes(q) ||
        (m.bio || "").toLowerCase().includes(q)
      );
    });
  }, [members, query, typeFilter]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-extrabold text-amber-400">
          <Users className="h-3.5 w-3.5" />
          <span>
            {lang === "he"
              ? "אינדקס התעשייה של TakeOne"
              : "TakeOne Industry Directory"}
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white">
          {lang === "he"
            ? "יוצרים, אנשי צוות וחברות הפקה"
            : "Filmmakers, Crew & Production Studios"}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400">
          {lang === "he"
            ? "אתרו במאים, צלמים, עורכים, שחקנים ואולפנים צעירים לפי תפקיד ותחומי התמחות"
            : "Discover directors, cinematographers, editors, actors, and indie studios by role"}
        </p>
      </div>

      {/* חיפוש וסינון */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute inset-y-0 right-3.5 my-auto h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === "he"
                ? "חפש לפי שם או תפקיד (במאי, צלם, שחקן, עריכה)..."
                : "Search by name or role (Director, DOP, Actor)..."
            }
            className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pr-10 pl-3.5 text-xs text-white"
          />
        </div>

        <div className="flex rounded-full bg-black/50 p-1 border border-white/10 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTypeFilter("all")}
            className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
              typeFilter === "all"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            {lang === "he" ? "הכל" : "All"}
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter("creator")}
            className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
              typeFilter === "creator"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            {lang === "he" ? "יוצרים וצוות" : "Creators & Crew"}
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter("production_company")}
            className={`rounded-full px-3.5 py-1.5 transition cursor-pointer ${
              typeFilter === "production_company"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            {lang === "he" ? "חברות הפקה" : "Studios"}
          </button>
        </div>
      </div>

      {/* רשימת כרטיסי היוצרים */}
      {loading ? (
        <div className="py-16 text-center text-sm text-zinc-400">
          {lang === "he" ? "טוען אנשי תעשייה..." : "Loading directory..."}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-10 text-center text-xs text-zinc-400">
          {lang === "he"
            ? "לא נמצאו יוצרים התואמים לחיפוש."
            : "No industry members match your search."}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((member) => (
            <Link
              key={member.id}
              href={`/creator/${member.id}`}
              className="group rounded-2xl border border-white/10 bg-zinc-900/80 hover:border-amber-400/40 p-5 transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-400 border border-amber-400/25">
                    {member.account_type === "production_company" ? (
                      <Building2 className="h-3 w-3" />
                    ) : (
                      <Briefcase className="h-3 w-3" />
                    )}
                    <span>
                      {member.primary_role ||
                        (member.account_type === "production_company"
                          ? lang === "he"
                            ? "חברת הפקה"
                            : "Production Studio"
                          : lang === "he"
                            ? "יוצר / איש צוות"
                            : "Filmmaker / Crew")}
                    </span>
                  </span>
                  <ArrowUpLeft className="h-4 w-4 text-zinc-500 group-hover:text-amber-400 transition" />
                </div>

                <div className="flex items-center gap-3">
                  {member.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={member.avatar_url}
                      alt={member.full_name}
                      className="h-10 w-10 rounded-full object-cover border border-amber-400/50"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500/20 border border-amber-400/40 text-sm font-black text-amber-400">
                      {member.full_name.charAt(0)}
                    </div>
                  )}
                  <h2 className="text-lg font-black text-white group-hover:text-amber-300 transition">
                    {member.full_name}
                  </h2>
                </div>

                {member.bio && (
                  <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                    {member.bio}
                  </p>
                )}
              </div>

              <div className="border-t border-white/10 pt-3 text-[11px] font-bold text-amber-400">
                {lang === "he"
                  ? "לצפייה בפורטפוליו ובקרדיטים ←"
                  : "View Portfolio & Credits →"}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
