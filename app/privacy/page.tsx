import Link from "next/link";
import { ArrowLeft, Shield, Lock, Eye, Database, FileText, CheckCircle2 } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | IPL AuctionArena",
  description: "Official Privacy Policy for IPL AuctionArena simulation platform.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#f5f0e8] text-black selection:bg-yellow-300 selection:text-black py-8 px-4 sm:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between bg-white border-2.5 border-black rounded-xl p-4 shadow-[4px_4px_0px_#000]">
          <div className="flex items-center gap-3">
            <span className="bg-yellow-400 text-black border-2 border-black font-black text-xs px-2.5 py-1 rounded-md uppercase tracking-wider">
              Legal
            </span>
            <h1 className="font-black text-lg sm:text-xl tracking-tight uppercase">
              IPL AuctionArena Privacy Policy
            </h1>
          </div>
          <Link
            href="/"
            className="nb-btn nb-btn-primary inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Arena
          </Link>
        </div>

        {/* Hero Card */}
        <div className="bg-white border-3 border-black rounded-2xl p-6 sm:p-8 shadow-[6px_6px_0px_#000] space-y-4">
          <div className="inline-flex items-center gap-2 bg-emerald-300 text-black border-2 border-black font-bold text-xs px-3 py-1 rounded-md uppercase tracking-wider">
            <Shield className="w-4 h-4" />
            Last Updated: October 2026
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight uppercase">
            Your Privacy and Data Integrity in AuctionArena
          </h2>
          <p className="text-zinc-700 font-medium leading-relaxed text-sm sm:text-base">
            IPL AuctionArena is an interactive cricket auction and match simulation platform. We respect your digital privacy. This policy outlines how your game state, authentication credentials, and preferences are stored and handled.
          </p>
        </div>

        {/* Section 1: Information Collected */}
        <div className="bg-white border-2.5 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] space-y-3">
          <div className="flex items-center gap-2.5 text-black">
            <Database className="w-5 h-5 text-black" />
            <h3 className="text-lg font-black uppercase tracking-tight">1. Information We Collect</h3>
          </div>
          <p className="text-sm font-medium text-zinc-700 leading-relaxed">
            AuctionArena operates primarily in your browser. We collect only what is strictly necessary to run simulations and save your tournament progress:
          </p>
          <ul className="space-y-2 text-sm font-medium text-zinc-800 list-disc list-inside">
            <li><strong>Account Credentials:</strong> If you sign up using our authentication system, your email and encrypted auth tokens are securely managed via Supabase.</li>
            <li><strong>Game Simulation State:</strong> Squad rosters, bid histories, tournament tables, and auction room configurations are stored in your browser local storage.</li>
            <li><strong>Preferences:</strong> Sound effects toggles, volume settings, and visual layout choices.</li>
          </ul>
        </div>

        {/* Section 2: How We Use Data */}
        <div className="bg-white border-2.5 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] space-y-3">
          <div className="flex items-center gap-2.5 text-black">
            <Lock className="w-5 h-5 text-black" />
            <h3 className="text-lg font-black uppercase tracking-tight">2. How Your Data is Used</h3>
          </div>
          <p className="text-sm font-medium text-zinc-700 leading-relaxed">
            We do not sell, rent, or trade your personal data. Your information is used exclusively to:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3 border-2 border-black rounded-lg bg-[#fef9c3]">
              <div className="font-bold text-xs uppercase flex items-center gap-1.5 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Persistent Squads
              </div>
              <p className="text-xs text-zinc-700">Save your custom franchise rosters across sessions without data loss.</p>
            </div>
            <div className="p-3 border-2 border-black rounded-lg bg-[#e0f2fe]">
              <div className="font-bold text-xs uppercase flex items-center gap-1.5 mb-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Live Simulations
              </div>
              <p className="text-xs text-zinc-700">Calculate ball-by-ball match physics, DLS run rates, and tournament standings locally.</p>
            </div>
          </div>
        </div>

        {/* Section 3: Third Party Services */}
        <div className="bg-white border-2.5 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] space-y-3">
          <div className="flex items-center gap-2.5 text-black">
            <Eye className="w-5 h-5 text-black" />
            <h3 className="text-lg font-black uppercase tracking-tight">3. Third-Party Services</h3>
          </div>
          <p className="text-sm font-medium text-zinc-700 leading-relaxed">
            Our platform integrates with Supabase for optional cloud authentication and PostgreSQL state synchronisation. Supabase adheres to strict enterprise encryption standards (SOC2, GDPR compliant).
          </p>
        </div>

        {/* Section 4: Local Storage and Cookies */}
        <div className="bg-white border-2.5 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] space-y-3">
          <div className="flex items-center gap-2.5 text-black">
            <FileText className="w-5 h-5 text-black" />
            <h3 className="text-lg font-black uppercase tracking-tight">4. Local Storage and Cookies</h3>
          </div>
          <p className="text-sm font-medium text-zinc-700 leading-relaxed">
            AuctionArena uses browser localStorage for storing game states so you can resume active auctions or tournament campaigns immediately upon returning to the site. You can clear this data anytime by clearing your browser cache or clicking "Reset Game" in your settings.
          </p>
        </div>

        {/* Footer info */}
        <div className="p-5 bg-white border-2.5 border-black rounded-xl shadow-[4px_4px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            IPL AuctionArena Legal Compliance &copy; {new Date().getFullYear()}
          </div>
          <div className="flex gap-3">
            <Link href="/terms" className="text-xs font-black uppercase underline hover:text-yellow-600">
              Terms &amp; Conditions
            </Link>
            <Link href="/" className="text-xs font-black uppercase underline hover:text-yellow-600">
              Home
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
