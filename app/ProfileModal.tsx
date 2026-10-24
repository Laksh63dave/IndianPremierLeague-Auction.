"use client";
import { useState, useEffect } from "react";
import { X, Trophy, LogOut, ChevronRight, Award, Zap, Crown, Target, Sparkles } from "lucide-react";
import { useAuth, GameHistory } from "@/useAuth";
import { getCompletedTournaments, CompletedTournamentHistory } from "@/lib/tournamentHistory";

const teamColors: Record<string, string> = {
  "Mumbai Indians": "#004BA0",
  "Chennai Super Kings": "#ffd000",
  "Royal Challengers Bangalore": "#ff0000",
  "Kolkata Knight Riders": "#2e1652",
  "Delhi Capitals": "#05a3ff",
  "Punjab Kings": "#ed1b1b",
  "Rajasthan Royals": "#dd0c83",
  "Sunrisers Hyderabad": "#eb5d1b",
  "Gujarat Titans": "#0c2140",
  "Lucknow Super Giants": "#cb165e",
};

const teamLogos: Record<string, string> = {
  "Mumbai Indians": "/logos/mi.png",
  "Chennai Super Kings": "/logos/csk.png",
  "Royal Challengers Bangalore": "/logos/rcb.png",
  "Kolkata Knight Riders": "/logos/kkr.png",
  "Delhi Capitals": "/logos/dc.png",
  "Punjab Kings": "/logos/pbks.png",
  "Rajasthan Royals": "/logos/rr.png",
  "Sunrisers Hyderabad": "/logos/srh.png",
  "Gujarat Titans": "/logos/gt.png",
  "Lucknow Super Giants": "/logos/lsg.png",
};

interface ProfileModalProps {
  onClose: () => void;
  onResume: (sessionIdToResume: string) => Promise<void>;
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "Recent";
  }
}

export default function ProfileModal({ onClose, onResume }: ProfileModalProps) {
  const { user, signOut, fetchGameHistory } = useAuth();
  const [history, setHistory] = useState<GameHistory[]>([]);
  const [tournamentHistory, setTournamentHistory] = useState<CompletedTournamentHistory[]>([]);
  const [activeTab, setActiveTab] = useState<"trophies" | "tournaments" | "auctions">("trophies");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [expandedGame, setExpandedGame] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const username =
    user?.user_metadata?.username ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Captain";

  const email = user?.email || "";
  const memberSince = user?.created_at ? formatDate(user.created_at) : "";

  useEffect(() => {
    fetchGameHistory().then((data) => {
      setHistory(data);
      setLoadingHistory(false);
    });

    const tourns = getCompletedTournaments();
    setTournamentHistory(tourns);
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  const trophiesCount = tournamentHistory.filter((t) => t.outcome === "champion").length;
  const totalTournaments = tournamentHistory.length;
  const totalTournWins = tournamentHistory.reduce((acc, t) => acc + (t.matchesWon || 0), 0);
  const totalTournMatches = tournamentHistory.reduce((acc, t) => acc + (t.matchesPlayed || 0), 0);
  const overallWinRate = totalTournMatches > 0 ? Math.round((totalTournWins / totalTournMatches) * 100) : 0;

  // Milestone Calculations
  const hasWonChampionship = trophiesCount > 0;
  const hasDynasty = trophiesCount >= 2;
  const hasHighWinRate = overallWinRate >= 65 && totalTournMatches >= 14;
  const hasSpentBigAuction = history.some((h) => (120 - h.final_purse) >= 100);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md px-4 pb-4 sm:pb-0 font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="liquid-glass-card liquid-shimmer w-full max-w-lg rounded-3xl overflow-hidden flex flex-col border border-white/20 bg-[#0d111a]/95 backdrop-blur-2xl shadow-2xl"
        style={{ maxHeight: "88vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.25)]">
              <Trophy className="w-4 h-4 stroke-[2.5]" />
            </div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-white">
              AuctionArena Career Profile & Honors
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {/* User Info Card */}
          <div className="px-6 py-4 border-b border-white/10 bg-white/[0.02]">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 font-black text-2xl flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.25)] shrink-0 uppercase">
                {username[0]}
              </div>
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-2">
                  <p className="text-[17px] font-black text-white tracking-tight truncate">
                    {username}
                  </p>
                  <span className="badge-yellow">
                    DIRECTOR
                  </span>
                </div>
                <p className="text-xs text-zinc-400 truncate font-medium mt-0.5">{email || "Local Franchise Director"}</p>
                {memberSince && (
                  <span className="text-[10px] font-medium text-zinc-500 block mt-0.5 uppercase tracking-wider">
                    Member since {memberSince}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="px-6 py-3 border-b border-white/10 bg-white/[0.01]">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl p-3 text-center bg-amber-400/10 border border-amber-400/30">
                <p className="text-2xl font-black text-amber-300 leading-none flex items-center justify-center gap-1">
                  <Trophy className="w-4 h-4 stroke-[2.5]" />
                  {trophiesCount}
                </p>
                <p className="text-[9px] font-bold uppercase tracking-widest text-amber-200 mt-1">
                  Trophies
                </p>
              </div>

              <div className="rounded-2xl p-3 text-center bg-white/[0.03] border border-white/10">
                <p className="text-2xl font-black text-white leading-none">
                  {totalTournaments}
                </p>
                <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 mt-1">
                  Tournaments
                </p>
              </div>

              <div className="rounded-2xl p-3 text-center bg-emerald-500/10 border border-emerald-500/30">
                <p className="text-2xl font-black text-emerald-300 leading-none">
                  {overallWinRate}%
                </p>
                <p className="text-[9px] font-bold uppercase tracking-widest text-emerald-200 mt-1">
                  Win Rate
                </p>
              </div>
            </div>
          </div>

          {/* 3-Way Tab Selector */}
          <div className="px-6 pt-4 pb-2">
            <div className="liquid-glass-dock p-1.5 rounded-2xl border border-white/10 flex gap-1.5">
              <button
                onClick={() => setActiveTab("trophies")}
                className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "trophies"
                    ? "bg-amber-400/20 text-amber-300 border border-amber-400/40 shadow-[0_0_12px_rgba(251,191,36,0.25)]"
                    : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <Trophy className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Trophies</span>
              </button>
              <button
                onClick={() => setActiveTab("tournaments")}
                className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "tournaments"
                    ? "bg-amber-400/20 text-amber-300 border border-amber-400/40 shadow-[0_0_12px_rgba(251,191,36,0.25)]"
                    : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <span>Seasons ({tournamentHistory.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("auctions")}
                className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "auctions"
                    ? "bg-amber-400/20 text-amber-300 border border-amber-400/40 shadow-[0_0_12px_rgba(251,191,36,0.25)]"
                    : "text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <span>Auctions ({history.length})</span>
              </button>
            </div>
          </div>

          {/* TAB 1: TROPHY CABINET & HONORS */}
          {activeTab === "trophies" && (
            <div className="px-6 py-3 space-y-4 text-left">
              {/* Championship Titles */}
              <div>
                <div className="flex items-center gap-1.5 mb-2.5">
                  <Crown className="w-4 h-4 text-amber-400 stroke-[2.5]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Championship Titles ({trophiesCount})
                  </h3>
                </div>

                {trophiesCount === 0 ? (
                  <div className="p-6 rounded-2xl border border-white/10 bg-white/[0.02] text-center">
                    <Trophy className="w-8 h-8 text-zinc-600 mx-auto mb-2 stroke-[2]" />
                    <p className="text-xs font-bold text-white uppercase">
                      Trophy cabinet is waiting for its first title.
                    </p>
                    <p className="text-[11px] text-zinc-400 font-medium mt-1">
                      Qualify for the Playoffs and win the Grand Final to lift the Championship Trophy!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5">
                    {tournamentHistory
                      .filter((t) => t.outcome === "champion")
                      .map((t, idx) => {
                        const logo = teamLogos[t.teamName];
                        return (
                          <div
                            key={idx}
                            className="p-4 rounded-2xl bg-amber-400/10 border border-amber-400/30 shadow-[0_0_15px_rgba(251,191,36,0.15)] flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center p-2 text-amber-300 shrink-0">
                                {logo ? (
                                  <img src={logo} className="w-full h-full object-contain" alt="" />
                                ) : (
                                  <Trophy className="w-5 h-5 stroke-[2.5]" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-sm font-black text-white uppercase truncate">
                                  {t.teamName}
                                </h4>
                                <p className="text-xs font-bold text-amber-300">
                                  Season {t.seasonYear} Champions
                                </p>
                                <span className="text-[10px] font-medium text-zinc-400 block mt-0.5">
                                  {t.matchesWon} Wins &bull; Top Score: <strong className="text-white font-bold">{t.highestTeamScore}</strong>
                                </span>
                              </div>
                            </div>

                            <span className="badge-yellow shrink-0">
                              CHAMPION
                            </span>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              {/* Career Milestone Badges */}
              <div>
                <div className="flex items-center gap-1.5 mb-2.5">
                  <Award className="w-4 h-4 text-amber-400 stroke-[2.5]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Career Milestones & Badges
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Badge 1 */}
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-3 transition ${
                      hasWonChampionship
                        ? "bg-amber-400/15 border-amber-400/30 text-white"
                        : "bg-white/[0.02] border-white/5 opacity-50 text-zinc-500"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 text-amber-300">
                      <Crown className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white leading-tight uppercase">
                        Champion
                      </div>
                      <span className="text-[9px] text-zinc-400 font-medium block">
                        Win a season
                      </span>
                      <span className={`text-[8px] font-bold uppercase mt-0.5 inline-block ${hasWonChampionship ? "text-emerald-400" : "text-zinc-500"}`}>
                        {hasWonChampionship ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 2 */}
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-3 transition ${
                      hasDynasty
                        ? "bg-purple-500/15 border-purple-500/30 text-white"
                        : "bg-white/[0.02] border-white/5 opacity-50 text-zinc-500"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 text-purple-300">
                      <Sparkles className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white leading-tight uppercase">
                        Dynasty
                      </div>
                      <span className="text-[9px] text-zinc-400 font-medium block">
                        Win 2+ trophies
                      </span>
                      <span className={`text-[8px] font-bold uppercase mt-0.5 inline-block ${hasDynasty ? "text-purple-400" : "text-zinc-500"}`}>
                        {hasDynasty ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 3 */}
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-3 transition ${
                      hasHighWinRate
                        ? "bg-emerald-500/15 border-emerald-500/30 text-white"
                        : "bg-white/[0.02] border-white/5 opacity-50 text-zinc-500"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 text-emerald-300">
                      <Zap className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white leading-tight uppercase">
                        Elite Win %
                      </div>
                      <span className="text-[9px] text-zinc-400 font-medium block">
                        65%+ win rate
                      </span>
                      <span className={`text-[8px] font-bold uppercase mt-0.5 inline-block ${hasHighWinRate ? "text-emerald-400" : "text-zinc-500"}`}>
                        {hasHighWinRate ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 4 */}
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-3 transition ${
                      hasSpentBigAuction
                        ? "bg-cyan-500/15 border-cyan-500/30 text-white"
                        : "bg-white/[0.02] border-white/5 opacity-50 text-zinc-500"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 text-cyan-300">
                      <Target className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white leading-tight uppercase">
                        Auction Titan
                      </div>
                      <span className="text-[9px] text-zinc-400 font-medium block">
                        Spend ₹100+ Cr
                      </span>
                      <span className={`text-[8px] font-bold uppercase mt-0.5 inline-block ${hasSpentBigAuction ? "text-cyan-400" : "text-zinc-500"}`}>
                        {hasSpentBigAuction ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TOURNAMENT SEASONS HISTORY */}
          {activeTab === "tournaments" && (
            <div className="px-6 py-3 space-y-3">
              {tournamentHistory.length === 0 ? (
                <div className="text-center py-8 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                  <Trophy className="w-8 h-8 text-zinc-600 mx-auto mb-2 stroke-[2]" />
                  <p className="text-xs text-zinc-400 font-bold uppercase">
                    No completed tournaments yet.
                  </p>
                </div>
              ) : (
                tournamentHistory.map((tourn) => {
                  const logo = teamLogos[tourn.teamName];
                  return (
                    <div
                      key={tourn.id}
                      className="border border-white/10 bg-white/[0.03] rounded-2xl p-4 space-y-3 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center p-1.5 shrink-0">
                            {logo ? (
                              <img src={logo} className="w-full h-full object-contain" alt="" />
                            ) : (
                              <Trophy className="w-4 h-4 text-amber-300 stroke-[2.5]" />
                            )}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold truncate text-white uppercase">
                              {tourn.teamName}
                            </h4>
                            <span className="text-[10px] text-zinc-400">
                              Season {tourn.seasonYear} &bull; {formatDate(tourn.completedAt)}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`badge-${
                            tourn.outcome === "champion"
                              ? "yellow"
                              : tourn.outcome === "runner_up"
                                ? "cyan"
                                : tourn.outcome === "playoffs"
                                  ? "purple"
                                  : "zinc"
                          }`}
                        >
                          {tourn.outcomeBadge}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                        <div className="p-2.5 rounded-xl border border-white/5 bg-white/[0.02]">
                          <span className="text-[8px] font-bold uppercase text-zinc-500 block">
                            Matches (W / L)
                          </span>
                          <span className="text-[11px] font-bold text-white">
                            {tourn.matchesPlayed}M ({tourn.matchesWon}W - {tourn.matchesLost}L)
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl border border-white/5 bg-white/[0.02]">
                          <span className="text-[8px] font-bold uppercase text-zinc-500 block">
                            Highest Team Total
                          </span>
                          <span className="text-[11px] font-bold truncate block text-amber-400">
                            {tourn.highestTeamScore}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl border border-white/5 bg-white/[0.02]">
                          <span className="text-[8px] font-bold uppercase text-orange-400 block">
                            Top Run Scorer
                          </span>
                          <span className="text-[11px] font-bold text-white truncate block">
                            {tourn.topRunScorer}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl border border-white/5 bg-white/[0.02]">
                          <span className="text-[8px] font-bold uppercase text-purple-400 block">
                            Top Wicket Taker
                          </span>
                          <span className="text-[11px] font-bold text-white truncate block">
                            {tourn.topWicketTaker}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: AUCTION HISTORY */}
          {activeTab === "auctions" && (
            <div className="px-6 py-3 space-y-2.5">
              {loadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-8 rounded-2xl border border-white/10 bg-white/[0.02] p-6">
                  <Trophy className="w-8 h-8 text-zinc-600 mx-auto mb-2 stroke-[2]" />
                  <p className="text-xs text-zinc-400 font-bold uppercase">
                    No mega auction records found.
                  </p>
                </div>
              ) : (
                history.map((game) => {
                  const isExpanded = expandedGame === game.id;
                  const logo = teamLogos[game.team_name];
                  const spent = +(120 - game.final_purse).toFixed(2);

                  return (
                    <div
                      key={game.id}
                      className="border border-white/10 bg-white/[0.03] rounded-2xl overflow-hidden text-left shadow-lg"
                    >
                      <div className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/[0.04] transition relative">
                        <button
                          onClick={() => setExpandedGame(isExpanded ? null : game.id)}
                          className="absolute inset-0 w-full h-full z-0 cursor-pointer"
                        />
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 overflow-hidden bg-white/5 border border-white/10 relative z-10">
                          {logo ? (
                            <img src={logo} className="w-6 h-6 object-contain" alt="" />
                          ) : (
                            <Trophy className="w-4 h-4 text-amber-300 stroke-[2.5]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 relative z-10">
                          <p className="text-[12px] font-bold uppercase tracking-wider truncate text-white">
                            {game.team_name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] font-medium text-zinc-400">
                              {formatDate(game.created_at)}
                            </span>
                            <span
                              className={`badge-${
                                game.status === "completed"
                                  ? "emerald"
                                  : "yellow"
                              }`}
                            >
                              {game.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 relative z-10">
                          <p className="text-base font-bold text-amber-300 leading-none">
                            ₹{game.final_purse}Cr
                          </p>
                          <p className="text-[9px] text-zinc-400">
                            {game.squad_json?.length || 0} players
                          </p>
                        </div>

                        {game.status === "active" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onResume(game.id);
                            }}
                            className="relative z-20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-black bg-amber-400 hover:bg-amber-300 rounded-lg transition ml-1 shrink-0 cursor-pointer shadow-[0_0_10px_rgba(251,191,36,0.3)]"
                          >
                            Resume
                          </button>
                        )}

                        <ChevronRight
                          className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform relative z-10 ${
                            isExpanded ? "rotate-90" : ""
                          }`}
                        />
                      </div>

                      {isExpanded && game.squad_json?.length > 0 && (
                        <div className="border-t border-white/10 px-4 py-3 bg-white/[0.02]">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
                            Squad (spent ₹{spent}Cr)
                          </p>
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {game.squad_json.map((p: any, i: number) => (
                              <div key={i} className="flex items-center justify-between text-[11px] font-medium">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="truncate text-zinc-200">{p.name}</span>
                                </div>
                                <span className="text-amber-300 font-bold shrink-0 ml-2">
                                  ₹{p.price}Cr
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Sign out */}
          <div className="px-6 py-4 border-t border-white/10 bg-white/[0.02]">
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-bold uppercase tracking-wider transition cursor-pointer shadow-lg"
            >
              {signingOut ? (
                <span className="inline-block w-4 h-4 border-2 border-rose-300 border-t-transparent rounded-full animate-spin" />
              ) : (
                <LogOut className="w-4 h-4 stroke-[2.5]" />
              )}
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}