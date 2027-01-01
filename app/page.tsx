"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Play, RotateCcw, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CinemaProject } from "@/lib/types";
import { ProjectCarousel } from "@/components/ProjectCarousel";
import { useLanguage } from "@/components/LanguageProvider";
import { AdBannerSlot } from "@/components/AdBannerSlot";

const GENRE_OPTIONS = [
  { key: "drama", he: "דרמה", en: "Drama" },
  { key: "comedy", he: "קומדיה", en: "Comedy" },
  { key: "thriller", he: "מתח", en: "Thriller" },
  { key: "documentary", he: "דוקומנטרי", en: "Documentary" },
  { key: "sci-fi", he: "מד״ב", en: "Sci-Fi" },
  { key: "action", he: "אקשן", en: "Action" },
  { key: "animation", he: "אנימציה", en: "Animation" },
];

export default function HomePage() {
  const { lang, t } = useLanguage();
  const [projects, setProjects] = useState<CinemaProject[]>([]);
  const [followedIds, setFollowedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [mediaType, setMediaType] = useState<"all" | "movie" | "series">("all");
  const [durationFilter, setDurationFilter] = useState<
    "all" | "short" | "medium" | "long"
  >("all");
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

      const { data: authData } = await supabase.auth.getUser();
      let followingIds: string[] = [];
      if (authData.user) {
        const { data: subs } = await supabase
          .from("subscriptions")
          .select("target_id")
          .eq("subscriber_id", authData.user.id)
          .eq("target_type", "creator");
        followingIds = (subs || []).map((s) => s.target_id);
      }

      if (active) {
        setProjects((data as CinemaProject[]) || []);
        setFollowedIds(followingIds);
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
      if (selectedGenre !== "all" && !p.genre?.includes(selectedGenre)) {
        return false;
      }
      if (ageRating !== "all" && p.age_rating !== ageRating) return false;

      if (durationFilter === "short" && p.duration_seconds > 900) return false;
      if (
        durationFilter === "medium" &&
        (p.duration_seconds <= 900 || p.duration_seconds > 2400)
      ) {
        return false;
      }
      if (durationFilter === "long" && p.duration_seconds <= 2400) return false;

      return true;
    });
  }, [projects, mediaType, durationFilter, selectedGenre, ageRating]);

  const newest = filteredProjects;
  const trending = useMemo(
    () => [...filteredProjects].reverse(),
    [filteredProjects],
  );
  const topRated = useMemo(
    () => filteredProjects.slice(0, 10),
    [filteredProjects],
  );
  const fromFollowed = useMemo(
    () => filteredProjects.filter((p) => followedIds.includes(p.creator_id)),
    [filteredProjects, followedIds],
  );

  const heroProject = projects[0] || null;
  return (
    <div className="pb-16">
      <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-zinc-900 via-[#0B0F17] to-[#0B0F17] pt-10 pb-16">
        {heroProject && (heroProject.banner_url || heroProject.poster_url) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={heroProject.banner_url || heroProject.poster_url}
            alt={heroProject.title}
            className="absolute inset-0 h-full w-full object-cover opacity-25 pointer-events-none"
          />
        )}
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-extrabold text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.hero.badge}</span>
          </span>
          <h1 className="max-w-2xl text-3xl sm:text-5xl font-black text-white leading-tight">
            {heroProject
              ? heroProject.title
              : lang === "he"
                ? "הבמה של הקולנוע העצמאי"
                : "The Stage for Independent Cinema"}
          </h1>
          <p className="max-w-xl text-xs sm:text-sm text-zinc-300 leading-relaxed">
            {heroProject
              ? heroProject.synopsis
              : lang === "he"
                ? "סרטים קצרים, סדרות רשת ויוצרים ישראלים ובינלאומיים במקום אחד."
                : "Discover short films, web series, and emerging filmmakers in one place."}
          </p>
          {heroProject && (
            <div className="pt-2">
              <Link
                href={`/watch/${heroProject.id}`}
                className="inline-flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 px-6 py-3 text-xs sm:text-sm font-black text-zinc-950 shadow-xl transition"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{t.hero.watchNow}</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 -mt-6 relative z-10 space-y-10">
        {/* סרגל סינון דינמי מובנה */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/95 p-4 shadow-2xl backdrop-blur-md">
          <select
            value={mediaType}
            onChange={(e) =>
              setMediaType(e.target.value as "all" | "movie" | "series")
            }
            className="rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs font-bold text-white"
          >
            <option value="all">
              {lang === "he" ? "כל הסוגים" : "All Types"}
            </option>
            <option value="movie">{lang === "he" ? "סרטים" : "Movies"}</option>
            <option value="series">
              {lang === "he" ? "סדרות רשת" : "Series"}
            </option>
          </select>

          <select
            value={selectedGenre}
            onChange={(e) => setSelectedGenre(e.target.value)}
            className="rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs font-bold text-white"
          >
            <option value="all">
              {lang === "he" ? "כל הז׳אנרים" : "All Genres"}
            </option>
            {GENRE_OPTIONS.map((g) => (
              <option key={g.key} value={g.key}>
                {lang === "he" ? g.he : g.en}
              </option>
            ))}
          </select>

          <select
            value={durationFilter}
            onChange={(e) =>
              setDurationFilter(
                e.target.value as "all" | "short" | "medium" | "long",
              )
            }
            className="rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs font-bold text-white"
          >
            <option value="all">
              {lang === "he" ? "כל אורך" : "Any Duration"}
            </option>
            <option value="short">
              {lang === "he" ? "עד 15 דק׳" : "Under 15m"}
            </option>
            <option value="medium">
              {lang === "he" ? "15–40 דק׳" : "15–40m"}
            </option>
            <option value="long">
              {lang === "he" ? "מעל 40 דק׳" : "40m+"}
            </option>
          </select>

          <select
            value={ageRating}
            onChange={(e) => setAgeRating(e.target.value)}
            className="rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs font-bold text-white"
          >
            <option value="all">
              {lang === "he" ? "כל הגילאים" : "All Ages"}
            </option>
            <option value="all">ALL</option>
            <option value="12+">12+</option>
            <option value="16+">16+</option>
            <option value="18+">18+</option>
          </select>

          {(mediaType !== "all" ||
            selectedGenre !== "all" ||
            durationFilter !== "all" ||
            ageRating !== "all") && (
            <button
              type="button"
              onClick={() => {
                setMediaType("all");
                setDurationFilter("all");
                setSelectedGenre("all");
                setAgeRating("all");
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{lang === "he" ? "איפוס" : "Reset"}</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-zinc-400">
            {lang === "he"
              ? "טוען קטלוג קולנוע..."
              : "Loading indie catalog..."}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-amber-400/25 bg-zinc-900/70 p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-black text-white">
              {lang === "he"
                ? "הבמה של TakeOne מוכנה לסרט הראשון!"
                : "TakeOne stage is ready for the first release!"}
            </h2>
            <p className="mx-auto max-w-md text-xs sm:text-sm text-zinc-400">
              {lang === "he"
                ? "התחברו כיוצרים והעלו סרט קצר או סדרת רשת ראשונה כדי להשיק את הקטלוג."
                : "Sign in as a creator and upload your first short film or series to launch the catalog."}
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {fromFollowed.length > 0 && (
              <ProjectCarousel
                title={
                  lang === "he"
                    ? "חדש מהיוצרים שאני עוקב אחריהם"
                    : "From Creators You Follow"
                }
                projects={fromFollowed}
                emptyText={t.carousels.empty}
              />
            )}

            <ProjectCarousel
              title={t.carousels.newest}
              projects={newest}
              emptyText={t.carousels.empty}
            />
            <AdBannerSlot placement="home_banner" />

            <ProjectCarousel
              title={t.carousels.trending}
              projects={trending}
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
    </div>
  );
}
