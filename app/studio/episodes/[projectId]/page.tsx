"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

interface EpisodeRow {
  id: string;
  season_number: number;
  episode_number: number;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  video_url: string;
  duration_seconds: number;
  status: string;
}

export default function ManageEpisodesPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params?.projectId as string;
  const { lang } = useLanguage();

  const [projectTitle, setProjectTitle] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [episodes, setEpisodes] = useState<EpisodeRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [seasonNum, setSeasonNum] = useState<number>(1);
  const [episodeNum, setEpisodeNum] = useState<number>(1);
  const [epTitle, setEpTitle] = useState("");
  const [epDesc, setEpDesc] = useState("");
  const [epThumb, setEpThumb] = useState("");
  const [epVideo, setEpVideo] = useState("");
  const [epDurationMin, setEpDurationMin] = useState<number>(8);
  const [uploading, setUploading] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    let active = true;

    async function loadData() {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        router.push("/login");
        return;
      }
      if (active) setUserId(authData.user.id);

      const { data: proj } = await supabase
        .from("projects")
        .select("title")
        .eq("id", projectId)
        .single();

      const { data: eps } = await supabase
        .from("episodes")
        .select("*")
        .eq("project_id", projectId)
        .order("season_number", { ascending: true })
        .order("episode_number", { ascending: true });

      if (active) {
        setProjectTitle(proj?.title || "");
        const list = (eps as EpisodeRow[]) || [];
        setEpisodes(list);
        setEpisodeNum(list.length + 1);
        setLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, [projectId, router]);

  async function handleFileUpload(
    file: File,
    bucket: "posters" | "videos",
    setter: (url: string) => void,
    key: string,
  ) {
    if (!userId) return;
    setUploading(key);
    const ext = file.name.split(".").pop() || "bin";
    const path = `${userId}/ep_${key}_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: true });

    if (error) {
      alert(error.message);
    } else {
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      setter(data.publicUrl);
    }
    setUploading(null);
  }

  async function handleAddEpisode(e: React.FormEvent) {
    e.preventDefault();
    if (!epTitle.trim() || !epVideo.trim()) {
      alert(
        lang === "he"
          ? "יש למלא שם פרק וקובץ/קישור וידאו"
          : "Please enter episode title and video URL",
      );
      return;
    }

    setSaving(true);
    const { data: inserted, error } = await supabase
      .from("episodes")
      .insert({
        project_id: projectId,
        season_number: seasonNum,
        episode_number: episodeNum,
        title: epTitle.trim(),
        description: epDesc.trim() || null,
        thumbnail_url: epThumb.trim() || null,
        video_url: epVideo.trim(),
        duration_seconds: Math.max(1, Math.round(epDurationMin * 60)),
        status: "published",
      })
      .select("*")
      .single();

    setSaving(false);
    if (error || !inserted) {
      alert(error?.message || "Error adding episode");
      return;
    }

    const updated = [...episodes, inserted as EpisodeRow];
    setEpisodes(updated);
    setEpTitle("");
    setEpDesc("");
    setEpThumb("");
    setEpVideo("");
    setEpisodeNum(updated.length + 1);
  }

  async function handleDeleteEpisode(epId: string) {
    const ok = window.confirm(
      lang === "he" ? "למחוק את הפרק לצמיתות?" : "Delete this episode?",
    );
    if (!ok) return;
    const { error } = await supabase.from("episodes").delete().eq("id", epId);
    if (!error) {
      setEpisodes((prev) => prev.filter((item) => item.id !== epId));
    }
  }
  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-zinc-400">
        {lang === "he" ? "טוען פרקי סדרה..." : "Loading episodes..."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:underline mb-2"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>{lang === "he" ? "חזרה לסטודיו" : "Back to Studio"}</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            {lang === "he"
              ? `ניהול פרקים: ${projectTitle}`
              : `Manage Episodes: ${projectTitle}`}
          </h1>
        </div>

        <Link
          href={`/watch/${projectId}`}
          className="rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-white"
        >
          {lang === "he" ? "צפה בסדרה באתר" : "Watch Series"}
        </Link>
      </div>

      {/* טופס הוספת פרק חדש */}
      <form
        onSubmit={handleAddEpisode}
        className="rounded-2xl border border-white/10 bg-zinc-900/80 p-6 space-y-5"
      >
        <h2 className="text-lg font-black text-amber-400">
          {lang === "he" ? "הוספת פרק חדש" : "Add New Episode"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              {lang === "he" ? "עונה" : "Season"}
            </label>
            <input
              type="number"
              min={1}
              value={seasonNum}
              onChange={(e) => setSeasonNum(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              {lang === "he" ? "מספר פרק" : "Episode #"}
            </label>
            <input
              type="number"
              min={1}
              value={episodeNum}
              onChange={(e) => setEpisodeNum(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              {lang === "he" ? "שם הפרק *" : "Episode Title *"}
            </label>
            <input
              type="text"
              required
              value={epTitle}
              onChange={(e) => setEpTitle(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-zinc-300">
            {lang === "he" ? "תקציר הפרק (אופציונלי)" : "Episode Summary"}
          </label>
          <textarea
            rows={2}
            value={epDesc}
            onChange={(e) => setEpDesc(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-zinc-300">
              {lang === "he" ? "קובץ וידאו של הפרק *" : "Episode Video *"}
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-400/40 bg-amber-500/10 py-2 text-xs font-extrabold text-amber-300">
              {uploading === "video" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{lang === "he" ? "העלה וידאו" : "Upload Video"}</span>
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    void handleFileUpload(f, "videos", setEpVideo, "video");
                }}
              />
            </label>
            <input
              type="url"
              dir="ltr"
              required
              value={epVideo}
              onChange={(e) => setEpVideo(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-white text-left"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-zinc-300">
              {lang === "he" ? "תמונת פרק (אופציונלי)" : "Thumbnail"}
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-black/40 py-2 text-xs font-bold text-zinc-300">
              {uploading === "thumb" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{lang === "he" ? "העלה תמונה" : "Upload Image"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    void handleFileUpload(f, "posters", setEpThumb, "thumb");
                }}
              />
            </label>
            <input
              type="url"
              dir="ltr"
              value={epThumb}
              onChange={(e) => setEpThumb(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-white text-left"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              {lang === "he" ? "משך הפרק (בדקות)" : "Duration (Min)"}
            </label>
            <input
              type="number"
              min={1}
              max={120}
              value={epDurationMin}
              onChange={(e) => setEpDurationMin(Number(e.target.value))}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 px-6 py-2.5 text-xs font-black text-zinc-950 cursor-pointer disabled:opacity-50"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>{lang === "he" ? "פרסם פרק לסדרה" : "Publish Episode"}</span>
        </button>
      </form>

      {/* רשימת הפרקים הקיימים */}
      <section className="space-y-3">
        <h2 className="text-lg font-black text-white">
          {lang === "he"
            ? `פרקים שפורסמו (${episodes.length})`
            : `Published Episodes (${episodes.length})`}
        </h2>

        {episodes.length === 0 ? (
          <p className="text-xs text-zinc-400">
            {lang === "he"
              ? "טרם הועלו פרקים לסדרה זו."
              : "No episodes uploaded yet."}
          </p>
        ) : (
          <div className="space-y-2.5">
            {episodes.map((ep) => (
              <div
                key={ep.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/70 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400 font-black text-xs">
                    S{ep.season_number}E{ep.episode_number}
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white">
                      {ep.title}
                    </div>
                    <div className="text-xs text-zinc-400">
                      {Math.round(ep.duration_seconds / 60)}{" "}
                      {lang === "he" ? "דק׳" : "min"}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteEpisode(ep.id)}
                  className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
