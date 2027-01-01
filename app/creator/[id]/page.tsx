"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Check,
  Film,
  Globe,
  Mail,
  UserPlus,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CinemaProject } from "@/lib/types";
import { ProjectCard } from "@/components/ProjectCard";
import { useLanguage } from "@/components/LanguageProvider";

interface CreatorProfile {
  id: string;
  full_name: string;
  account_type: string;
  avatar_url?: string | null;
  banner_url?: string | null;
  bio: string | null;
  primary_role: string | null;
  contact_email: string | null;
  website_url: string | null;
}

interface ApprovedCredit {
  id: string;
  role: string;
  project_id: string;
  projects?: {
    title: string;
    type: string;
  } | null;
}

export default function CreatorPortfolioPage() {
  const params = useParams();
  const creatorId = params?.id as string;
  const { lang } = useLanguage();

  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [projects, setProjects] = useState<CinemaProject[]>([]);
  const [credits, setCredits] = useState<ApprovedCredit[]>([]);
  const [activeTab, setActiveTab] = useState<"movies" | "series" | "credits">(
    "movies",
  );
  const [userId, setUserId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!creatorId) return;
    let active = true;

    async function loadPortfolio() {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData.user?.id ?? null;
      if (active) setUserId(uid);

      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", creatorId)
        .single();

      const { data: projs } = await supabase
        .from("projects")
        .select("*, profiles(full_name)")
        .eq("creator_id", creatorId)
        .in("status", ["published", "scheduled"])
        .order("created_at", { ascending: false });

      const { data: creds } = await supabase
        .from("credits")
        .select("id, role, project_id, projects(title, type)")
        .eq("user_id", creatorId)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (uid && uid !== creatorId) {
        const { data: sub } = await supabase
          .from("subscriptions")
          .select("id")
          .eq("subscriber_id", uid)
          .eq("target_type", "creator")
          .eq("target_id", creatorId)
          .maybeSingle();
        if (active) setFollowing(!!sub);
      }

      if (active) {
        setCreator((prof as CreatorProfile) || null);
        setProjects((projs as CinemaProject[]) || []);
        setCredits((creds as unknown as ApprovedCredit[]) || []);
        setLoading(false);
      }
    }

    void loadPortfolio();
    return () => {
      active = false;
    };
  }, [creatorId]);
  async function handleToggleFollow() {
    if (!userId || !creator) {
      alert(
        lang === "he" ? "התחברו כדי לעקוב אחר יוצרים" : "Sign in to follow",
      );
      return;
    }
    if (following) {
      await supabase
        .from("subscriptions")
        .delete()
        .eq("subscriber_id", userId)
        .eq("target_type", "creator")
        .eq("target_id", creator.id);
      setFollowing(false);
    } else {
      await supabase.from("subscriptions").insert({
        subscriber_id: userId,
        target_type: "creator",
        target_id: creator.id,
      });
      setFollowing(true);
    }
  }

  if (loading) {
    return (
      <div className="py-24 text-center text-sm text-zinc-400">
        {lang === "he" ? "טוען עמוד יוצר..." : "Loading creator portfolio..."}
      </div>
    );
  }

  if (!creator) {
    return (
      <div className="py-24 text-center text-sm text-rose-400">
        {lang === "he" ? "היוצר לא נמצא" : "Creator not found"}
      </div>
    );
  }

  const movies = projects.filter((p) => p.type === "movie");
  const seriesList = projects.filter((p) => p.type === "series");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      {/* כרטיס זהות היוצר / חברת ההפקה */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-zinc-900 to-[#0B0F17] p-6 sm:p-8 shadow-2xl space-y-5">
        {creator.banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={creator.banner_url}
            alt={creator.full_name}
            className="absolute inset-0 h-full w-full object-cover opacity-20 pointer-events-none"
          />
        )}

        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            {creator.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={creator.avatar_url}
                alt={creator.full_name}
                className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover border-2 border-amber-400 shadow-lg"
              />
            ) : (
              <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-amber-500/20 border-2 border-amber-400/50 text-2xl font-black text-amber-400">
                {creator.full_name.charAt(0)}
              </div>
            )}

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-0.5 text-[11px] font-extrabold text-amber-400 border border-amber-400/30">
                <Briefcase className="h-3 w-3" />
                <span>
                  {creator.primary_role ||
                    (lang === "he"
                      ? "יוצר קולנוע עצמאי"
                      : "Independent Filmmaker")}
                </span>
              </span>
              <h1 className="text-2xl sm:text-4xl font-black text-white">
                {creator.full_name}
              </h1>
            </div>
          </div>

          {userId !== creator.id && (
            <button
              type="button"
              onClick={() => void handleToggleFollow()}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-black transition cursor-pointer ${
                following
                  ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-lg"
              }`}
            >
              <Link
                href={`/messages?to=${creator.id}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition"
              >
                <Mail className="h-4 w-4 text-amber-400" />
                <span>{lang === "he" ? "שלח הודעה" : "Message"}</span>
              </Link>

              {following ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>{lang === "he" ? "עוקב" : "Following"}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  <span>{lang === "he" ? "עקוב אחר היוצר" : "Follow"}</span>
                </>
              )}
            </button>
          )}
        </div>

        {creator.bio && (
          <p className="max-w-2xl text-sm text-zinc-300 leading-relaxed">
            {creator.bio}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
          {creator.contact_email && (
            <a
              href={`mailto:${creator.contact_email}`}
              className="inline-flex items-center gap-1.5 hover:text-amber-400 transition"
            >
              <Mail className="h-3.5 w-3.5 text-amber-400" />
              <span>{creator.contact_email}</span>
            </a>
          )}
          {creator.website_url && (
            <a
              href={creator.website_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-amber-400 transition"
            >
              <Globe className="h-3.5 w-3.5 text-amber-400" />
              <span>{lang === "he" ? "אתר / Showreel" : "Website / Reel"}</span>
            </a>
          )}
        </div>
      </div>
      {/* לשוניות תוכן: סרטים, סדרות, קרדיטים */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("movies")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
            activeTab === "movies"
              ? "bg-amber-500 text-zinc-950"
              : "bg-white/5 text-zinc-300 hover:bg-white/10"
          }`}
        >
          <Film className="h-3.5 w-3.5" />
          <span>
            {lang === "he"
              ? `סרטים (${movies.length})`
              : `Films (${movies.length})`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("series")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
            activeTab === "series"
              ? "bg-amber-500 text-zinc-950"
              : "bg-white/5 text-zinc-300 hover:bg-white/10"
          }`}
        >
          <span>
            {lang === "he"
              ? `סדרות רשת (${seriesList.length})`
              : `Series (${seriesList.length})`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("credits")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
            activeTab === "credits"
              ? "bg-amber-500 text-zinc-950"
              : "bg-white/5 text-zinc-300 hover:bg-white/10"
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          <span>
            {lang === "he"
              ? `קרדיטים מקצועיים (${credits.length})`
              : `Verified Credits (${credits.length})`}
          </span>
        </button>
      </div>

      {activeTab === "movies" && (
        <div className="flex flex-wrap gap-5">
          {movies.length === 0 ? (
            <p className="text-xs text-zinc-400">
              {lang === "he"
                ? "אין סרטים להצגה כרגע."
                : "No films published yet."}
            </p>
          ) : (
            movies.map((m) => <ProjectCard key={m.id} project={m} />)
          )}
        </div>
      )}

      {activeTab === "series" && (
        <div className="flex flex-wrap gap-5">
          {seriesList.length === 0 ? (
            <p className="text-xs text-zinc-400">
              {lang === "he"
                ? "אין סדרות להצגה כרגע."
                : "No series published yet."}
            </p>
          ) : (
            seriesList.map((s) => <ProjectCard key={s.id} project={s} />)
          )}
        </div>
      )}

      {activeTab === "credits" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {credits.length === 0 ? (
            <p className="text-xs text-zinc-400">
              {lang === "he"
                ? "טרם אושרו קרדיטים חיצוניים."
                : "No verified credits yet."}
            </p>
          ) : (
            credits.map((c) => (
              <Link
                key={c.id}
                href={`/watch/${c.project_id}`}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-900/70 hover:border-amber-400/40 p-4 transition"
              >
                <div>
                  <div className="text-xs font-extrabold text-amber-400">
                    {c.role}
                  </div>
                  <div className="mt-0.5 text-sm font-black text-white">
                    {c.projects?.title || "TakeOne Release"}
                  </div>
                </div>
                <span className="rounded bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  ✓ Verified
                </span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
