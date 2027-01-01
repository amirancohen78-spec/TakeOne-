export type Lang = "he" | "en";

export const dictionary = {
  he: {
    brand: "TakeOne",
    tagline: "קולנוע עצמאי. קרדיטים חיים. במה ליוצרים.",
    nav: {
      explore: "גלה תוכן",
      creators: "יוצרים ותעשייה",
      upload: "העלאת פרויקט",
      login: "התחברות / הרשמה",
      dashboard: "סטודיו אישי",
    },
    hero: {
      badge: "בכורה עצמאית",
      watchNow: "צפה עכשיו",
      trailer: "טריילר",
      details: "פרטים וקרדיטים",
    },
    filters: {
      all: "הכל",
      movie: "סרטים קצרים",
      series: "סדרות רשת",
      duration: "אורך זמן",
      durAll: "כל אורך",
      dur5: "עד 5 דקות",
      dur15: "5–15 דקות",
      dur30: "15–30 דקות",
      durPlus: "30+ דקות",
      genre: "ז'אנר",
      age: "סיווג גיל",
    },
    carousels: {
      continueWatching: "המשך צפייה והסדרות שלי",
      newest: "חדש באתר",
      trending: "המובילים בצפיות",
      mostLoved: "הכי אהובים",
      topRated: "הביקורות הכי טובות",
      empty: "עדיין לא עלו פרויקטים בקטגוריה זו — היו הראשונים להעלות!",
    },
    badges: {
      movie: "סרט",
      series: "סדרה",
      premiere: "בכורה בקרוב",
    },
  },
  en: {
    brand: "TakeOne",
    tagline: "Independent Cinema. Living Credits. A Stage for Creators.",
    nav: {
      explore: "Explore",
      creators: "Creators & Crew",
      upload: "Upload Project",
      login: "Sign In / Join",
      dashboard: "Creator Studio",
    },
    hero: {
      badge: "INDIE PREMIERE",
      watchNow: "Watch Now",
      trailer: "Trailer",
      details: "Credits & Info",
    },
    filters: {
      all: "All",
      movie: "Short Films",
      series: "Web Series",
      duration: "Duration",
      durAll: "Any length",
      dur5: "Up to 5 min",
      dur15: "5–15 min",
      dur30: "15–30 min",
      durPlus: "30+ min",
      genre: "Genre",
      age: "Age Rating",
    },
    carousels: {
      continueWatching: "Continue Watching & My Series",
      newest: "New on TakeOne",
      trending: "Trending Now",
      mostLoved: "Most Loved",
      topRated: "Top Rated",
      empty: "No projects in this category yet — be the first to publish!",
    },
    badges: {
      movie: "Film",
      series: "Series",
      premiere: "Premiere",
    },
  },
} as const;

export const GENRES = [
  { key: "drama", he: "דרמה", en: "Drama" },
  { key: "comedy", he: "קומדיה", en: "Comedy" },
  { key: "thriller", he: "מתח / אימה", en: "Thriller / Horror" },
  { key: "docu", he: "דוקו", en: "Documentary" },
  { key: "scifi", he: "מדע בדיוני", en: "Sci-Fi" },
  { key: "animation", he: "אנימציה", en: "Animation" },
] as const;

export const AGE_RATINGS = [
  { key: "all", he: "לכל המשפחה", en: "All Ages" },
  { key: "13+", he: "13+", en: "13+" },
  { key: "16+", he: "16+", en: "16+" },
  { key: "18+", he: "18+", en: "18+" },
] as const;
