"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clapperboard,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  Rocket,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { AGE_RATINGS, GENRES } from "@/lib/i18n";
import { useLanguage } from "@/components/LanguageProvider";
import Link from "next/link";

interface CreditDraft {
  id: string;
  role: string;
  customName: string;
  matchedUserId: string | null;
}

const CREW_ROLES = [
  { key: "director", he: "בימוי", en: "Director" },
  { key: "writer", he: "תסריט", en: "Screenwriter" },
  { key: "producer", he: "הפקה", en: "Producer" },
  { key: "cinematographer", he: "צילום", en: "Cinematographer" },
  { key: "editor", he: "עריכת וידאו", en: "Editor" },
  { key: "sound", he: "פסקול / מוזיקה", en: "Sound / Score" },
  { key: "lead_actor", he: "שחקן/ית ראשי/ת", en: "Lead Actor" },
  { key: "supporting_actor", he: "שחקן/ית משנה", en: "Supporting Actor" },
  { key: "art", he: "ארט / תלבושות", en: "Art / Costume" },
];

export default function UploadProjectPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const [userId, setUserId] = useState<string | null>(null);
  const [step, setStep] = useState<number>(1);
  const [customRoleText, setCustomRoleText] = useState("");
  const [title, setTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [type, setType] = useState<"movie" | "series">("movie");
  const [selectedGenres, setSelectedGenres] = useState<string[]>(["drama"]);

  const [posterUrl, setPosterUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [ageRating, setAgeRating] = useState<"all" | "13+" | "16+" | "18+">(
    "all",
  );

  const [videoUrl, setVideoUrl] = useState("");
  const [trailerUrl, setTrailerUrl] = useState("");
  const [durationMinutes, setDurationMinutes] = useState<number>(10);
  const [adBreakMinutes, setAdBreakMinutes] = useState<string>("");
  const [releaseStatus, setReleaseStatus] = useState<"published" | "scheduled">(
    "published",
  );
  const [premiereAt, setPremiereAt] = useState("");

  const [credits, setCredits] = useState<CreditDraft[]>([]);
  const [newRole, setNewRole] = useState("director");
  const [newMemberQuery, setNewMemberQuery] = useState("");
  const [searchingMember, setSearchingMember] = useState(false);

  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push("/login");
      } else {
        setUserId(data.user.id);
      }
    });
  }, [router]);

  function toggleGenre(key: string) {
    setSelectedGenres((prev) =>
      prev.includes(key)
        ? prev.length > 1
          ? prev.filter((g) => g !== key)
          : prev
        : [...prev, key],
    );
  }

  async function handleStorageUpload(
    file: File,
    bucket: "posters" | "videos",
    setter: (url: string) => void,
    fieldKey: string,
  ) {
    if (!userId) return;
    setUploadingField(fieldKey);
    const ext = file.name.split(".").pop() || "bin";
    const path = `${userId}/${fieldKey}_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: true });

    if (error) {
      alert(
        (lang === "he" ? "שגיאה בהעלאה: " : "Upload error: ") + error.message,
      );
    } else {
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      setter(data.publicUrl);
    }
    setUploadingField(null);
  }

  async function handleAddCredit() {
    const query = newMemberQuery.trim();
    if (!query) return;
    setSearchingMember(true);

    const { data: matched } = await supabase
      .from("profiles")
      .select("id, full_name")
      .or(`contact_email.ilike.${query},full_name.ilike.%${query}%`)
      .limit(1)
      .maybeSingle();

    const roleObj = CREW_ROLES.find((r) => r.key === newRole);
    const roleLabel =
      newRole === "other"
        ? customRoleText.trim() || (lang === "he" ? "איש צוות" : "Crew Member")
        : roleObj
          ? lang === "he"
            ? roleObj.he
            : roleObj.en
          : newRole;

    setCredits((prev) => [
      ...prev,
      {
        id: `${Date.now()}_${Math.random()}`,
        role: roleLabel,
        customName: matched ? matched.full_name : query,
        matchedUserId: matched ? matched.id : null,
      },
    ]);

    setNewMemberQuery("");
    setSearchingMember(false);
  }

  async function handlePublishProject() {
    if (!userId) return;
    if (!title.trim() || !synopsis.trim() || !posterUrl.trim()) {
      alert(
        lang === "he"
          ? "יש למלא כותרת, תקציר ופוסטר"
          : "Fill title, synopsis & poster",
      );
      return;
    }

    setSubmitting(true);
    const durationSeconds =
      type === "movie" ? Math.max(1, Math.round(durationMinutes * 60)) : 0;
    const adBreakSeconds =
      type === "movie" && durationMinutes > 30 && adBreakMinutes.trim()
        ? Math.round(Number(adBreakMinutes) * 60)
        : null;

    const { data: createdProject, error: projErr } = await supabase
      .from("projects")
      .insert({
        creator_id: userId,
        title: title.trim(),
        synopsis: synopsis.trim(),
        type,
        poster_url: posterUrl.trim(),
        banner_url: bannerUrl.trim() || null,
        trailer_url: trailerUrl.trim() || null,
        genre: selectedGenres,
        age_rating: ageRating,
        duration_seconds: durationSeconds,
        ad_break_seconds: adBreakSeconds,
        video_url: type === "movie" ? videoUrl.trim() || null : null,
        status: releaseStatus,
        premiere_at:
          releaseStatus === "scheduled" && premiereAt
            ? new Date(premiereAt).toISOString()
            : null,
        is_published: releaseStatus === "published",
      })
      .select("id")
      .single();

    if (projErr || !createdProject) {
      setSubmitting(false);
      alert(
        (lang === "he" ? "שגיאה ביצירת הפרויקט: " : "Error: ") +
          (projErr?.message || ""),
      );
      return;
    }

    if (credits.length > 0) {
      const creditRows = credits.map((c) => ({
        project_id: createdProject.id,
        user_id: c.matchedUserId,
        custom_name: c.customName,
        role: c.role,
        status: c.matchedUserId === userId ? "approved" : "pending",
      }));
      await supabase.from("credits").insert(creditRows);
    }

    setSubmitting(false);
    router.push(`/watch/${createdProject.id}`);
  }
  const stepLabels = [
    {
      id: 1,
      title: lang === "he" ? "1. פרטי הפרויקט" : "1. Details",
      icon: Clapperboard,
    },
    {
      id: 2,
      title: lang === "he" ? "2. נכסים חזותיים" : "2. Visuals",
      icon: ImageIcon,
    },
    {
      id: 3,
      title: lang === "he" ? "3. מדיה ופרסומות" : "3. Media",
      icon: Film,
    },
    {
      id: 4,
      title: lang === "he" ? "4. קרדיטים לצוות" : "4. Credits",
      icon: Users,
    },
  ];
  const [isViewerOnly, setIsViewerOnly] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkAccountRole() {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData.user?.id;
      if (!uid) return;
      const { data: prof } = await supabase
        .from("profiles")
        .select("account_type")
        .eq("id", uid)
        .maybeSingle();
      if (active && prof?.account_type === "viewer") {
        setIsViewerOnly(true);
      }
    }
    void checkAccountRole();
    return () => {
      active = false;
    };
  }, []);

  if (isViewerOnly) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-black text-white">
          {lang === "he"
            ? "העלאת פרויקטים פתוחה ליוצרים וחברות הפקה"
            : "Uploading is available for Creators & Studios"}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400">
          {lang === "he"
            ? "החשבון שלך מוגדר כרגע כצופה וחובב קולנוע. תוכל לשנות את סוג החשבון ליוצר בכל רגע מתוך הגדרות הסטודיו."
            : "Your account is currently set to Viewer. You can switch to a Creator account anytime in your Studio."}
        </p>
        <Link
          href="/studio"
          className="inline-flex items-center justify-center rounded-full bg-amber-500 px-6 py-2.5 text-xs font-black text-zinc-950 hover:bg-amber-400"
        >
          {lang === "he"
            ? "מעבר להגדרות הפרופיל בסטודיו"
            : "Go to Studio Settings"}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">
          {lang === "he"
            ? "העלאת פרויקט חדש ל-TakeOne"
            : "Publish Project on TakeOne"}
        </h1>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stepLabels.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-extrabold transition cursor-pointer ${
                active
                  ? "border-amber-400 bg-amber-500 text-zinc-950"
                  : done
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-white/10 bg-zinc-900/70 text-zinc-400 hover:text-white"
              }`}
            >
              {done ? (
                <Check className="h-4 w-4" />
              ) : (
                <Icon className="h-4 w-4" />
              )}
              <span>{s.title}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-6 sm:p-8 shadow-2xl space-y-6">
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                  {lang === "he" ? "שם הסרט / הסדרה *" : "Project Title *"}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                  {lang === "he" ? "סוג הפרויקט" : "Format"}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["movie", "series"] as const).map((tKey) => (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => setType(tKey)}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold transition cursor-pointer ${
                        type === tKey
                          ? "border-amber-400 bg-amber-500/20 text-amber-300"
                          : "border-white/10 bg-black/40 text-zinc-400"
                      }`}
                    >
                      {tKey === "movie"
                        ? lang === "he"
                          ? "סרט"
                          : "Film"
                        : lang === "he"
                          ? "סדרת רשת"
                          : "Series"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                {lang === "he" ? "תקציר העלילה *" : "Synopsis *"}
              </label>
              <textarea
                rows={4}
                value={synopsis}
                onChange={(e) => setSynopsis(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold text-zinc-300">
                {lang === "he" ? "ז'אנרים" : "Genres"}
              </label>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => toggleGenre(g.key)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                      selectedGenres.includes(g.key)
                        ? "border-amber-400 bg-amber-500 text-zinc-950"
                        : "border-white/15 bg-black/40 text-zinc-300"
                    }`}
                  >
                    {lang === "he" ? g.he : g.en}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-5">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-3">
                <label className="block text-xs font-bold text-zinc-300">
                  {lang === "he" ? "פוסטר קולנועי (2:3) *" : "Poster (2:3) *"}
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-amber-400/40 bg-amber-500/10 py-3 text-xs font-extrabold text-amber-300">
                  {uploadingField === "poster" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>{lang === "he" ? "העלה פוסטר" : "Upload Poster"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f)
                        void handleStorageUpload(
                          f,
                          "posters",
                          setPosterUrl,
                          "poster",
                        );
                    }}
                  />
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={posterUrl}
                  onChange={(e) => setPosterUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white text-left"
                />
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-bold text-zinc-300">
                  {lang === "he" ? "באנר רחב (אופציונלי)" : "Banner (Optional)"}
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-black/40 py-3 text-xs font-bold text-zinc-300">
                  {uploadingField === "banner" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>{lang === "he" ? "העלה באנר" : "Upload Banner"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f)
                        void handleStorageUpload(
                          f,
                          "posters",
                          setBannerUrl,
                          "banner",
                        );
                    }}
                  />
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white text-left"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                {lang === "he" ? "סיווג גיל" : "Age Rating"}
              </label>
              <div className="flex flex-wrap gap-2">
                {AGE_RATINGS.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => setAgeRating(a.key)}
                    className={`rounded-xl border px-4 py-2 text-xs font-bold cursor-pointer ${
                      ageRating === a.key
                        ? "border-amber-400 bg-amber-500 text-zinc-950"
                        : "border-white/15 bg-black/40 text-zinc-300"
                    }`}
                  >
                    {lang === "he" ? a.he : a.en}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            {type === "movie" && (
              <div className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-4">
                <label className="block text-xs font-bold text-amber-400">
                  {lang === "he"
                    ? "קובץ הסרט המלא (MP4 / WebM)"
                    : "Full Film Video"}
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-amber-400/40 bg-amber-500/10 py-3 text-xs font-extrabold text-amber-300">
                  {uploadingField === "video" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>
                    {lang === "he" ? "העלה קובץ וידאו" : "Upload Video"}
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f)
                        void handleStorageUpload(
                          f,
                          "videos",
                          setVideoUrl,
                          "video",
                        );
                    }}
                  />
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white text-left"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                  {lang === "he" ? "קישור לטריילר" : "Trailer URL"}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={trailerUrl}
                  onChange={(e) => setTrailerUrl(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white text-left"
                />
              </div>
              {type === "movie" && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                    {lang === "he" ? "משך הסרט (בדקות)" : "Duration (Minutes)"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white"
                  />
                </div>
              )}
            </div>

            {type === "movie" && durationMinutes > 30 && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 space-y-2">
                <label className="block text-xs font-extrabold text-amber-300">
                  {lang === "he"
                    ? "נקודת הפסקת פרסומת (בדקות)"
                    : "Ad Break Minute"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={durationMinutes - 1}
                  value={adBreakMinutes}
                  onChange={(e) => setAdBreakMinutes(e.target.value)}
                  className="w-36 rounded-xl border border-white/20 bg-zinc-950 px-3 py-1.5 text-sm text-white"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                  {lang === "he" ? "מצב פרסום" : "Release Mode"}
                </label>
                <select
                  value={releaseStatus}
                  onChange={(e) =>
                    setReleaseStatus(
                      e.target.value as "published" | "scheduled",
                    )
                  }
                  className="w-full rounded-xl border border-white/15 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="published">
                    {lang === "he" ? "פרסום מיידי" : "Publish Now"}
                  </option>
                  <option value="scheduled">
                    {lang === "he" ? "בכורה מתוזמנת" : "Scheduled Premiere"}
                  </option>
                </select>
              </div>
              {releaseStatus === "scheduled" && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                    {lang === "he" ? "תאריך ושעת בכורה" : "Premiere Time"}
                  </label>
                  <input
                    type="datetime-local"
                    value={premiereAt}
                    onChange={(e) => setPremiereAt(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-zinc-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
              )}
            </div>
          </div>
        )}
        {step === 4 && (
          <div className="space-y-5">
            <h3 className="text-sm font-black text-white">
              {lang === "he"
                ? "תיוג אנשי צוות ושחקנים (Living Credits)"
                : "Tag Crew & Cast"}
            </h3>

            <div className="flex flex-wrap gap-2">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs font-bold text-white"
              >
                {CREW_ROLES.map((r) => (
                  <option key={r.key} value={r.key}>
                    {lang === "he" ? r.he : r.en}
                  </option>
                ))}
                <option value="other">
                  {lang === "he"
                    ? "+ תפקיד אחר (הקלדה חופשית)"
                    : "+ Other Role (Custom)"}
                </option>
              </select>

              {newRole === "other" && (
                <input
                  type="text"
                  value={customRoleText}
                  onChange={(e) => setCustomRoleText(e.target.value)}
                  placeholder={
                    lang === "he"
                      ? "הקלד שם תפקיד (למשל: תאורן ראשי)..."
                      : "Enter custom role title..."
                  }
                  className="rounded-xl border border-amber-400/40 bg-black/60 px-3 py-2 text-xs text-white"
                />
              )}

              <input
                type="text"
                value={newMemberQuery}
                onChange={(e) => setNewMemberQuery(e.target.value)}
                placeholder={
                  lang === "he" ? "שם או אימייל..." : "Name or email..."
                }
                className="flex-1 min-w-[200px] rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white"
              />

              <button
                type="button"
                disabled={searchingMember}
                onClick={() => void handleAddCredit()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-zinc-950 cursor-pointer"
              >
                {searchingMember ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>{lang === "he" ? "הוסף קרדיט" : "Add Credit"}</span>
              </button>
            </div>

            {credits.length > 0 && (
              <div className="space-y-2">
                {credits.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                        {c.role}
                      </span>
                      <span className="font-extrabold text-white">
                        {c.customName}
                      </span>
                      {c.matchedUserId && (
                        <span className="text-[11px] text-emerald-400">✓</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCredits((prev) =>
                          prev.filter((item) => item.id !== c.id),
                        )
                      }
                      className="text-zinc-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/10 pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-bold text-zinc-300 disabled:opacity-40 cursor-pointer"
          >
            {lang === "he" ? "שלב קודם" : "Previous"}
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="rounded-full bg-white px-6 py-2 text-xs font-black text-zinc-950 cursor-pointer"
            >
              {lang === "he" ? "המשך" : "Next"}
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handlePublishProject()}
              className="inline-flex items-center gap-2 rounded-full bg-amber-500 px-7 py-2.5 text-xs font-black text-zinc-950 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Rocket className="h-4 w-4" />
              )}
              <span>{lang === "he" ? "פרסם פרויקט" : "Publish"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
