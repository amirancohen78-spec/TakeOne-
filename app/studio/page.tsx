"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  ExternalLink,
  Film,
  Loader2,
  PlusCircle,
  Save,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CinemaProject } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";
import { CreatorAnalyticsCard } from "@/components/CreatorAnalyticsCard";
import { StudioFriendsCard } from "@/components/StudioFriendsCard";

interface ProfileData {
  id: string;
  full_name: string;
  account_type: string;
  is_admin?: boolean;
  bio: string | null;
  primary_role: string | null;
  contact_email: string | null;
  website_url: string | null;
  avatar_url?: string | null;
  banner_url?: string | null;
}

interface IncomingCredit {
  id: string;
  role: string;
  status: "pending" | "approved" | "rejected";
  project_id: string;
  projects?: {
    title: string;
    poster_url: string;
  } | null;
}

export default function StudioPage() {
  const router = useRouter();
  const { lang } = useLanguage();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [fullName, setFullName] = useState("");
  const [primaryRole, setPrimaryRole] = useState("");
  const [bio, setBio] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [uploadingImg, setUploadingImg] = useState<"avatar" | "banner" | null>(
    null,
  );

  const [myProjects, setMyProjects] = useState<CinemaProject[]>([]);
  const [myCredits, setMyCredits] = useState<IncomingCredit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadStudio() {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      const isUserAdmin = Boolean((prof as ProfileData | null)?.is_admin);

      let projQuery = supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (!isUserAdmin) {
        projQuery = projQuery.eq("creator_id", user.id);
      }

      const { data: projs } = await projQuery;

      const { data: creds } = await supabase
        .from("credits")
        .select("id, role, status, project_id, projects(title, poster_url)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (active) {
        const p = prof as ProfileData | null;
        setProfile(p);
        setFullName(p?.full_name || "");
        setPrimaryRole(p?.primary_role || "");
        setBio(p?.bio || "");
        setWebsiteUrl(p?.website_url || "");
        setAvatarUrl(p?.avatar_url || "");
        setBannerUrl(p?.banner_url || "");

        setMyProjects((projs as CinemaProject[]) || []);
        setMyCredits((creds as unknown as IncomingCredit[]) || []);
        setLoading(false);
      }
    }

    void loadStudio();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleCreditDecision(
    creditId: string,
    decision: "approved" | "rejected",
  ) {
    const { error } = await supabase
      .from("credits")
      .update({ status: decision })
      .eq("id", creditId);

    if (!error) {
      setMyCredits((prev) =>
        prev.map((c) => (c.id === creditId ? { ...c, status: decision } : c)),
      );
    }
  }
  async function handleProfileImageUpload(
    file: File,
    kind: "avatar" | "banner",
  ) {
    if (!profile?.id) return;
    setUploadingImg(kind);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${profile.id}/${kind}_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true });

    if (error) {
      alert(error.message);
    } else {
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      if (kind === "avatar") setAvatarUrl(data.publicUrl);
      else setBannerUrl(data.publicUrl);
    }
    setUploadingImg(null);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const { data: authData } = await supabase.auth.getUser();
    const uid = profile?.id || authData.user?.id;
    if (!uid) {
      setSaving(false);
      alert(lang === "he" ? "יש להתחבר מחדש" : "Please sign in again");
      return;
    }

    const cleanName =
      fullName.trim() || authData.user?.email?.split("@")[0] || "Creator";

    const { error } = await supabase.from("profiles").upsert({
      id: uid,
      full_name: cleanName,
      account_type: profile?.account_type || "creator",
      primary_role: primaryRole.trim() || null,
      bio: bio.trim() || null,
      website_url: websiteUrl.trim() || null,
      contact_email: authData.user?.email || null,
      avatar_url: avatarUrl.trim() || null,
      banner_url: bannerUrl.trim() || null,
    });

    if (!error) {
      await supabase.auth.updateUser({
        data: { full_name: cleanName },
      });
    }

    setSaving(false);
    if (error) {
      alert(
        (lang === "he" ? "שגיאה בשמירת הפרופיל: " : "Save error: ") +
          error.message,
      );
      return;
    }

    alert(lang === "he" ? "הפרופיל עודכן בהצלחה!" : "Profile updated!");
    window.location.reload();
  }

  async function handleDeleteProject(projectId: string, title: string) {
    const ok = window.confirm(
      lang === "he"
        ? `למחוק לצמיתות את "${title}"?`
        : `Permanently delete "${title}"?`,
    );
    if (!ok) return;

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", projectId);

    if (!error) {
      setMyProjects((prev) => prev.filter((p) => p.id !== projectId));
    }
  }

  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-zinc-400">
        {lang === "he" ? "טוען סטודיו אישי..." : "Loading creator studio..."}
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            {lang === "he" ? "הסטודיו האישי שלי" : "My Creator Studio"}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            {lang === "he"
              ? "ניהול פרופיל מקצועי, אישור קרדיטים חיים והעלאת פרויקטים"
              : "Manage your industry profile, approve living credits, and publish releases"}
          </p>
        </div>
        <CreatorAnalyticsCard projectIds={myProjects.map((p) => p.id)} />
        {profile?.id && <StudioFriendsCard userId={profile.id} />}

        <div className="flex flex-wrap items-center gap-3">
          {profile && (
            <Link
              href={`/creator/${profile.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-zinc-200 transition"
            >
              <ExternalLink className="h-3.5 w-3.5 text-amber-400" />
              <span>
                {lang === "he"
                  ? "צפה בתיק העבודות הציבורי"
                  : "View Public Portfolio"}
              </span>
            </Link>
          )}
          <Link
            href="/upload"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 px-5 py-2 text-xs font-black text-zinc-950 transition shadow-md"
          >
            <PlusCircle className="h-4 w-4" />
            <span>{lang === "he" ? "העלה פרויקט חדש" : "New Project"}</span>
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-white/10 bg-zinc-900/80 p-6 space-y-4">
        <div className="flex items-center gap-2 text-amber-400">
          <UserCheck className="h-5 w-5" />
          <h2 className="text-lg font-black text-white">
            {lang === "he"
              ? "קרדיטים מקצועיים ותיוגים (Living Credits)"
              : "Living Credits & Crew Tags"}
          </h2>
        </div>

        {myCredits.length === 0 ? (
          <p className="text-xs text-zinc-400">
            {lang === "he"
              ? "עדיין לא תויגת בפרויקטים. כאשר במאי או מפיק יתייגו אותך, הבקשה תופיע כאן לאישור."
              : "No credit tags yet. When a director or producer tags you, it will appear here for approval."}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {myCredits.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-3.5"
              >
                <div className="space-y-1">
                  <Link
                    href={`/watch/${c.project_id}`}
                    className="text-sm font-extrabold text-white hover:text-amber-400"
                  >
                    {c.projects?.title || "TakeOne Project"}
                  </Link>
                  <div className="text-xs text-amber-400 font-bold">
                    {c.role}
                  </div>
                </div>

                {c.status === "pending" ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void handleCreditDecision(c.id, "approved")
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-black text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{lang === "he" ? "אשר" : "Approve"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCreditDecision(c.id, "rejected")
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-zinc-300 hover:text-rose-400 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                      c.status === "approved"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-rose-500/20 text-rose-300"
                    }`}
                  >
                    {c.status === "approved"
                      ? lang === "he"
                        ? "✓ מאושר בפורטפוליו"
                        : "✓ Approved"
                      : lang === "he"
                        ? "נדחה"
                        : "Rejected"}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-zinc-900/80 p-6 space-y-4 h-fit"
        >
          <h2 className="text-lg font-black text-white">
            {lang === "he" ? "פרטי פרופיל מקצועי" : "Industry Profile"}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-amber-400/40 bg-amber-500/10 p-3 text-center text-xs font-bold text-amber-300 hover:bg-amber-500/20">
              <span>
                {uploadingImg === "avatar"
                  ? "..."
                  : lang === "he"
                    ? "העלה תמונת פרופיל"
                    : "Upload Avatar"}
              </span>
              {avatarUrl && (
                <span className="text-[10px] text-emerald-400">✓ הועלתה</span>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleProfileImageUpload(f, "avatar");
                }}
              />
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-white/15 bg-black/40 p-3 text-center text-xs font-bold text-zinc-300 hover:text-white">
              <span>
                {uploadingImg === "banner"
                  ? "..."
                  : lang === "he"
                    ? "העלה באנר לעמוד"
                    : "Upload Banner"}
              </span>
              {bannerUrl && (
                <span className="text-[10px] text-emerald-400">✓ הועלה</span>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleProfileImageUpload(f, "banner");
                }}
              />
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              {lang === "he" ? "שם מלא / שם חברת הפקה" : "Full Name / Studio"}
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              {lang === "he"
                ? "תפקיד ראשי בתעשייה (לדוגמה: במאי וצלם)"
                : "Primary Role (e.g. Director & DOP)"}
            </label>
            <input
              type="text"
              value={primaryRole}
              onChange={(e) => setPrimaryRole(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              {lang === "he" ? "ביוגרפיה קצרה וניסיון" : "Short Bio & Credits"}
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-300">
              {lang === "he"
                ? "אתר אישי / Showreel / לינקדאין"
                : "Website / Showreel URL"}
            </label>
            <input
              type="url"
              dir="ltr"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white text-left"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 py-2.5 text-xs font-black text-zinc-950 transition cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{lang === "he" ? "שמור פרופיל" : "Save Profile"}</span>
          </button>
        </form>
        <section className="lg:col-span-7 rounded-2xl border border-white/10 bg-zinc-900/80 p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-400">
            <Film className="h-5 w-5" />
            <h2 className="text-lg font-black text-white">
              {lang === "he"
                ? `הפרויקטים שלי (${myProjects.length})`
                : `My Releases (${myProjects.length})`}
            </h2>
          </div>

          {myProjects.length === 0 ? (
            <p className="text-xs text-zinc-400">
              {lang === "he"
                ? "עדיין לא העלית סרטים או סדרות. לחץ על 'העלה פרויקט חדש' כדי להתחיל!"
                : "You haven't published any projects yet. Click 'New Project' to start!"}
            </p>
          ) : (
            <div className="space-y-3">
              {myProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/40 p-3"
                >
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proj.poster_url}
                      alt={proj.title}
                      className="h-14 w-10 rounded object-cover bg-zinc-950"
                    />
                    <div>
                      <Link
                        href={`/watch/${proj.id}`}
                        className="text-sm font-extrabold text-white hover:text-amber-400"
                      >
                        {proj.title}
                      </Link>
                      <div className="text-[11px] text-zinc-400">
                        {proj.type === "series"
                          ? lang === "he"
                            ? "סדרת רשת"
                            : "Series"
                          : lang === "he"
                            ? "סרט"
                            : "Film"}{" "}
                        • {proj.status}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {proj.type === "series" && (
                      <Link
                        href={`/studio/episodes/${proj.id}`}
                        className="rounded-lg bg-amber-500/20 border border-amber-400/40 px-3 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-amber-500/30 transition"
                      >
                        {lang === "he" ? "נהל פרקים" : "Episodes"}
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        void handleDeleteProject(proj.id, proj.title)
                      }
                      className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
