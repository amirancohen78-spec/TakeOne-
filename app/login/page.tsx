"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clapperboard, Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/components/LanguageProvider";

export default function LoginPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "reset">(
    "login",
  );
  const [fullName, setFullName] = useState("");
  const [accountType, setAccountType] = useState<
    "viewer" | "creator" | "production_company"
  >("creator");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/login`,
        },
      );
      setLoading(false);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSuccessMsg(
        lang === "he"
          ? "שלחנו אליך קישור לאיפוס סיסמה למייל. בדוק גם בתיקיית הספאם."
          : "Password reset link sent! Please check your email inbox.",
      );
      return;
    }

    if (mode === "reset") {
      const { error } = await supabase.auth.updateUser({ password });
      setLoading(false);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSuccessMsg(
        lang === "he"
          ? "הסיסמה עודכנה בהצלחה! מעביר אותך לאתר..."
          : "Password updated! Redirecting...",
      );
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1500);
      return;
    }

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() || email.split("@")[0] },
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data.user) {
        await supabase
          .from("profiles")
          .update({
            full_name: fullName.trim() || email.split("@")[0],
            account_type: accountType,
            preferred_lang: lang,
          })
          .eq("id", data.user.id);
      }

      setLoading(false);
      router.push("/");
      router.refresh();
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);
    if (error) {
      setErrorMsg(
        lang === "he" ? "אימייל או סיסמה שגויים" : "Invalid email or password",
      );
      return;
    }

    router.push("/");
    router.refresh();
  }
  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-white/10 bg-zinc-900/90 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow-lg">
            <Clapperboard className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-black text-white">
            {mode === "forgot"
              ? lang === "he"
                ? "איפוס סיסמה"
                : "Reset Password"
              : mode === "reset"
                ? lang === "he"
                  ? "בחירת סיסמה חדשה"
                  : "Set New Password"
                : mode === "login"
                  ? lang === "he"
                    ? "כניסה ל-TakeOne"
                    : "Sign in to TakeOne"
                  : lang === "he"
                    ? "הצטרפות לקהילת הקולנוע"
                    : "Join TakeOne Cinema"}
          </h1>
        </div>

        {(mode === "login" || mode === "signup") && (
          <div className="grid grid-cols-2 rounded-xl bg-black/50 p-1 border border-white/10 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`rounded-lg py-2 transition cursor-pointer ${
                mode === "login"
                  ? "bg-amber-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {lang === "he" ? "התחברות" : "Sign In"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`rounded-lg py-2 transition cursor-pointer ${
                mode === "signup"
                  ? "bg-amber-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {lang === "he" ? "הרשמה חדשה" : "Create Account"}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-300">
                  {lang === "he" ? "שם מלא / שם אולפן" : "Full Name / Studio"}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-300">
                  {lang === "he" ? "סוג חשבון" : "Account Type"}
                </label>
                <select
                  value={accountType}
                  onChange={(e) =>
                    setAccountType(
                      e.target.value as
                        | "viewer"
                        | "creator"
                        | "production_company",
                    )
                  }
                  className="w-full rounded-xl border border-white/15 bg-zinc-950 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="creator">
                    {lang === "he"
                      ? "יוצר / במאי / איש צוות / שחקן"
                      : "Filmmaker / Crew / Actor"}
                  </option>
                  <option value="production_company">
                    {lang === "he"
                      ? "חברת הפקה / בית ספר לקולנוע"
                      : "Production Company / Film School"}
                  </option>
                  <option value="viewer">
                    {lang === "he" ? "צופה / חובב קולנוע" : "Viewer / Film Fan"}
                  </option>
                </select>
              </div>
            </>
          )}

          {mode !== "reset" && (
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-300">
                {lang === "he" ? "אימייל" : "Email"}
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white text-left"
              />
            </div>
          )}

          {mode !== "forgot" && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold text-zinc-300">
                  {mode === "reset"
                    ? lang === "he"
                      ? "סיסמה חדשה"
                      : "New Password"
                    : lang === "he"
                      ? "סיסמה"
                      : "Password"}
                </label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setErrorMsg(null);
                      setSuccessMsg(null);
                    }}
                    className="text-xs font-semibold text-amber-400 hover:text-amber-300 underline cursor-pointer"
                  >
                    {lang === "he" ? "שכחתי סיסמה?" : "Forgot password?"}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  dir="ltr"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute inset-y-0 right-3 flex items-center text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showPass ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
              {errorMsg}
            </p>
          )}

          {successMsg && (
            <p className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 text-xs text-emerald-300">
              {successMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 py-3 text-sm font-black text-zinc-950 transition cursor-pointer disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {mode === "forgot"
                ? lang === "he"
                  ? "שלח קישור לאיפוס סיסמה"
                  : "Send Reset Link"
                : mode === "reset"
                  ? lang === "he"
                    ? "שמור סיסמה חדשה"
                    : "Save New Password"
                  : mode === "login"
                    ? lang === "he"
                      ? "התחבר"
                      : "Sign In"
                    : lang === "he"
                      ? "צור חשבון"
                      : "Create Account"}
            </span>
          </button>

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="w-full text-center text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              {lang === "he" ? "חזרה להתחברות" : "Back to Sign In"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
