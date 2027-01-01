"use client";

import Link from "next/link";
import {
  Award,
  Clapperboard,
  Film,
  GraduationCap,
  Rocket,
  Share2,
  Users,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function ForCreatorsPage() {
  const { lang } = useLanguage();

  const pillars = [
    {
      icon: Film,
      title: lang === "he" ? "הפצה חינמית ואיכותית" : "Free Cinema Streaming",
      desc:
        lang === "he"
          ? "העלו סרטים קצרים, סרטי גמר וסדרות רשת לנגן קולנועי נקי ללא רעשי רקע."
          : "Publish short films, student projects, and web series in a distraction-free player.",
    },
    {
      icon: Award,
      title:
        lang === "he"
          ? "קרדיטים חיים (Living Credits)"
          : "Living Verified Credits",
      desc:
        lang === "he"
          ? "תייגו את כל אנשי הצוות והשחקנים — כל קרדיט מאושר נכנס אוטומטית לפורטפוליו האישי שלהם."
          : "Tag your entire cast and crew — every verified credit builds their public industry resume.",
    },
    {
      icon: Share2,
      title: lang === "he" ? "ערכת הפצה ויראלית" : "Viral Promo Kit",
      desc:
        lang === "he"
          ? "הפיקו בלחיצת כפתור כרטיסי סטורי 9:16 ומדבקות וואטסאפ מעוצבות להזמנת קהל לבכורה."
          : "Generate 9:16 story cards and WhatsApp stickers to promote your premiere instantly.",
    },
    {
      icon: GraduationCap,
      title: lang === "he" ? "במה לבתי ספר לקולנוע" : "Film Schools & Studios",
      desc:
        lang === "he"
          ? "פרופיל רשמי למגמות קולנוע, פסטיבלים וחברות הפקה המרכז את כל היצירות במקום אחד."
          : "Dedicated studio profiles for film schools, festivals, and production houses.",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-16">
      <section className="rounded-3xl border border-amber-400/25 bg-gradient-to-b from-zinc-900 to-[#0B0F17] p-8 sm:p-14 text-center space-y-6 shadow-2xl">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-1.5 text-xs font-extrabold text-amber-400">
          <Clapperboard className="h-4 w-4" />
          <span>
            {lang === "he"
              ? "הבית של הקולנוע העצמאי בישראל"
              : "The Home of Independent Cinema"}
          </span>
        </div>

        <h1 className="mx-auto max-w-3xl text-3xl sm:text-5xl font-black text-white leading-tight">
          {lang === "he"
            ? "הסרט שלכם לא צריך לשכב במגירה. תנו לו במה קולנועית."
            : "Your film deserves a real stage, not a forgotten folder."}
        </h1>

        <p className="mx-auto max-w-2xl text-sm sm:text-base text-zinc-300 leading-relaxed">
          {lang === "he"
            ? "TakeOne מחברת בין במאים, צלמים, שחקנים, עורכים ומפיקים — עם עמוד יוצר מקצועי, קרדיטים מאומתים והקרנות בכורה לקהל אמיתי."
            : "TakeOne connects directors, cinematographers, actors, and producers with verified credits and live audience premieres."}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 px-8 py-3.5 text-sm font-black text-zinc-950 shadow-xl transition"
          >
            <Rocket className="h-4 w-4" />
            <span>
              {lang === "he" ? "פתח חשבון יוצר בחינם" : "Join as Creator Free"}
            </span>
          </Link>

          <Link
            href="/creators"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-7 py-3.5 text-sm font-bold text-white transition"
          >
            <Users className="h-4 w-4 text-amber-400" />
            <span>
              {lang === "he"
                ? "גלה יוצרים שכבר בפנים"
                : "Explore Industry Members"}
            </span>
          </Link>
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        {pillars.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-zinc-900/70 p-6 space-y-3"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 border border-amber-400/30">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-black text-white">{item.title}</h2>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
