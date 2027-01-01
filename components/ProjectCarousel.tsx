"use client";

import { CinemaProject } from "@/lib/types";
import { ProjectCard } from "@/components/ProjectCard";

interface ProjectCarouselProps {
  title: string;
  projects: CinemaProject[];
  emptyText: string;
}

export function ProjectCarousel({
  title,
  projects,
  emptyText,
}: ProjectCarouselProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-4 sm:px-6 max-w-7xl mx-auto">
        <h2 className="text-lg sm:text-xl font-black tracking-tight text-white">
          {title}
        </h2>
        <span className="text-xs font-bold text-zinc-500">
          {projects.length}
        </span>
      </div>

      {projects.length === 0 ? (
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 text-center text-xs text-zinc-400">
            {emptyText}
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-white/15">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
