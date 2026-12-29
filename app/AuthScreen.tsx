"use client";
import { useState } from "react";
import { Zap, Mail, Lock, User, Eye, EyeOff } from "lucide-react";

const fontStyle = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Helvetica Neue", sans-serif',
  WebkitFontSmoothing: "antialiased" as const,
  letterSpacing: "-0.02em",
};

const glass =
  "bg-white/60 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]";

type AuthMode = "login" | "register";

interface AuthScreenProps {
  onLogin: (email: string, password: string) => Promise<{ error: any }>;
  onRegister: (
    email: string,
    password: string,
    username: string
  ) => Promise<{ error: any }>;
  onGoogleLogin: () => Promise<{ error: any }>;
  onGuestMultiplayer?: () => void;
}

export default function AuthScreen({
  onLogin,
  onRegister,
  onGoogleLogin,
  onGuestMultiplayer,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Always extract a clean string from whatever error shape Supabase returns
  const extractErrorMessage = (err: any): string => {
    if (!err) return "Something went wrong. Please try again.";
    if (typeof err === "string") return err;
    if (typeof err.message === "string" && err.message.trim()) return err.message;
    if (typeof err.error_description === "string") return err.error_description;
    if (typeof err.msg === "string") return err.msg;
    
    const stringified = JSON.stringify(err);
    return stringified === "{}" ? "Something went wrong. Please try again." : stringified;
  };

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);
    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (mode === "register" && !username.trim()) {
      setError("Please enter a username.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const res = await onLogin(email, password);
        if (res?.error) setError(extractErrorMessage(res.error));
      } else {
        const res = await onRegister(email, password, username);
        if (res?.error) {
          setError(extractErrorMessage(res.error));
        } else {
          setSuccess("Account created! Check your email to confirm, then sign in.");
        }
      }
    } catch (e: any) {
      setError(extractErrorMessage(e));
    }
    setLoading(false);
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await onGoogleLogin();
      if (res?.error) {
        setError(extractErrorMessage(res.error));
        setLoading(false);
      }
    } catch (e: any) {
      setError(extractErrorMessage(e));
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 text-gray-900 flex items-center justify-center p-4 sm:p-5 relative overflow-hidden"
      style={fontStyle}
    >
      {/* Ambient blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-amber-200/25 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-blue-200/25 blur-[120px]" />
        <div className="absolute top-1/3 left-1/3 w-[400px] h-[400px] rounded-full bg-amber-300/10 blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-sm">
        {/* Header */}
        <div className="mb-8 text-left">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] mb-3 text-amber-500">
            <span className="inline-block w-5 h-px rounded bg-amber-500" />
            WELCOME TO AUCTIONARENA.
          </p>
          <h1 className="text-[30px] sm:text-[36px] font-bold text-gray-900 leading-[1.05] tracking-[-0.04em] mb-2 whitespace-pre-line">
            {mode === "login"
              ? "Sign in to save\nyour legacy."
              : "Join the\nauction room."}
          </h1>
          <p className="text-[13px] text-gray-500">
            {mode === "login"
              ? "Your squads, purse, and history — all saved."
              : "Create an account to track every win, every crore."}
          </p>
        </div>

        {/* Card */}
        <div className={`${glass} rounded-3xl p-6 sm:p-7`}>
          {/* Google OAuth */}
          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 py-3 rounded-2xl border border-black/[0.08] bg-white/70 hover:bg-white/90 text-[13px] font-semibold text-gray-700 transition-all active:scale-[0.98] mb-5 shadow-[0_2px_8px_rgba(0,0,0,0.06)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-black/[0.07]" />
            <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-widest">
              or
            </span>
            <div className="flex-1 h-px bg-black/[0.07]" />
          </div>

          {/* Fields */}
          <div className="space-y-3 mb-4">
            {mode === "register" && (
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                  placeholder="Your name (Captain)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-white/50 border border-black/[0.08] rounded-xl pl-10 pr-4 py-3 text-[13px] text-gray-900 placeholder-gray-400 outline-none focus:border-amber-400 transition"
                  style={fontStyle}
                />
              </div>
            )}
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                className="w-full bg-white/50 border border-black/[0.08] rounded-xl pl-10 pr-4 py-3 text-[13px] text-gray-900 placeholder-gray-400 outline-none focus:border-amber-400 transition"
                style={fontStyle}
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                className="w-full bg-white/50 border border-black/[0.08] rounded-xl pl-10 pr-10 py-3 text-[13px] text-gray-900 placeholder-gray-400 outline-none focus:border-amber-400 transition"
                style={fontStyle}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Error / success */}
          {error && (
            <div className="mb-3 bg-red-50 border border-red-200 text-red-600 text-[11px] font-medium px-4 py-2.5 rounded-xl">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-medium px-4 py-2.5 rounded-xl">
              {success}
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-3.5 rounded-2xl text-[13px] font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg"
            style={{
              background: loading
                ? "#d1d5db"
                : "linear-gradient(135deg, #f59e0b, #ea580c)",
              color: "#fff",
              boxShadow: loading ? "none" : "0 8px 24px rgba(245,158,11,0.35)",
            }}
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <Zap className="w-4 h-4" />
            )}
            {loading
              ? "Please wait…"
              : mode === "login"
              ? "Sign in"
              : "Create account"}
          </button>

          {onGuestMultiplayer && (
            <button
              type="button"
              onClick={onGuestMultiplayer}
              className="w-full mt-2.5 py-3 rounded-2xl text-[12px] font-bold flex items-center justify-center gap-2 bg-white/70 hover:bg-white border border-black/[0.08] text-gray-700 transition-all active:scale-[0.98]"
            >
              Play Multiplayer as Guest (No Sign-in)
            </button>
          )}
        </div>

        {/* Toggle mode */}
        <p className="text-center mt-5 text-[12px] text-white-500">
          {mode === "login"
            ? "New to the auction room?"
            : "Already have an account?"}{" "}
          <button
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError(null);
              setSuccess(null);
            }}
            className="font-bold text-amber-600 hover:text-amber-700 transition"
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </p>

        {/* Footer note */}
        <p className="text-center mt-4 text-[10px] text-gray-400">
          Your squads are encrypted and stored securely.
        </p>
      </div>
    </div>
  );
}