"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, Megaphone } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

export interface AdCampaign {
  id: string;
  sponsor_name: string;
  placement: "video_preroll" | "video_midroll" | "home_banner";
  media_url: string;
  target_url: string;
  cta_text: string;
}

interface AdBannerSlotProps {
  placement?: "home_banner";
}

export function AdBannerSlot({ placement = "home_banner" }: AdBannerSlotProps) {
  const { lang } = useLanguage();
  const [ad, setAd] = useState<AdCampaign | null>(null);
  const [loaded, setLoaded] = useState(false);
  const impressionLoggedRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function fetchBannerAd() {
      const { data } = await supabase
        .from("ad_campaigns")
        .select("*")
        .eq("placement", placement)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (active) {
        const found = (data as AdCampaign) || null;
        setAd(found);
        setLoaded(true);

        if (found && !impressionLoggedRef.current) {
          impressionLoggedRef.current = true;
          void supabase.rpc("increment_ad_impression", { ad_id: found.id });
        }
      }
    }

    void fetchBannerAd();
    return () => {
      active = false;
    };
  }, [placement]);

  if (!loaded) return null;

  // אם קיים קמפיין פעיל ב-Supabase — הצג אותו וספור קליקים
  if (ad) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-zinc-900/90 shadow-xl">
        <a
          href={ad.target_url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            void supabase.rpc("increment_ad_click", { ad_id: ad.id });
          }}
          className="group block relative"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ad.media_url}
            alt={ad.sponsor_name}
            className="h-28 sm:h-36 w-full object-cover opacity-85 group-hover:opacity-100 transition"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex items-end justify-between p-4 sm:p-5">
            <div>
              <span className="inline-block rounded bg-amber-500/90 px-2 py-0.5 text-[10px] font-black text-zinc-950 mb-1">
                {lang === "he"
                  ? `בחסות ${ad.sponsor_name}`
                  : `SPONSORED • ${ad.sponsor_name}`}
              </span>
              <div className="text-sm sm:text-base font-black text-white">
                {ad.cta_text}
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md px-3.5 py-1.5 text-xs font-extrabold text-white group-hover:bg-amber-500 group-hover:text-zinc-950 transition">
              <span>{lang === "he" ? "למעבר" : "Visit"}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </div>
        </a>
      </div>
    );
  }

  // מקום שמור (Fallback Slot) להזמנת מפרסמים / נותני חסות או הטמעת AdSense
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-white/15 bg-zinc-900/50 px-5 py-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
          <Megaphone className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[11px] font-extrabold text-amber-400">
            {lang === "he"
              ? "שטח פרסום וחסויות • TAKEONE ADS"
              : "ADVERTISING & SPONSORSHIP SLOT"}
          </div>
          <div className="text-xs sm:text-sm font-bold text-zinc-200">
            {lang === "he"
              ? "רוצים לפרסם ליוצרי קולנוע, סטודנטים וחובבי תרבות בישראל?"
              : "Promote your brand, film school, or gear to filmmakers and cinema lovers."}
          </div>
        </div>
      </div>

      <Link
        href="/for-creators"
        className="rounded-full border border-amber-400/40 bg-amber-500/10 hover:bg-amber-500 hover:text-zinc-950 px-4 py-1.5 text-xs font-black text-amber-300 transition"
      >
        {lang === "he" ? "פרסמו אצלנו" : "Advertise With Us"}
      </Link>
    </div>
  );
}
