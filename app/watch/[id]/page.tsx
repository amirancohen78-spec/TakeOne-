import { createClient } from "@supabase/supabase-js";
import { CinemaProject } from "@/lib/types";
import {
  CreditItem,
  EpisodeItem,
  WatchPlayerClient,
} from "@/components/WatchPlayerClient";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export default async function WatchProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const { data: proj, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!proj) {
    return (
      <div className="py-24 text-center text-sm text-rose-400 space-y-2">
        <div>הפרויקט לא נמצא / Project not found</div>
        <div dir="ltr" className="text-xs text-zinc-500">
          ID: {id} {error ? `| Error: ${error.message}` : ""}
        </div>
      </div>
    );
  }

  const [
    { data: creatorProf },
    { data: credList },
    { data: epList },
    { count },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", proj.creator_id)
      .maybeSingle(),
    supabase
      .from("credits")
      .select("id, role, custom_name, status, user_id")
      .eq("project_id", id),
    supabase
      .from("episodes")
      .select("*")
      .eq("project_id", id)
      .eq("status", "published")
      .order("season_number", { ascending: true })
      .order("episode_number", { ascending: true }),
    supabase
      .from("likes")
      .select("id", { count: "exact", head: true })
      .eq("project_id", id),
  ]);

  const enrichedProject: CinemaProject = {
    ...(proj as CinemaProject),
    profiles: creatorProf ? { full_name: creatorProf.full_name } : null,
  };

  return (
    <WatchPlayerClient
      project={enrichedProject}
      credits={(credList as CreditItem[]) || []}
      episodes={(epList as EpisodeItem[]) || []}
      initialLikesCount={count || 0}
    />
  );
}
