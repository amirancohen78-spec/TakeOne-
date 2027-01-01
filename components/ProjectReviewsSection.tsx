"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Star } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

interface ReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  profiles?: {
    full_name: string;
  } | null;
}

interface ProjectReviewsSectionProps {
  projectId: string;
  creatorId: string;
  projectTitle: string;
  userId: string | null;
}

export function ProjectReviewsSection({
  projectId,
  creatorId,
  projectTitle,
  userId,
}: ProjectReviewsSectionProps) {
  const { lang } = useLanguage();
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    let active = true;

    async function fetchReviews() {
      const { data } = await supabase
        .from("reviews")
        .select("id, rating, comment, created_at, profiles(full_name)")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false });

      if (active) {
        setReviews((data as unknown as ReviewItem[]) || []);
      }
    }

    void fetchReviews();
    return () => {
      active = false;
    };
  }, [projectId]);

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) {
      alert(lang === "he" ? "יש להתחבר כדי לדרג" : "Please sign in to rate");
      return;
    }
    if (rating < 1) return;

    setSubmitting(true);
    const { error } = await supabase.from("reviews").upsert({
      user_id: userId,
      project_id: projectId,
      rating,
      comment: comment.trim() || null,
    });

    if (!error) {
      if (creatorId !== userId) {
        await supabase.from("notifications").insert({
          user_id: creatorId,
          title:
            lang === "he"
              ? `ביקורת חדשה (${rating}★) על "${projectTitle}"`
              : `New ${rating}★ Review on "${projectTitle}"`,
          message:
            comment.trim() ||
            (lang === "he"
              ? "צופה דירג את היצירה שלך ב-TakeOne."
              : "A viewer rated your release on TakeOne."),
          type: "review_received",
          reference_id: projectId,
        });
      }

      const { data: refreshed } = await supabase
        .from("reviews")
        .select("id, rating, comment, created_at, profiles(full_name)")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false });

      setReviews((refreshed as unknown as ReviewItem[]) || []);
      setComment("");
    }
    setSubmitting(false);
  }

  return (
    <div className="space-y-5">
      {/* טופס דירוג */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-white/10 bg-zinc-900/70 p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">
            {lang === "he" ? "דרגו וכתבו ביקורת" : "Rate & Review"}
          </h3>
          {reviews.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-400">
              <Star className="h-3.5 w-3.5 fill-current" />
              <span>
                {avgRating.toFixed(1)} ({reviews.length})
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setRating(num)}
              className="cursor-pointer p-1"
            >
              <Star
                className={`h-5 w-5 ${
                  rating >= num
                    ? "text-amber-400 fill-current"
                    : "text-zinc-600"
                }`}
              />
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              lang === "he"
                ? "שתפו מחשבה קצרה על הסרט..."
                : "Share a quick thought on the film..."
            }
            className="flex-1 rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={submitting || rating < 1}
            className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-zinc-950 hover:bg-amber-400 cursor-pointer disabled:opacity-40"
          >
            {lang === "he" ? "פרסם" : "Post"}
          </button>
        </div>
      </form>

      {/* רשימת ביקורות הצופים */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-zinc-300">
          <MessageSquare className="h-4 w-4 text-amber-400" />
          <span>
            {lang === "he"
              ? `ביקורות צופים (${reviews.length})`
              : `Audience Reviews (${reviews.length})`}
          </span>
        </div>

        {reviews.length === 0 ? (
          <p className="text-xs text-zinc-500">
            {lang === "he"
              ? "היו הראשונים לדרג ולכתוב ביקורת!"
              : "Be the first to rate and review!"}
          </p>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-white/10 bg-black/40 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">
                    {rev.profiles?.full_name ||
                      (lang === "he" ? "צופה ב-TakeOne" : "TakeOne Viewer")}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-extrabold text-amber-400">
                    {rev.rating} <Star className="h-3 w-3 fill-current" />
                  </span>
                </div>
                {rev.comment && (
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    {rev.comment}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
