export interface CinemaProject {
  id: string;
  creator_id: string;
  title: string;
  synopsis: string;
  type: "movie" | "series";
  poster_url: string;
  banner_url?: string | null;
  trailer_url?: string | null;
  genre: string[];
  age_rating: "all" | "13+" | "16+" | "18+";
  duration_seconds: number;
  ad_break_seconds?: number | null;
  video_url?: string | null;

  status: "draft" | "scheduled" | "published";
  premiere_at?: string | null;
  created_at: string;
  profiles?: {
    full_name: string;
  } | null;
  likes_count?: number;
  views_count?: number;
  avg_rating?: number;
  reviews_count?: number;
}
