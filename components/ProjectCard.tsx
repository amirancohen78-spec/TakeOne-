"use client";

import Link from "next/link";
import { Clock, Film, Play, Star, Tv } from "lucide-react";
import { CinemaProject } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";

interface ProjectCardProps {
  project: CinemaProject;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const { lang, t } = useLanguage();
  const minutes = Math.max(1, Math.round((project.duration_seconds || 0) / 60));

  return (
    <Link
      href={`/watch/${project.id}`}
      className="group relative flex-shrink-0 w-44 sm:w-52 rounded-[6px] overflow-hidden bg-zinc-900 border border-white/10 hover:border-amber-400/50 transition-all duration-300 shadow-lg"
    >
      {/* פוסטר ביחס קולנועי 2:3 */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={project.poster_url}
          alt={project.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17] via-[#0B0F17]/20 to-transparent opacity-85 group-hover:opacity-95 transition" />

        {/* תגית סוג מדיה (פינה ימנית עליונה) */}
        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded bg-black/75 backdrop-blur-md px-2 py-0.5 text-[10px] font-extrabold text-amber-400 border border-amber-400/30">
          {project.type === "series" ? (
            <Tv className="h-3 w-3" />
          ) : (
            <Film className="h-3 w-3" />
          )}
          <span>
            {project.type === "series" ? t.badges.series : t.badges.movie}
          </span>
        </span>

        {/* תגית סיווג גיל (פינה שמאלית עליונה) */}
        <span
          dir="ltr"
          className="absolute top-2.5 left-2.5 rounded bg-black/75 backdrop-blur-md px-1.5 py-0.5 text-[10px] font-bold text-zinc-200 border border-white/15"
        >
          {project.age_rating === "all" ? "ALL" : project.age_rating}
        </span>

        {/* שכבת Hover עם תקציר וכפתור ניגון */}
        <div className="absolute inset-x-0 bottom-0 p-3 flex flex-col justify-end">
          <div className="mb-2 flex items-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-zinc-950 shadow-md">
              <Play className="h-4 w-4 fill-current" />
            </span>
            <span className="text-xs font-extrabold text-white">
              {t.hero.watchNow}
            </span>
          </div>

          <h3 className="text-sm font-black text-white line-clamp-1">
            {project.title}
          </h3>

          <p className="mt-0.5 text-[11px] text-zinc-300 line-clamp-2 opacity-0 max-h-0 group-hover:opacity-100 group-hover:max-h-12 transition-all duration-300">
            {project.synopsis}
          </p>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-400">
            {project.type === "movie" && project.duration_seconds > 0 ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-amber-400" />
                <span>
                  {minutes} {lang === "he" ? "דק׳" : "min"}
                </span>
              </span>
            ) : (
              <span>{project.genre?.[0] || ""}</span>
            )}

            {typeof project.avg_rating === "number" &&
              (project.reviews_count || 0) >= 5 && (
                <span className="inline-flex items-center gap-0.5 font-bold text-amber-400">
                  <Star className="h-3 w-3 fill-current" />
                  <span>{project.avg_rating.toFixed(1)}</span>
                </span>
              )}
          </div>
        </div>
      </div>
    </Link>
  );
}
