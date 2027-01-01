"use client";

import { useEffect, useState } from "react";
import { BarChart3, Eye, Heart, Share2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

interface CreatorAnalyticsCardProps {
  projectIds: string[];
}

export function CreatorAnalyticsCard({
  projectIds,
}: CreatorAnalyticsCardProps) {
  const { lang } = useLanguage();
  const [qualifiedViews, setQualifiedViews] = useState(0);
  const [totalLikes, setTotalLikes] = useState(0);
  const [viralRefs, setViralRefs] = useState(0);

  useEffect(() => {
    if (projectIds.length === 0) return;
    let active = true;

    async function loadStats() {
      const [{ count: vCount }, { count: lCount }, { count: refCount }] =
        await Promise.all([
          supabase
            .from("views_leads")
            .select("id", { count: "exact", head: true })
            .in("project_id", projectIds)
            .eq("is_qualified_view", true),
          supabase
            .from("likes")
            .select("id", { count: "exact", head: true })
            .in("project_id", projectIds),
          supabase
            .from("views_leads")
            .select("id", { count: "exact", head: true })
            .in("project_id", projectIds)
            .neq("referral_source", "direct"),
        ]);

      if (active) {
        setQualifiedViews(vCount || 0);
        setTotalLikes(lCount || 0);
        setViralRefs(refCount || 0);
      }
    }

    void loadStats();
    return () => {
      active = false;
    };
  }, [projectIds]);

  return (
    <section className="rounded-2xl border border-white/10 bg-zinc-900/80 p-6 space-y-4">
      <div className="flex items-center gap-2 text-amber-400">
        <BarChart3 className="h-5 w-5" />
        <h2 className="text-lg font-black text-white">
          {lang === "he"
            ? "ביצועים וצפיות מאומתות (Creator Analytics)"
            : "Creator Performance & Qualified Views"}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-bold">
            <span>
              {lang === "he"
                ? "צפיות מאומתות (45+ שניות)"
                : "Qualified Views (45s+)"}
            </span>
            <Eye className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-white">
            {qualifiedViews}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-bold">
            <span>{lang === "he" ? "סך לייקים ליצירות" : "Total Likes"}</span>
            <Heart className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-white">
            {totalLikes}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/40 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-bold">
            <span>
              {lang === "he"
                ? "הפניות מקישורים וסטורי"
                : "Referral & Story Traffic"}
            </span>
            <Share2 className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-white">{viralRefs}</div>
        </div>
      </div>
    </section>
  );
}
