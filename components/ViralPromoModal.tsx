"use client";

import { useState } from "react";
import { Download, Link2, Sparkles, Sticker, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface ViralPromoModalProps {
  projectId: string;
  title: string;
  creatorName: string;
  posterUrl: string;
}

export function ViralPromoModal({
  projectId,
  title,
  creatorName,
  posterUrl,
}: ViralPromoModalProps) {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [quoteText, setQuoteText] = useState("");
  const [generating, setGenerating] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/watch/${projectId}?ref=viral_kit`
      : `/watch/${projectId}?ref=viral_kit`;

  async function downloadStoryCard() {
    setGenerating(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // רקע קולנועי כהה
      ctx.fillStyle = "#0B0F17";
      ctx.fillRect(0, 0, 1080, 1920);

      // מסגרת מוזהבת
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 10;
      ctx.strokeRect(48, 48, 984, 1824);

      // לוגו TakeOne למעלה
      ctx.fillStyle = "#F59E0B";
      ctx.font = "900 44px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TAKEONE • INDIE CINEMA PREMIERE", 540, 150);

      // טעינת פוסטר אם זמין (עם תמיכה ב-CORS)
      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject();
          img.src = posterUrl;
        });
        ctx.drawImage(img, 190, 230, 700, 1050);
      } catch {
        ctx.fillStyle = "#18181B";
        ctx.fillRect(190, 230, 700, 1050);
      }

      // שם היצירה והיוצר
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 64px sans-serif";
      ctx.fillText(title.slice(0, 28), 540, 1390);

      ctx.fillStyle = "#FBBF24";
      ctx.font = "700 38px sans-serif";
      ctx.fillText(`By ${creatorName}`, 540, 1465);

      // קריאה לפעולה בתחתית
      ctx.fillStyle = "#F59E0B";
      ctx.fillRect(220, 1560, 640, 110);
      ctx.fillStyle = "#09090B";
      ctx.font = "900 40px sans-serif";
      ctx.fillText(
        lang === "he" ? "צפו עכשיו בחינם ב-TakeOne" : "WATCH FREE ON TAKEONE",
        540,
        1630,
      );

      const link = document.createElement("a");
      link.download = `TakeOne_Story_${title.replace(/\s+/g, "_")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setGenerating(false);
    }
  }

  function downloadWhatsAppSticker() {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // בועת מדבקה מעוגלת
    ctx.fillStyle = "#111827";
    ctx.beginPath();
    ctx.roundRect(24, 24, 464, 464, 72);
    ctx.fill();

    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.fillStyle = "#F59E0B";
    ctx.font = "900 26px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TAKEONE STICKER", 256, 95);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 34px sans-serif";
    const textToDraw = quoteText.trim() || title;
    ctx.fillText(`"${textToDraw.slice(0, 26)}"`, 256, 250);

    ctx.fillStyle = "#A1A1AA";
    ctx.font = "700 22px sans-serif";
    ctx.fillText(title.slice(0, 30), 256, 370);

    ctx.fillStyle = "#34D399";
    ctx.font = "800 20px sans-serif";
    ctx.fillText("takeone.tv", 256, 435);

    const link = document.createElement("a");
    link.download = `TakeOne_Sticker_${title.replace(/\s+/g, "_")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 hover:bg-amber-500/25 px-4 py-2 text-xs font-black text-amber-300 transition cursor-pointer"
      >
        <Sparkles className="h-4 w-4" />
        <span>{lang === "he" ? "ערכת הפצה וסטורי" : "Viral Promo Kit"}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-zinc-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-amber-400">
                <Sparkles className="h-5 w-5" />
                <h3 className="text-base font-black text-white">
                  {lang === "he"
                    ? "ערכת הפצה ויראלית (Story & WhatsApp)"
                    : "Post-Publish Viral Promo Kit"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 1. כרטיס סטורי / רילס אנכי 9:16 */}
            <div className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-amber-400">
                {lang === "he"
                  ? "1. כרטיס טיזר אנכי לסטורי / רילס (9:16)"
                  : "1. Vertical Story / Reels Teaser Card (9:16)"}
              </div>
              <p className="text-[11px] text-zinc-400">
                {lang === "he"
                  ? "הורידו כרטיס מעוצב עם פוסטר הסרט ומיתוג TakeOne מוכן להעלאה לאינסטגרם, טיקטוק וסטטוס."
                  : "Download a ready-to-post vertical card with your poster and TakeOne branding."}
              </p>
              <button
                type="button"
                disabled={generating}
                onClick={() => void downloadStoryCard()}
                className="inline-flex items-center gap-2 rounded-full bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-black text-zinc-950 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {generating
                    ? lang === "he"
                      ? "מייצר כרטיס..."
                      : "Generating..."
                    : lang === "he"
                      ? "הורד תמונת סטורי (PNG)"
                      : "Download Story Card (PNG)"}
                </span>
              </button>
            </div>

            {/* 2. מחולל מדבקת וואטסאפ */}
            <div className="rounded-xl border border-white/10 bg-black/40 p-4 space-y-2.5">
              <div className="text-xs font-extrabold text-emerald-400">
                {lang === "he"
                  ? "2. מדבקת WhatsApp עם ציטוט מהסרט"
                  : "2. WhatsApp Quote Sticker"}
              </div>
              <input
                type="text"
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder={
                  lang === "he"
                    ? "הקלד ציטוט קצר ובלתי נשכח מהסרט..."
                    : "Enter a short memorable quote..."
                }
                className="w-full rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={downloadWhatsAppSticker}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-black text-zinc-950 cursor-pointer"
              >
                <Sticker className="h-3.5 w-3.5" />
                <span>
                  {lang === "he"
                    ? "הורד מדבקה לוואטסאפ (512x512)"
                    : "Download WhatsApp Sticker"}
                </span>
              </button>
            </div>

            {/* 3. קישור הפצה חכם */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5">
              <span dir="ltr" className="truncate text-[11px] text-zinc-400">
                {shareUrl}
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(shareUrl);
                  alert(
                    lang === "he" ? "קישור ההפצה הועתק!" : "Promo link copied!",
                  );
                }}
                className="inline-flex flex-shrink-0 items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <Link2 className="h-3.5 w-3.5 text-amber-400" />
                <span>{lang === "he" ? "העתק" : "Copy"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
