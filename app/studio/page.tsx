"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  Check,
  ExternalLink,
  Film,
  Image as ImageIcon,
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

interface StudioProfile {
  id: string;
  full_name: string;
  account_type: "viewer" | "creator" | "production_company";
  primary_role?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  banner_url?: string | null;
  website_url?: string | null;
  instagram_url?: string | null;
}

interface PendingCredit {
  id: string;
  role: string;
  custom_name: string | null;
  status: string;
  project_id: string;
  projects?: { title: string } | null;
}

export default function StudioDashboardPage() {
  const router = useRouter();
  const { lang } = useLanguage();

  const [profile, setProfile] = useState<StudioProfile | null>(null);
  const [myProjects, setMyProjects] = useState<CinemaProject[]>([]);
  const [pendingCredits, setPendingCredits] = useState<PendingCredit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [accountType, setAccountType] = useState<
    "viewer" | "creator" | "production_company"
  >("viewer");
  const [primaryRole, setPrimaryRole] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState<
    "avatar" | "banner" | null
  >(null);

  useEffect(() => {
    let active = true;

    async function loadStudio() {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData.user;
      if (!user) {
        router.push("/login");
        return;
      }

      const [{ data: prof }, { data: projs }, { data: creds }] =
        await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
          supabase
            .from("projects")
            .select("*")
            .eq("creator_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("credits")
            .select(
              "id, role, custom_name, status, project_id, projects(title)",
            )
            .eq("user_id", user.id)
            .eq("status", "pending"),
        ]);

      if (active) {
        const p = (prof as StudioProfile) || null;
        setProfile(p);
        if (p) {
          setFullName(p.full_name || "");
          setAccountType(p.account_type || "viewer");
          setPrimaryRole(p.primary_role || "");
          setBio(p.bio || "");
          setAvatarUrl(p.avatar_url || "");
          setBannerUrl(p.banner_url || "");
          setWebsiteUrl(p.website_url || "");
          setInstagramUrl(p.instagram_url || "");
        }
        setMyProjects((projs as CinemaProject[]) || []);
        setPendingCredits((creds as unknown as PendingCredit[]) || []);
        setLoading(false);
      }
    }

    void loadStudio();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleImageUpload(file: File, kind: "avatar" | "banner") {
    if (!profile) return;
    setUploadingImage(kind);
    const ext = file.name.split(".").pop() || "jpg";
    const filePath = `${profile.id}/${kind}_${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from("images")
      .upload(filePath, file, { upsert: true });

    if (error) {
      alert(error.message);
      setUploadingImage(null);
      return;
    }

    const { data: pub } = supabase.storage
      .from("images")
      .getPublicUrl(filePath);
    if (kind === "avatar") {
      setAvatarUrl(pub.publicUrl);
    } else {
      setBannerUrl(pub.publicUrl);
    }
    setUploadingImage(null);
  }
  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim() || profile.full_name,
        account_type: accountType,
        primary_role: primaryRole.trim() || null,
        bio: bio.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        banner_url: accountType === "viewer" ? null : bannerUrl.trim() || null,
        website_url: websiteUrl.trim() || null,
        instagram_url: instagramUrl.trim() || null,
      })
      .eq("id", profile.id);

    setSaving(false);
    if (error) {
      alert(error.message);
      return;
    }

    setProfile((prev) =>
      prev
        ? {
            ...prev,
            full_name: fullName.trim() || prev.full_name,
            account_type: accountType,
            avatar_url: avatarUrl.trim() || null,
            banner_url:
              accountType === "viewer" ? null : bannerUrl.trim() || null,
          }
        : null,
    );

    alert(
      lang === "he" ? "הפרופיל נשמר בהצלחה!" : "Profile updated successfully!",
    );
  }

  async function handleCreditDecision(
    creditId: string,
    decision: "approved" | "rejected",
  ) {
    const { error } = await supabase
      .from("credits")
      .update({ status: decision })
      .eq("id", creditId);

    if (!error) {
      setPendingCredits((prev) => prev.filter((c) => c.id !== creditId));
    }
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

  if (loading || !profile) {
    return (
      <div className="py-24 text-center text-sm text-zinc-400">
        {lang === "he" ? "טוען נתונים..." : "Loading workspace..."}
      </div>
    );
  }

  const isViewer = profile.account_type === "viewer";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={fullName || profile.full_name}
              className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover border-2 border-amber-400 shadow-lg flex-shrink-0"
            />
          ) : (
            <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-amber-500/20 border-2 border-amber-400/50 text-2xl font-black text-amber-400 flex-shrink-0">
              {(fullName || profile.full_name || "U").charAt(0)}
            </div>
          )}

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              {isViewer
                ? lang === "he"
                  ? "האזור האישי שלי"
                  : "My Personal Hub"
                : lang === "he"
                  ? "הסטודיו האישי שלי"
                  : "My Creator Studio"}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-zinc-400">
              {isViewer
                ? lang === "he"
                  ? "ניהול פרופיל אישי, חברים ותיבת הודעות"
                  : "Manage your personal profile, friends, and messages"
                : lang === "he"
                  ? "ניהול פרופיל מקצועי, אישור קרדיטים חיים והעלאת פרויקטים"
                  : "Manage your professional profile, living credits, and releases"}
            </p>
          </div>
        </div>

        {!isViewer && (
          <div className="flex flex-wrap items-center gap-3">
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

            <Link
              href="/upload"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 px-5 py-2 text-xs font-black text-zinc-950 shadow-lg transition"
            >
              <PlusCircle className="h-4 w-4" />
              <span>
                {lang === "he" ? "העלה פרויקט חדש" : "Upload Project"}
              </span>
            </Link>
          </div>
        )}
      </div>

      {!isViewer && (
        <CreatorAnalyticsCard projectIds={myProjects.map((p) => p.id)} />
      )}

      <StudioFriendsCard userId={profile.id} />
      {pendingCredits.length > 0 && (
        <section className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-400">
            <UserCheck className="h-5 w-5" />
            <h2 className="text-base font-black">
              {lang === "he"
                ? `בקשות לאישור קרדיט (${pendingCredits.length})`
                : `Pending Credit Approvals (${pendingCredits.length})`}
            </h2>
          </div>

          <div className="space-y-2.5">
            {pendingCredits.map((cred) => (
              <div
                key={cred.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-950/80 p-3.5 text-xs"
              >
                <div>
                  <span className="font-bold text-amber-400">{cred.role}</span>{" "}
                  <span className="text-zinc-300">
                    {lang === "he" ? "בפרויקט" : "on"}
                  </span>{" "}
                  <strong className="text-white">
                    {cred.projects?.title || "TakeOne"}
                  </strong>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void handleCreditDecision(cred.id, "approved")
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 font-black text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{lang === "he" ? "אשר קרדיט" : "Approve"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCreditDecision(cred.id, "rejected")
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-bold text-zinc-300 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{lang === "he" ? "דחה" : "Reject"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-white/10 bg-zinc-900/80 p-6 sm:p-8 space-y-6"
      >
        <h2 className="text-lg font-black text-white">
          {lang === "he" ? "עריכת פרופיל ותמונות" : "Edit Profile & Media"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-zinc-300">
              {lang === "he" ? "שם מלא / שם במה" : "Display Name"}
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-zinc-300">
              {lang === "he" ? "סוג חשבון" : "Account Type"}
            </label>
            <select
              value={accountType}
              onChange={(e) =>
                setAccountType(
                  e.target.value as "viewer" | "creator" | "production_company",
                )
              }
              className="w-full rounded-xl border border-white/15 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
            >
              <option value="viewer">
                {lang === "he" ? "צופה וחובב קולנוע" : "Viewer & Film Fan"}
              </option>
              <option value="creator">
                {lang === "he"
                  ? "יוצר / שחקן / איש צוות"
                  : "Creator / Cast / Crew"}
              </option>
              <option value="production_company">
                {lang === "he"
                  ? "חברת הפקה / בית ספר לקולנוע"
                  : "Production Studio / School"}
              </option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
              <Camera className="h-4 w-4 text-amber-400" />
              <span>{lang === "he" ? "תמונת פרופיל" : "Profile Avatar"}</span>
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageUpload(file, "avatar");
              }}
              className="text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-500 file:px-3 file:py-1.5 file:text-xs file:font-black file:text-zinc-950 cursor-pointer"
            />
            {uploadingImage === "avatar" && (
              <p className="text-[11px] text-amber-400">
                {lang === "he" ? "מעלה תמונה..." : "Uploading..."}
              </p>
            )}
          </div>

          {accountType !== "viewer" && (
            <div className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
                <ImageIcon className="h-4 w-4 text-amber-400" />
                <span>
                  {lang === "he"
                    ? "תמונת באנר (לעמוד הפורטפוליו)"
                    : "Portfolio Banner Image"}
                </span>
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImageUpload(file, "banner");
                }}
                className="text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-500 file:px-3 file:py-1.5 file:text-xs file:font-black file:text-zinc-950 cursor-pointer"
              />
              {uploadingImage === "banner" && (
                <p className="text-[11px] text-amber-400">
                  {lang === "he" ? "מעלה באנר..." : "Uploading..."}
                </p>
              )}
            </div>
          )}
        </div>
        {accountType !== "viewer" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                {lang === "he" ? "תפקיד ראשי בתעשייה" : "Primary Role"}
              </label>
              <input
                type="text"
                value={primaryRole}
                onChange={(e) => setPrimaryRole(e.target.value)}
                placeholder={
                  lang === "he" ? "במאי, שחקנית, צלם..." : "Director, Actor..."
                }
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                {lang === "he" ? "אתר אינטרנט / תיק עבודות" : "Website URL"}
              </label>
              <input
                type="url"
                dir="ltr"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white text-left"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-zinc-300">
                {lang === "he" ? "קישור לאינסטגרם" : "Instagram URL"}
              </label>
              <input
                type="url"
                dir="ltr"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com..."
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white text-left"
              />
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-bold text-zinc-300">
            {lang === "he" ? "אודות / ביוגרפיה קצרה" : "Short Bio"}
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 px-6 py-2.5 text-xs font-black text-zinc-950 shadow-lg cursor-pointer disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>
            {saving
              ? lang === "he"
                ? "שומר..."
                : "Saving..."
              : lang === "he"
                ? "שמור שינויים"
                : "Save Changes"}
          </span>
        </button>
      </form>

      {(!isViewer || myProjects.length > 0) && (
        <section className="space-y-4">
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
                ? "עדיין לא העלית פרויקטים. לחץ על 'העלה פרויקט חדש' למעלה כדי להתחיל!"
                : "You haven't uploaded any projects yet."}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {myProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-900/80 p-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proj.poster_url}
                      alt={proj.title}
                      className="h-14 w-10 rounded object-cover bg-black flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <Link
                        href={`/watch/${proj.id}`}
                        className="block truncate text-sm font-black text-white hover:text-amber-400"
                      >
                        {proj.title}
                      </Link>
                      <span className="text-[11px] text-zinc-400">
                        {proj.status}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void handleDeleteProject(proj.id, proj.title)
                    }
                    title={lang === "he" ? "מחק פרויקט" : "Delete"}
                    className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-rose-400 cursor-pointer flex-shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
