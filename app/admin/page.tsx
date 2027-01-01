"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  Eye,
  Film,
  Megaphone,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CinemaProject } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";

const OWNER_EMAIL = "amirancohen78@gmail.com";

type StaffRole = "none" | "support" | "team_lead" | "supervisor" | "admin";

interface AdminUserRow {
  id: string;
  full_name: string;
  contact_email: string | null;
  account_type: "viewer" | "creator" | "production_company";
  primary_role: string | null;
  is_admin: boolean;
  staff_role?: StaffRole;
  created_at: string;
}

interface AdminCreditRow {
  id: string;
  role: string;
  custom_name: string | null;
  status: "pending" | "approved" | "rejected";
  project_id: string;
  projects?: { title: string } | null;
}

interface AdminAdRow {
  id: string;
  sponsor_name: string;
  placement: "video_preroll" | "video_midroll" | "home_banner";
  media_url: string;
  target_url: string;
  cta_text: string;
  impressions_count: number;
  clicks_count: number;
  is_active: boolean;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { lang } = useLanguage();

  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "users" | "projects" | "credits" | "ads"
  >("users");
  const [searchQuery, setSearchQuery] = useState("");

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [projects, setProjects] = useState<CinemaProject[]>([]);
  const [credits, setCredits] = useState<AdminCreditRow[]>([]);
  const [qualifiedViewsCount, setQualifiedViewsCount] = useState(0);

  const [ads, setAds] = useState<AdminAdRow[]>([]);
  const [sponsorName, setSponsorName] = useState("");
  const [adPlacement, setAdPlacement] = useState<
    "video_preroll" | "video_midroll" | "home_banner"
  >("home_banner");
  const [adMediaUrl, setAdMediaUrl] = useState("");
  const [adTargetUrl, setAdTargetUrl] = useState("");
  const [adCtaText, setAdCtaText] = useState("");

  useEffect(() => {
    let active = true;

    async function initAdmin() {
      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData.user;
      if (!currentUser) {
        router.push("/login");
        return;
      }

      const { data: myProf } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", currentUser.id)
        .maybeSingle();

      const isAdminUser =
        Boolean(myProf?.is_admin) ||
        currentUser.email?.toLowerCase() === OWNER_EMAIL;

      if (!isAdminUser) {
        router.push("/");
        return;
      }

      if (active) setAuthorized(true);

      const [
        { data: allUsers },
        { data: allProjs },
        { data: allCreds },
        { count: viewsCount },
        { data: allAds },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("projects")
          .select("*, profiles(full_name)")
          .order("created_at", { ascending: false }),
        supabase
          .from("credits")
          .select("id, role, custom_name, status, project_id, projects(title)")
          .order("created_at", { ascending: false }),
        supabase
          .from("views_leads")
          .select("id", { count: "exact", head: true })
          .eq("is_qualified_view", true),
        supabase
          .from("ad_campaigns")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (active) {
        setUsers((allUsers as AdminUserRow[]) || []);
        setProjects((allProjs as CinemaProject[]) || []);
        setCredits((allCreds as unknown as AdminCreditRow[]) || []);
        setQualifiedViewsCount(viewsCount || 0);
        setAds((allAds as AdminAdRow[]) || []);
        setLoading(false);
      }
    }

    void initAdmin();
    return () => {
      active = false;
    };
  }, [router]);
  async function handleChangeStaffRole(
    target: AdminUserRow,
    nextRole: StaffRole,
  ) {
    if (
      target.contact_email?.toLowerCase() === OWNER_EMAIL &&
      nextRole !== "admin"
    ) {
      alert(
        lang === "he"
          ? "לא ניתן לשנות את תפקיד האדמין של בעל המערכת הראשי."
          : "Cannot change primary owner admin role.",
      );
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        staff_role: nextRole,
        is_admin: nextRole === "admin",
      })
      .eq("id", target.id);

    if (error) {
      alert(error.message);
      return;
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === target.id
          ? { ...u, staff_role: nextRole, is_admin: nextRole === "admin" }
          : u,
      ),
    );
  }

  async function handleChangeAccountType(
    userId: string,
    nextType: "viewer" | "creator" | "production_company",
  ) {
    const { error } = await supabase
      .from("profiles")
      .update({ account_type: nextType })
      .eq("id", userId);

    if (!error) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, account_type: nextType } : u,
        ),
      );
    }
  }

  async function handleChangeProjectStatus(
    projectId: string,
    nextStatus: "published" | "draft" | "scheduled",
  ) {
    const { error } = await supabase
      .from("projects")
      .update({
        status: nextStatus,
        is_published: nextStatus === "published",
      })
      .eq("id", projectId);

    if (!error) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, status: nextStatus } : p,
        ),
      );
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
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
    }
  }

  async function handleApproveCredit(creditId: string) {
    const { error } = await supabase
      .from("credits")
      .update({ status: "approved" })
      .eq("id", creditId);

    if (!error) {
      setCredits((prev) =>
        prev.map((c) => (c.id === creditId ? { ...c, status: "approved" } : c)),
      );
    }
  }

  async function handleCreateAd(e: React.FormEvent) {
    e.preventDefault();
    if (!sponsorName.trim() || !adMediaUrl.trim() || !adTargetUrl.trim())
      return;

    const { data: created, error } = await supabase
      .from("ad_campaigns")
      .insert({
        sponsor_name: sponsorName.trim(),
        placement: adPlacement,
        media_url: adMediaUrl.trim(),
        target_url: adTargetUrl.trim(),
        cta_text:
          adCtaText.trim() || (lang === "he" ? "לפרטים נוספים" : "Learn More"),
        is_active: true,
      })
      .select("*")
      .single();

    if (error) {
      alert(error.message);
      return;
    }

    if (created) {
      setAds((prev) => [created as AdminAdRow, ...prev]);
      setSponsorName("");
      setAdMediaUrl("");
      setAdTargetUrl("");
      setAdCtaText("");
    }
  }

  async function handleToggleAdActive(ad: AdminAdRow) {
    const nextState = !ad.is_active;
    const { error } = await supabase
      .from("ad_campaigns")
      .update({ is_active: nextState })
      .eq("id", ad.id);

    if (!error) {
      setAds((prev) =>
        prev.map((item) =>
          item.id === ad.id ? { ...item, is_active: nextState } : item,
        ),
      );
    }
  }

  async function handleDeleteAd(adId: string) {
    const { error } = await supabase
      .from("ad_campaigns")
      .delete()
      .eq("id", adId);

    if (!error) {
      setAds((prev) => prev.filter((item) => item.id !== adId));
    }
  }

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        (u.contact_email || "").toLowerCase().includes(q) ||
        (u.primary_role || "").toLowerCase().includes(q),
    );
  }, [users, searchQuery]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.profiles?.full_name || "").toLowerCase().includes(q),
    );
  }, [projects, searchQuery]);

  if (!authorized || loading) {
    return (
      <div className="py-24 text-center text-sm text-zinc-400">
        {lang === "he"
          ? "טוען פאנל ניהול מערכת..."
          : "Loading Admin Console..."}
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-0.5 text-xs font-extrabold text-amber-400">
            <Shield className="h-3.5 w-3.5" />
            <span>TAKEONE ADMIN CONSOLE</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            {lang === "he" ? "פאנל ניהול מערכת ראשי" : "System Administration"}
          </h1>
        </div>

        <Link
          href="/studio"
          className="rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-bold text-zinc-200"
        >
          {lang === "he" ? "מעבר לסטודיו האישי" : "Go to My Studio"}
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-bold">
            <span>{lang === "he" ? "משתמשים רשומים" : "Registered Users"}</span>
            <Users className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-white">
            {users.length}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-bold">
            <span>{lang === "he" ? "סרטים וסדרות" : "Total Releases"}</span>
            <Film className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-white">
            {projects.length}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-bold">
            <span>
              {lang === "he" ? "צפיות מאומתות (45s+)" : "Qualified Views"}
            </span>
            <Eye className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-white">
            {qualifiedViewsCount}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900/80 p-5">
          <div className="flex items-center justify-between text-zinc-400 text-xs font-bold">
            <span>{lang === "he" ? "קרדיטים במערכת" : "Living Credits"}</span>
            <UserCheck className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-black text-white">
            {credits.length}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === "users"
                ? "bg-amber-500 text-zinc-950"
                : "bg-white/5 text-zinc-300 hover:bg-white/10"
            }`}
          >
            {lang === "he"
              ? `משתמשים והרשאות (${users.length})`
              : `Users & Roles (${users.length})`}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("projects")}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === "projects"
                ? "bg-amber-500 text-zinc-950"
                : "bg-white/5 text-zinc-300 hover:bg-white/10"
            }`}
          >
            {lang === "he"
              ? `ניהול קטלוג ותכנים (${projects.length})`
              : `Catalog & Releases (${projects.length})`}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("credits")}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === "credits"
                ? "bg-amber-500 text-zinc-950"
                : "bg-white/5 text-zinc-300 hover:bg-white/10"
            }`}
          >
            {lang === "he"
              ? `פיקוח קרדיטים (${credits.length})`
              : `Credits Audit (${credits.length})`}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ads")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeTab === "ads"
                ? "bg-amber-500 text-zinc-950"
                : "bg-white/5 text-zinc-300 hover:bg-white/10"
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>
              {lang === "he"
                ? `פרסומות וחסויות (${ads.length})`
                : `Ads & Sponsors (${ads.length})`}
            </span>
          </button>
        </div>

        {(activeTab === "users" || activeTab === "projects") && (
          <div className="relative min-w-[240px]">
            <Search className="pointer-events-none absolute inset-y-0 right-3 my-auto h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === "he" ? "חיפוש מהיר..." : "Quick search..."}
              className="w-full rounded-xl border border-white/15 bg-black/50 py-2 pr-9 pl-3 text-xs text-white"
            />
          </div>
        )}
      </div>
      {activeTab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-zinc-900/80">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-white/10 bg-black/40 text-zinc-400">
              <tr>
                <th className="p-3.5">{lang === "he" ? "שם מלא" : "Name"}</th>
                <th className="p-3.5">{lang === "he" ? "אימייל" : "Email"}</th>
                <th className="p-3.5">
                  {lang === "he" ? "סוג חשבון" : "Account Type"}
                </th>
                <th className="p-3.5">
                  {lang === "he" ? "הרשאת צוות" : "Staff Role"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.02]">
                  <td className="p-3.5 font-extrabold text-white">
                    <Link
                      href={`/creator/${u.id}`}
                      className="hover:text-amber-400"
                    >
                      {u.full_name}
                    </Link>
                  </td>
                  <td dir="ltr" className="p-3.5 text-zinc-400 text-left">
                    {u.contact_email || "—"}
                  </td>
                  <td className="p-3.5">
                    <select
                      value={u.account_type}
                      onChange={(e) =>
                        void handleChangeAccountType(
                          u.id,
                          e.target.value as
                            | "viewer"
                            | "creator"
                            | "production_company",
                        )
                      }
                      className="rounded-lg border border-white/15 bg-zinc-950 px-2.5 py-1 text-xs text-white"
                    >
                      <option value="creator">
                        {lang === "he" ? "יוצר / צוות" : "Creator / Crew"}
                      </option>
                      <option value="production_company">
                        {lang === "he" ? "חברת הפקה" : "Production Studio"}
                      </option>
                      <option value="viewer">
                        {lang === "he" ? "צופה" : "Viewer"}
                      </option>
                    </select>
                  </td>
                  <td className="p-3.5">
                    <select
                      value={u.staff_role || (u.is_admin ? "admin" : "none")}
                      onChange={(e) =>
                        void handleChangeStaffRole(
                          u,
                          e.target.value as StaffRole,
                        )
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                        (u.staff_role && u.staff_role !== "none") || u.is_admin
                          ? "border-amber-400/50 bg-amber-500/20 text-amber-300"
                          : "border-white/15 bg-zinc-950 text-zinc-300"
                      }`}
                    >
                      <option value="none">
                        {lang === "he" ? "ללא הרשאת צוות" : "Regular User"}
                      </option>
                      <option value="support">
                        {lang === "he" ? "תומך (Support)" : "Support"}
                      </option>
                      <option value="team_lead">
                        {lang === "he" ? "מנהל צוות (Team Lead)" : "Team Lead"}
                      </option>
                      <option value="supervisor">
                        {lang === "he" ? "מפקח (Supervisor)" : "Supervisor"}
                      </option>
                      <option value="admin">
                        {lang === "he" ? "אדמין ראשי (Admin)" : "Admin"}
                      </option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "projects" && (
        <div className="space-y-3">
          {filteredProjects.map((proj) => (
            <div
              key={proj.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-900/80 p-4"
            >
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={proj.poster_url}
                  alt={proj.title}
                  className="h-14 w-10 rounded object-cover bg-black"
                />
                <div>
                  <Link
                    href={`/watch/${proj.id}`}
                    className="text-sm font-black text-white hover:text-amber-400"
                  >
                    {proj.title}
                  </Link>
                  <div className="text-xs text-zinc-400">
                    {proj.profiles?.full_name || "Creator"} •{" "}
                    {proj.type === "series"
                      ? lang === "he"
                        ? "סדרת רשת"
                        : "Series"
                      : lang === "he"
                        ? "סרט"
                        : "Film"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={proj.status}
                  onChange={(e) =>
                    void handleChangeProjectStatus(
                      proj.id,
                      e.target.value as "published" | "draft" | "scheduled",
                    )
                  }
                  className="rounded-xl border border-white/15 bg-zinc-950 px-3 py-1.5 text-xs font-bold text-white"
                >
                  <option value="published">
                    {lang === "he" ? "מפורסם (Published)" : "Published"}
                  </option>
                  <option value="scheduled">
                    {lang === "he" ? "מתוזמן לבכורה" : "Scheduled"}
                  </option>
                  <option value="draft">
                    {lang === "he" ? "מוסתר / טיוטה" : "Draft / Hidden"}
                  </option>
                </select>

                <button
                  type="button"
                  onClick={() => void handleDeleteProject(proj.id, proj.title)}
                  className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {activeTab === "credits" && (
        <div className="space-y-2.5">
          {credits.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-900/80 p-3.5 text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-300">
                  {c.role}
                </span>
                <span className="font-extrabold text-white">
                  {c.custom_name}
                </span>
                <span className="text-zinc-500">•</span>
                <span className="text-zinc-400">
                  {c.projects?.title || "TakeOne"}
                </span>
              </div>

              {c.status === "approved" ? (
                <span className="rounded bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  ✓ Approved
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleApproveCredit(c.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-black text-zinc-950 hover:bg-emerald-400 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{lang === "he" ? "אשר ידנית" : "Force Approve"}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === "ads" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateAd}
            className="rounded-2xl border border-amber-400/25 bg-zinc-900/80 p-5 space-y-4"
          >
            <h2 className="text-sm font-black text-amber-400">
              {lang === "he"
                ? "הקמת קמפיין פרסומי חדש (AVOD / באנר)"
                : "Create New Ad Campaign"}
            </h2>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                value={sponsorName}
                onChange={(e) => setSponsorName(e.target.value)}
                placeholder={
                  lang === "he" ? "שם המפרסם / נותן החסות *" : "Sponsor Name *"
                }
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              />

              <select
                value={adPlacement}
                onChange={(e) =>
                  setAdPlacement(
                    e.target.value as
                      | "video_preroll"
                      | "video_midroll"
                      | "home_banner",
                  )
                }
                className="rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs font-bold text-white"
              >
                <option value="home_banner">
                  {lang === "he" ? "באנר בעמוד הבית (Banner)" : "Home Banner"}
                </option>
                <option value="video_preroll">
                  {lang === "he"
                    ? "פרסומת לפני סרט (Pre-roll)"
                    : "Video Pre-roll"}
                </option>
                <option value="video_midroll">
                  {lang === "he"
                    ? "פרסומת באמצע סרט (Mid-roll)"
                    : "Video Mid-roll"}
                </option>
              </select>

              <input
                type="url"
                dir="ltr"
                required
                value={adMediaUrl}
                onChange={(e) => setAdMediaUrl(e.target.value)}
                placeholder="Media URL (Image / MP4) *"
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white text-left"
              />

              <input
                type="url"
                dir="ltr"
                required
                value={adTargetUrl}
                onChange={(e) => setAdTargetUrl(e.target.value)}
                placeholder="Target Link (https://...) *"
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white text-left"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={adCtaText}
                onChange={(e) => setAdCtaText(e.target.value)}
                placeholder={
                  lang === "he"
                    ? "טקסט שיווקי / קריאה לפעולה (למשל: 20% הנחה להשכרת ציוד)"
                    : "Call to action headline..."
                }
                className="flex-1 min-w-[240px] rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white"
              />

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 hover:bg-amber-400 px-5 py-2 text-xs font-black text-zinc-950 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{lang === "he" ? "הפעל קמפיין" : "Launch Campaign"}</span>
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {ads.map((ad) => {
              const ctr =
                ad.impressions_count > 0
                  ? ((ad.clicks_count / ad.impressions_count) * 100).toFixed(1)
                  : "0.0";
              return (
                <div
                  key={ad.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-zinc-900/80 p-4 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-white text-sm">
                        {ad.sponsor_name}
                      </span>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        {ad.placement}
                      </span>
                    </div>
                    <div className="mt-1 text-zinc-400">
                      {lang === "he" ? "חשיפות:" : "Impressions:"}{" "}
                      <strong className="text-white">
                        {ad.impressions_count}
                      </strong>{" "}
                      • {lang === "he" ? "קליקים:" : "Clicks:"}{" "}
                      <strong className="text-emerald-400">
                        {ad.clicks_count}
                      </strong>{" "}
                      • CTR: <strong className="text-amber-400">{ctr}%</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleAdActive(ad)}
                      className={`rounded-full px-3 py-1 text-[11px] font-black cursor-pointer ${
                        ad.is_active
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {ad.is_active
                        ? lang === "he"
                          ? "פעיל"
                          : "Active"
                        : lang === "he"
                          ? "מושהה"
                          : "Paused"}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteAd(ad.id)}
                      className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
