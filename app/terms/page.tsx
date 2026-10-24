import Link from "next/link";
import { ArrowLeft, BookOpen, AlertOctagon, Scale, Award, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Terms & Conditions | IPL AuctionArena",
  description: "Terms and conditions of use for IPL AuctionArena simulation software.",
};

export default function TermsPage() {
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
              Terms &amp; Conditions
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
          <div className="inline-flex items-center gap-2 bg-yellow-300 text-black border-2 border-black font-bold text-xs px-3 py-1 rounded-md uppercase tracking-wider">
            <BookOpen className="w-4 h-4" />
            Terms of Service
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight uppercase">
            Rules of Engagement for AuctionArena
          </h2>
          <p className="text-zinc-700 font-medium leading-relaxed text-sm sm:text-base">
            By accessing or playing IPL AuctionArena, you agree to comply with the terms and conditions outlined below. This platform is designed exclusively for recreational sports strategy and cricket management simulation.
          </p>
        </div>

        {/* Section 1: Fan Simulator Disclaimer */}
        <div className="bg-white border-2.5 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] space-y-3">
          <div className="flex items-center gap-2.5 text-black">
            <AlertOctagon className="w-5 h-5 text-red-600" />
            <h3 className="text-lg font-black uppercase tracking-tight">1. Non-Commercial Fan Project Disclaimer</h3>
          </div>
          <p className="text-sm font-medium text-zinc-700 leading-relaxed">
            IPL AuctionArena is an independent, non-commercial fan-created cricket simulation tool. All trademarks, player names, team logos, and league references belong to their respective owners, including the Board of Control for Cricket in India (BCCI) and official Indian Premier League franchises. No affiliation, endorsement, or sponsorship is claimed or implied.
          </p>
        </div>

        {/* Section 2: Virtual Currency & No Gambling */}
        <div className="bg-white border-2.5 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] space-y-3">
          <div className="flex items-center gap-2.5 text-black">
            <Scale className="w-5 h-5 text-black" />
            <h3 className="text-lg font-black uppercase tracking-tight">2. Virtual Purse and Wagering Prohibition</h3>
          </div>
          <p className="text-sm font-medium text-zinc-700 leading-relaxed">
            All auction purses (e.g. 100 Crore / 120 Crore INR INR denominations), player bid amounts, and contracts within this application are purely virtual and have zero real-world monetary value:
          </p>
          <ul className="space-y-1.5 text-sm font-medium text-zinc-800 list-disc list-inside">
            <li>You cannot deposit, withdraw, or exchange real currency on this platform.</li>
            <li>No real money gambling, betting, or wagering is facilitated, supported, or permitted.</li>
            <li>Any attempt to commodify or sell simulator accounts or virtual squads is strictly prohibited.</li>
          </ul>
        </div>

        {/* Section 3: Gameplay and Simulation Accuracy */}
        <div className="bg-white border-2.5 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] space-y-3">
          <div className="flex items-center gap-2.5 text-black">
            <Award className="w-5 h-5 text-black" />
            <h3 className="text-lg font-black uppercase tracking-tight">3. Simulation Mechanics &amp; AI Algorithms</h3>
          </div>
          <p className="text-sm font-medium text-zinc-700 leading-relaxed">
            Bid pricing, franchise AI bidding appetite, pitch degradation formulas, and match outcomes are computed using algorithmic heuristics and probabilistic Monte Carlo simulations. They do not predict real-world match outcomes or actual player auction results.
          </p>
        </div>

        {/* Section 4: Acceptable Use */}
        <div className="bg-white border-2.5 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] space-y-3">
          <div className="flex items-center gap-2.5 text-black">
            <ShieldCheck className="w-5 h-5 text-black" />
            <h3 className="text-lg font-black uppercase tracking-tight">4. Acceptable Conduct</h3>
          </div>
          <p className="text-sm font-medium text-zinc-700 leading-relaxed">
            Users must not attempt to disrupt or tamper with backend database connections, exploit multiplayer auction sockets, or inject malicious code into the platform. We reserve the right to revoke access to any user found engaging in malicious activities.
          </p>
        </div>

        {/* Footer info */}
        <div className="p-5 bg-white border-2.5 border-black rounded-xl shadow-[4px_4px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-600">
            IPL AuctionArena Legal Compliance &copy; {new Date().getFullYear()}
          </div>
          <div className="flex gap-3">
            <Link href="/privacy" className="text-xs font-black uppercase underline hover:text-yellow-600">
              Privacy Policy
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
