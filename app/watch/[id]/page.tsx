"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Bell, Clock, Film, Heart, Play, Share2, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CinemaProject } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";
import { ViralPromoModal } from "@/components/ViralPromoModal";
import { ProjectReviewsSection } from "@/components/ProjectReviewsSection";
import { AdBannerSlot } from "@/components/AdBannerSlot";

interface CreditItem {
  id: string;
  role: string;
  custom_name: string | null;
  status: string;
  user_id: string | null;
}

interface EpisodeItem {
  id: string;
  season_number: number;
  episode_number: number;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  video_url: string;
  duration_seconds: number;
}

function getEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
  );
  if (ytMatch) return `https://youtube.com{ytMatch[1]}?autoplay=0&rel=0`;

  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://vimeo.com{vimeoMatch[1]}`;

  return null;
}

export default function WatchProjectPage() {
  const params = useParams();
  const projectId =
    (params?.id as string) ||
    (typeof window !== "undefined"
      ? window.location.pathname.split("/watch/")[1]?.split("/")[0] || ""
      : "");

  const { lang } = useLanguage();

  const [project, setProject] = useState<CinemaProject | null>(null);
  const [credits, setCredits] = useState<CreditItem[]>([]);
  const [episodes, setEpisodes] = useState<EpisodeItem[]>([]);
  const [activeEpisode, setActiveEpisode] = useState<EpisodeItem | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [countdownText, setCountdownText] = useState<string | null>(null);
  const [adActive, setAdActive] = useState(false);
  const [adShown, setAdShown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [trailerMode, setTrailerMode] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const viewLoggedRef = useRef(false);

  useEffect(() => {
    if (!projectId) return;
    let active = true;

    async function loadWatchData() {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData.user?.id ?? null;
      if (active) setUserId(uid);

      const { data: proj } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .maybeSingle();

      if (proj?.creator_id) {
        const { data: creatorProf } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", proj.creator_id)
          .maybeSingle();

        if (creatorProf && proj) {
          (proj as CinemaProject).profiles = {
            full_name: creatorProf.full_name,
          };
        }
      }

      const { data: credList } = await supabase
        .from("credits")
        .select("id, role, custom_name, status, user_id")
        .eq("project_id", projectId);

      const { data: epList } = await supabase
        .from("episodes")
        .select("*")
        .eq("project_id", projectId)
        .eq("status", "published")
        .order("season_number", { ascending: true })
        .order("episode_number", { ascending: true });

      const { count: totalLikes } = await supabase
        .from("likes")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projectId);

      if (uid) {
        const { data: myLike } = await supabase
          .from("likes")
          .select("id")
          .eq("project_id", projectId)
          .eq("user_id", uid)
          .maybeSingle();
        if (active) setLiked(!!myLike);
      }

      if (active) {
        setProject((proj as CinemaProject) || null);
        setCredits((credList as CreditItem[]) || []);
        const loadedEps = (epList as EpisodeItem[]) || [];
        setEpisodes(loadedEps);
        if (loadedEps.length > 0) setActiveEpisode(loadedEps[0]);
        setLikesCount(totalLikes || 0);
        setLoading(false);
      }
    }

    void loadWatchData();
    return () => {
      active = false;
    };
  }, [projectId]);
  useEffect(() => {
    if (!project?.premiere_at || project.status !== "scheduled") return;
    const targetMs = new Date(project.premiere_at).getTime();
    const timer = window.setInterval(() => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setCountdownText(null);
        window.clearInterval(timer);
        return;
      }
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdownText(`${hrs}h ${mins}m ${secs}s`);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [project]);

  function handleTimeUpdate() {
    const vid = videoRef.current;
    if (!vid || !project) return;

    const sec = Math.floor(vid.currentTime);

    if (sec >= 45 && !viewLoggedRef.current) {
      viewLoggedRef.current = true;
      void supabase.from("views_leads").insert({
        project_id: project.id,
        episode_id: activeEpisode?.id || null,
        user_id: userId,
        watch_seconds: sec,
        referral_source:
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("ref") || "direct"
            : "direct",
      });
    }

    if (
      project.ad_break_seconds &&
      !adShown &&
      sec >= project.ad_break_seconds
    ) {
      vid.pause();
      setAdShown(true);
      setAdActive(true);
      window.setTimeout(() => {
        setAdActive(false);
        void vid.play();
      }, 6000);
    }
  }

  async function handleToggleLike() {
    if (!userId || !project) {
      alert(lang === "he" ? "התחברו כדי לסמן לייק" : "Sign in to like");
      return;
    }
    if (liked) {
      await supabase
        .from("likes")
        .delete()
        .eq("project_id", project.id)
        .eq("user_id", userId);
      setLiked(false);
      setLikesCount((c) => Math.max(0, c - 1));
    } else {
      await supabase
        .from("likes")
        .insert({ project_id: project.id, user_id: userId });
      setLiked(true);
      setLikesCount((c) => c + 1);
    }
  }

  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-zinc-400">
        {lang === "he" ? "טוען הקרנה..." : "Loading screening..."}
      </div>
    );
  }

  if (!project) {
    return (
      <div className="py-24 text-center text-sm text-rose-400 space-y-2">
        <div>{lang === "he" ? "הפרויקט לא נמצא" : "Project not found"}</div>
        <div dir="ltr" className="text-xs text-zinc-500">
          ID: {String(projectId)}
        </div>
      </div>
    );
  }

  const currentVideoUrl = trailerMode
    ? project.trailer_url
    : project.type === "series"
      ? activeEpisode?.video_url
      : project.video_url;

  const embedUrl = getEmbedUrl(currentVideoUrl);

  const currentPosterUrl =
    (project.type === "series" && activeEpisode?.thumbnail_url) ||
    project.banner_url ||
    project.poster_url;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl aspect-video">
        {countdownText ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-4 bg-zinc-950">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-4 py-1 text-xs font-extrabold text-amber-400 border border-amber-400/30">
              <Bell className="h-3.5 w-3.5" />
              <span>
                {lang === "he" ? "הקרנת בכורה בקרוב" : "Premiere Countdown"}
              </span>
            </span>
            <div
              dir="ltr"
              className="text-3xl sm:text-5xl font-black text-white"
            >
              {countdownText}
            </div>
          </div>
        ) : embedUrl ? (
          <iframe
            src={embedUrl}
            title={project.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : currentVideoUrl ? (
          <>
            <video
              ref={videoRef}
              src={currentVideoUrl}
              poster={currentPosterUrl}
              controls
              playsInline
              onTimeUpdate={handleTimeUpdate}
              className="h-full w-full object-contain bg-black"
            />
            {adActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-6 space-y-2">
                <span className="rounded bg-amber-500 px-2.5 py-0.5 text-[10px] font-black text-zinc-950">
                  TAKEONE AVOD BREAK
                </span>
                <p className="text-sm font-bold text-white">
                  {lang === "he"
                    ? "הפסקת חסות קצרה לתמיכה ביוצרי הקולנוע העצמאי..."
                    : "Short sponsor break supporting independent filmmakers..."}
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-3 bg-zinc-950">
            <Film className="h-10 w-10 text-amber-400" />
            <p className="text-sm font-bold text-zinc-300">
              {lang === "he"
                ? "קובץ הווידאו טרם הועלה לפרויקט זה"
                : "Video file not uploaded yet"}
            </p>
          </div>
        )}
      </div>
      {project.type === "series" && episodes.length > 0 && (
        <section className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-3">
          <h2 className="text-sm font-black text-amber-400">
            {lang === "he"
              ? `פרקי הסדרה (${episodes.length})`
              : `Episodes (${episodes.length})`}
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {episodes.map((ep) => {
              const isCurrent = activeEpisode?.id === ep.id;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => {
                    viewLoggedRef.current = false;
                    setTrailerMode(false);
                    setActiveEpisode(ep);
                  }}
                  className={`flex items-center justify-between rounded-xl border p-3 text-right transition cursor-pointer ${
                    isCurrent
                      ? "border-amber-400 bg-amber-500/15 text-white"
                      : "border-white/10 bg-black/40 text-zinc-300 hover:border-white/25"
                  }`}
                >
                  <div>
                    <div className="text-[11px] font-extrabold text-amber-400">
                      S{ep.season_number} • E{ep.episode_number}
                    </div>
                    <div className="text-xs font-bold">{ep.title}</div>
                  </div>
                  <span className="text-[11px] text-zinc-400">
                    {Math.round(ep.duration_seconds / 60)}{" "}
                    {lang === "he" ? "דק׳" : "m"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">
                {project.title}
                {activeEpisode && !trailerMode
                  ? ` — ${activeEpisode.title}`
                  : ""}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
                <Link
                  href={`/creator/${project.creator_id}`}
                  className="font-bold text-amber-400 hover:underline"
                >
                  {project.profiles?.full_name || "TakeOne Creator"}
                </Link>
                <span>•</span>
                <span>
                  {project.age_rating === "all" ? "ALL" : project.age_rating}
                </span>
                {project.duration_seconds > 0 && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {Math.round(project.duration_seconds / 60)}{" "}
                      {lang === "he" ? "דקות" : "min"}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleToggleLike()}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                  liked
                    ? "border-rose-500 bg-rose-500/20 text-rose-300"
                    : "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
                }`}
              >
                <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
                <span>{likesCount}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(window.location.href);
                  alert(lang === "he" ? "הקישור הועתק!" : "Link copied!");
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-zinc-200 cursor-pointer"
              >
                <Share2 className="h-4 w-4 text-amber-400" />
                <span>{lang === "he" ? "שתף" : "Share"}</span>
              </button>

              <ViralPromoModal
                projectId={project.id}
                title={project.title}
                creatorName={project.profiles?.full_name || "TakeOne Creator"}
                posterUrl={project.poster_url}
              />

              {project.trailer_url && (
                <button
                  type="button"
                  onClick={() => setTrailerMode((m) => !m)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                    trailerMode
                      ? "border-amber-400 bg-amber-500 text-zinc-950"
                      : "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {trailerMode
                      ? lang === "he"
                        ? "חזור ליצירה המלאה"
                        : "Back to Full Feature"
                      : lang === "he"
                        ? "צפה בטריילר"
                        : "Watch Trailer"}
                  </span>
                </button>
              )}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-zinc-300">
            {activeEpisode?.description && !trailerMode
              ? activeEpisode.description
              : project.synopsis}
          </p>

          <ProjectReviewsSection
            projectId={project.id}
            creatorId={project.creator_id}
            projectTitle={project.title}
            userId={userId}
          />

          <AdBannerSlot placement="home_banner" />
        </div>

        <aside className="lg:col-span-4 rounded-2xl border border-white/10 bg-zinc-900/80 p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2 text-amber-400">
            <Users className="h-4 w-4" />
            <h2 className="text-sm font-black">
              {lang === "he"
                ? "קרדיטים וצוות ההפקה (Living Credits)"
                : "Cast & Crew (Living Credits)"}
            </h2>
          </div>

          {credits.length === 0 ? (
            <p className="text-xs text-zinc-400">
              {lang === "he"
                ? "טרם נוספו קרדיטים לפרויקט זה."
                : "No credits listed yet."}
            </p>
          ) : (
            <div className="space-y-2.5">
              {credits.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="text-[11px] font-bold text-amber-400">
                      {c.role}
                    </div>
                    {c.user_id ? (
                      <Link
                        href={`/creator/${c.user_id}`}
                        className="font-extrabold text-white hover:underline"
                      >
                        {c.custom_name}
                      </Link>
                    ) : (
                      <div className="font-extrabold text-white">
                        {c.custom_name}
                      </div>
                    )}
                  </div>
                  {c.status === "approved" && (
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      ✓ Verified
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
