"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Info, Play, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CinemaProject } from "@/lib/types";
import { AGE_RATINGS, GENRES } from "@/lib/i18n";
import { useLanguage } from "@/components/LanguageProvider";
import { ProjectCarousel } from "@/components/ProjectCarousel";

export default function HomePage() {
  const { lang, t } = useLanguage();
  const [projects, setProjects] = useState<CinemaProject[]>([]);
  const [loading, setLoading] = useState(true);

  const [mediaType, setMediaType] = useState<"all" | "movie" | "series">("all");
  const [durationFilter, setDurationFilter] = useState<string>("all");
  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [ageRating, setAgeRating] = useState<string>("all");

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      const { data } = await supabase
        .from("projects")
        .select("*, profiles(full_name)")
        .in("status", ["published", "scheduled"])
        .order("created_at", { ascending: false });

      if (active) {
        setProjects((data as CinemaProject[]) || []);
        setLoading(false);
      }
    }
    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (mediaType !== "all" && p.type !== mediaType) return false;
      if (ageRating !== "all" && p.age_rating !== ageRating) return false;
      if (selectedGenre !== "all" && !(p.genre || []).includes(selectedGenre)) {
        return false;
      }
      if (durationFilter !== "all" && p.type === "movie") {
        const mins = (p.duration_seconds || 0) / 60;
        if (durationFilter === "5" && mins > 5) return false;
        if (durationFilter === "15" && (mins <= 5 || mins > 15)) return false;
        if (durationFilter === "30" && (mins <= 15 || mins > 30)) return false;
        if (durationFilter === "30+" && mins <= 30) return false;
      }
      return true;
    });
  }, [projects, mediaType, durationFilter, selectedGenre, ageRating]);

  const newest = filteredProjects;
  const trending = useMemo(
    () =>
      [...filteredProjects].sort(
        (a, b) => (b.views_count || 0) - (a.views_count || 0),
      ),
    [filteredProjects],
  );
  const mostLoved = useMemo(
    () =>
      [...filteredProjects].sort(
        (a, b) => (b.likes_count || 0) - (a.likes_count || 0),
      ),
    [filteredProjects],
  );
  const topRated = useMemo(
    () =>
      filteredProjects
        .filter((p) => (p.reviews_count || 0) >= 5)
        .sort((a, b) => (b.avg_rating || 0) - (a.avg_rating || 0)),
    [filteredProjects],
  );

  const featured = projects[0];

  return (
    <div className="pb-16 space-y-10">
      {/* באנר ראשי קולנועי (Hero) */}
      <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-zinc-900 via-[#0B0F17] to-[#0B0F17]">
        {featured?.banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={featured.banner_url}
            alt={featured.title}
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
        )}
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-extrabold text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.hero.badge}</span>
          </span>

          <h1 className="mt-4 max-w-2xl text-3xl sm:text-5xl font-black tracking-tight text-white">
            {featured ? featured.title : t.tagline}
          </h1>

          <p className="mt-3 max-w-xl text-sm sm:text-base text-zinc-300 leading-relaxed">
            {featured
              ? featured.synopsis
              : lang === "he"
                ? "צפו בסרטים קצרים וסדרות רשת עצמאיות בחינם, גלו יוצרים חדשים וצוותי הפקה, ובנו תיק עבודות עם קרדיטים חיים ומאומתים."
                : "Stream independent short films and web series for free, discover emerging filmmakers, and build verified living credits."}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={featured ? `/watch/${featured.id}` : "/upload"}
              className="inline-flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 px-6 py-3 text-sm font-black text-zinc-950 transition shadow-lg shadow-amber-500/20"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{featured ? t.hero.watchNow : t.nav.upload}</span>
            </Link>
            <Link
              href={featured ? `/watch/${featured.id}` : "/creators"}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-3 text-sm font-bold text-white transition"
            >
              <Info className="h-4 w-4 text-amber-400" />
              <span>{featured ? t.hero.details : t.nav.creators}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* סרגל פילטרים גלובלי ודינמי */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-400">
            <Filter className="h-4 w-4" />
            <span>{lang === "he" ? "סינון קטלוג:" : "Filter Catalog:"}</span>
          </div>

          {/* סוג מדיה */}
          <div className="flex rounded-full bg-black/40 p-1 border border-white/10">
            {(["all", "movie", "series"] as const).map((typeKey) => (
              <button
                key={typeKey}
                type="button"
                onClick={() => setMediaType(typeKey)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  mediaType === typeKey
                    ? "bg-amber-500 text-zinc-950"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                {t.filters[typeKey]}
              </button>
            ))}
          </div>

          {/* אורך זמן */}
          <select
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value)}
            className="rounded-xl border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200"
          >
            <option value="all">{t.filters.durAll}</option>
            <option value="5">{t.filters.dur5}</option>
            <option value="15">{t.filters.dur15}</option>
            <option value="30">{t.filters.dur30}</option>
            <option value="30+">{t.filters.durPlus}</option>
          </select>

          {/* ז'אנר */}
          <select
            value={selectedGenre}
            onChange={(e) => setSelectedGenre(e.target.value)}
            className="rounded-xl border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200"
          >
            <option value="all">
              {t.filters.genre}: {t.filters.all}
            </option>
            {GENRES.map((g) => (
              <option key={g.key} value={g.key}>
                {lang === "he" ? g.he : g.en}
              </option>
            ))}
          </select>

          {/* סיווג גיל */}
          <select
            value={ageRating}
            onChange={(e) => setAgeRating(e.target.value)}
            className="rounded-xl border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200"
          >
            <option value="all">
              {t.filters.age}: {t.filters.all}
            </option>
            {AGE_RATINGS.map((a) => (
              <option key={a.key} value={a.key}>
                {lang === "he" ? a.he : a.en}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 4 מדפי התוכן המרכזיים */}
      {loading ? (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 text-center py-12 text-sm text-zinc-400">
          {lang === "he"
            ? "טוען את קטלוג הקולנוע..."
            : "Loading cinema catalog..."}
        </div>
      ) : (
        <div className="space-y-10">
          <ProjectCarousel
            title={t.carousels.newest}
            projects={newest}
            emptyText={t.carousels.empty}
          />
          <ProjectCarousel
            title={t.carousels.trending}
            projects={trending}
            emptyText={t.carousels.empty}
          />
          <ProjectCarousel
            title={t.carousels.mostLoved}
            projects={mostLoved}
            emptyText={t.carousels.empty}
          />
          <ProjectCarousel
            title={t.carousels.topRated}
            projects={topRated}
            emptyText={t.carousels.empty}
          />
        </div>
      )}
    </div>
  );
}
