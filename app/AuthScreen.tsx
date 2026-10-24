"use client";
import { useState } from "react";
import { Zap, Mail, Lock, User, Eye, EyeOff } from "lucide-react";

type AuthMode = "login" | "register";

interface AuthScreenProps {
  onLogin: (email: string, password: string) => Promise<{ error: any }>;
  onRegister: (
    email: string,
    password: string,
    username: string
  ) => Promise<{ error: any }>;
  onGoogleLogin: () => Promise<{ error: any }>;
}

export default function AuthScreen({
  onLogin,
  onRegister,
  onGoogleLogin,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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
    <div className="min-h-screen bg-[#07090e] text-zinc-100 flex items-center justify-center p-4 sm:p-5 relative font-sans overflow-hidden">
      {/* Ambient moving glow orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="ambient-glow-orb-gold -top-20 -left-20" />
        <div className="ambient-glow-orb-cyan -bottom-20 -right-20" />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Header */}
        <div className="mb-6 text-left">
          <span className="badge-yellow mb-3 inline-block">
            WELCOME TO AUCTIONARENA
          </span>
          <h1 className="text-[30px] sm:text-[36px] font-black text-white leading-[1.05] tracking-tight mb-2 whitespace-pre-line uppercase">
            {mode === "login"
              ? "Sign in to save\nyour legacy."
              : "Join the\nauction room."}
          </h1>
          <p className="text-xs font-medium text-zinc-400">
            {mode === "login"
              ? "Your squads, purse, and tournament history — saved."
              : "Create an account to track every win and every crore."}
          </p>
        </div>

        {/* Card */}
        <div className="liquid-glass-card liquid-shimmer p-6 sm:p-8 border border-white/20 bg-[#0d111a]/90 backdrop-blur-2xl rounded-3xl shadow-2xl">
          {/* Google OAuth */}
          <button
            onClick={handleGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl border border-white/15 liquid-glass-interactive text-xs font-bold uppercase tracking-wider text-white transition-all mb-5 cursor-pointer"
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
            <div className="flex-1 h-px bg-white/10" />
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-lg">
              or
            </span>
            <div className="flex-1 h-px bg-white/10" />
          </div>

          {/* Fields */}
          <div className="space-y-3 mb-4 text-left">
            {mode === "register" && (
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                <input
                  placeholder="Your name (Captain)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#141824]/90 text-white placeholder-zinc-500 rounded-xl border border-white/15 pl-10 pr-4 py-3 text-xs font-medium focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all"
                />
              </div>
            )}
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                className="w-full bg-[#141824]/90 text-white placeholder-zinc-500 rounded-xl border border-white/15 pl-10 pr-4 py-3 text-xs font-medium focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all"
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                className="w-full bg-[#141824]/90 text-white placeholder-zinc-500 rounded-xl border border-white/15 pl-10 pr-10 py-3 text-xs font-medium focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition cursor-pointer"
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
            <div className="mb-3 bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-medium px-3.5 py-2.5 rounded-xl">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs font-medium px-3.5 py-2.5 rounded-xl">
              {success}
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-3.5 btn-primary text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <Zap className="w-4 h-4 stroke-[2.5]" />
            )}
            {loading
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </div>

        {/* Toggle mode */}
        <p className="text-center mt-5 text-xs text-zinc-400 font-medium">
          {mode === "login"
            ? "New to the auction room?"
            : "Already have an account?"}{" "}
          <button
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError(null);
              setSuccess(null);
            }}
            className="font-bold text-amber-400 hover:text-amber-300 underline ml-1 cursor-pointer"
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}