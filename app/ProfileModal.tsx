"use client";
import { useState, useEffect } from "react";
import { X, Trophy, LogOut, ChevronRight, Award, Flame, Zap, Shield, Star, Crown, Target, Sparkles, CheckCircle2, Lock } from "lucide-react";
import { useAuth, GameHistory } from "@/useAuth";
import { getCompletedTournaments, CompletedTournamentHistory } from "@/lib/tournamentHistory";

const fontStyle = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Helvetica Neue", sans-serif',
  WebkitFontSmoothing: "antialiased" as const,
  letterSpacing: "-0.02em",
};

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

  const glassModal =
    "bg-white/95 backdrop-blur-2xl border border-white/80 shadow-[0_20px_60px_rgba(0,0,0,0.15)] text-gray-900";

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-md px-4 pb-4 sm:pb-0"
      style={fontStyle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`${glassModal} w-full max-w-lg rounded-[28px] overflow-hidden flex flex-col shadow-2xl animate-in fade-in zoom-in-95`}
        style={{ maxHeight: "88vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] bg-white/60">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h2 className="text-xs font-black uppercase tracking-widest text-gray-900">
              AuctionArena. Career Profile & Honors
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-black/[0.06] flex items-center justify-center text-gray-500 hover:text-gray-800 transition text-sm font-bold"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* User Info Card */}
          <div className="px-6 py-4 border-b border-black/[0.06] bg-white/40">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20 flex-shrink-0">
                <span className="text-white font-black text-xl uppercase">
                  {username[0]}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[16px] font-bold text-gray-900 truncate">
                    {username}
                  </p>
                  <span className="text-[9px] font-black uppercase tracking-wider text-amber-800 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
                    DIRECTOR
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 truncate font-medium">{email || "Local Franchise Director"}</p>
                {memberSince && (
                  <span className="text-[9px] font-semibold text-gray-400 block mt-0.5">
                    Member since {memberSince}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="px-6 py-3 border-b border-black/[0.06]">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl p-2.5 text-center bg-amber-50/80 border border-amber-200/80 shadow-sm">
                <p className="text-lg font-black text-amber-600 leading-tight flex items-center justify-center gap-1">
                  <Trophy className="w-4 h-4 text-amber-500" />
                  {trophiesCount}
                </p>
                <p className="text-[9px] font-bold uppercase tracking-wider text-amber-800 mt-0.5">
                  Trophies
                </p>
              </div>

              <div className="rounded-2xl p-2.5 text-center bg-gray-50 border border-black/[0.06] shadow-sm">
                <p className="text-lg font-black text-gray-900 leading-tight">
                  {totalTournaments}
                </p>
                <p className="text-[9px] font-bold uppercase tracking-wider text-gray-500 mt-0.5">
                  Tournaments
                </p>
              </div>

              <div className="rounded-2xl p-2.5 text-center bg-emerald-50/80 border border-emerald-200/80 shadow-sm">
                <p className="text-lg font-black text-emerald-600 leading-tight">
                  {overallWinRate}%
                </p>
                <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-800 mt-0.5">
                  Win Rate
                </p>
              </div>
            </div>
          </div>

          {/* 3-Way Tab Selector */}
          <div className="px-6 pt-4 pb-2">
            <div className="flex bg-black/[0.04] p-1 rounded-xl border border-black/[0.06] gap-1">
              <button
                onClick={() => setActiveTab("trophies")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  activeTab === "trophies"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>Trophy Cabinet</span>
              </button>
              <button
                onClick={() => setActiveTab("tournaments")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  activeTab === "tournaments"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                <span>Seasons ({tournamentHistory.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("auctions")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  activeTab === "auctions"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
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
                <div className="flex items-center gap-1.5 mb-2">
                  <Crown className="w-4 h-4 text-amber-500" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-gray-900">
                    Championship Titles ({trophiesCount})
                  </h3>
                </div>

                {trophiesCount === 0 ? (
                  <div className="p-5 rounded-2xl border border-black/[0.06] bg-black/[0.02] text-center">
                    <Trophy className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-600">
                      Trophy cabinet is waiting for its first title.
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5">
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
                            className="p-4 rounded-2xl bg-white border border-amber-200/80 shadow-sm flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center p-2 text-white shrink-0 shadow-md shadow-amber-500/20">
                                {logo ? (
                                  <img src={logo} className="w-full h-full object-contain" alt="" />
                                ) : (
                                  <Trophy className="w-5 h-5 text-white" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-sm font-black text-gray-900 truncate">
                                  {t.teamName}
                                </h4>
                                <p className="text-xs font-bold text-amber-700">
                                  Season {t.seasonYear} Champions
                                </p>
                                <span className="text-[10px] font-semibold text-gray-500 block mt-0.5">
                                  {t.matchesWon} Wins &bull; Top Score: <strong className="text-gray-800">{t.highestTeamScore}</strong>
                                </span>
                              </div>
                            </div>

                            <span className="text-[9px] font-black uppercase tracking-wider text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-full shrink-0 shadow-xs">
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
                <div className="flex items-center gap-1.5 mb-2">
                  <Award className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-gray-900">
                    Career Milestones & Badges
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Badge 1: Championship Ring */}
                  <div
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition ${
                      hasWonChampionship
                        ? "bg-white border-amber-300 shadow-sm"
                        : "bg-black/[0.02] border-black/[0.06] opacity-60"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        hasWonChampionship ? "bg-amber-100 text-amber-600" : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      <Crown className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900 leading-tight">
                        Championship Ring
                      </div>
                      <span className="text-[9px] text-gray-500 font-medium block">
                        Win any tournament
                      </span>
                      <span
                        className={`text-[8px] font-extrabold uppercase mt-0.5 inline-block ${
                          hasWonChampionship ? "text-amber-600" : "text-gray-400"
                        }`}
                      >
                        {hasWonChampionship ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 2: Dynasty */}
                  <div
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition ${
                      hasDynasty
                        ? "bg-white border-purple-300 shadow-sm"
                        : "bg-black/[0.02] border-black/[0.06] opacity-60"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        hasDynasty ? "bg-purple-100 text-purple-600" : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900 leading-tight">
                        Dynasty Franchise
                      </div>
                      <span className="text-[9px] text-gray-500 font-medium block">
                        Win 2+ championships
                      </span>
                      <span
                        className={`text-[8px] font-extrabold uppercase mt-0.5 inline-block ${
                          hasDynasty ? "text-purple-600" : "text-gray-400"
                        }`}
                      >
                        {hasDynasty ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 3: Elite Win Rate */}
                  <div
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition ${
                      hasHighWinRate
                        ? "bg-white border-emerald-300 shadow-sm"
                        : "bg-black/[0.02] border-black/[0.06] opacity-60"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        hasHighWinRate ? "bg-emerald-100 text-emerald-600" : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      <Zap className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900 leading-tight">
                        Elite Win Rate
                      </div>
                      <span className="text-[9px] text-gray-500 font-medium block">
                        Maintain 65%+ win rate
                      </span>
                      <span
                        className={`text-[8px] font-extrabold uppercase mt-0.5 inline-block ${
                          hasHighWinRate ? "text-emerald-600" : "text-gray-400"
                        }`}
                      >
                        {hasHighWinRate ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 4: Auction Titan */}
                  <div
                    className={`p-3 rounded-2xl border flex items-center gap-3 transition ${
                      hasSpentBigAuction
                        ? "bg-white border-blue-300 shadow-sm"
                        : "bg-black/[0.02] border-black/[0.06] opacity-60"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        hasSpentBigAuction ? "bg-blue-100 text-blue-600" : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      <Target className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900 leading-tight">
                        Auction Titan
                      </div>
                      <span className="text-[9px] text-gray-500 font-medium block">
                        Deploy ₹100+ Cr purse
                      </span>
                      <span
                        className={`text-[8px] font-extrabold uppercase mt-0.5 inline-block ${
                          hasSpentBigAuction ? "text-blue-600" : "text-gray-400"
                        }`}
                      >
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
                <div className="text-center py-8 rounded-2xl border border-black/[0.04] bg-black/[0.02] p-6">
                  <Trophy className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-xs text-gray-600 font-bold">
                    No completed tournaments yet.
                  </p>
                </div>
              ) : (
                tournamentHistory.map((tourn) => {
                  const logo = teamLogos[tourn.teamName];
                  return (
                    <div
                      key={tourn.id}
                      className="border border-black/[0.08] bg-white rounded-2xl p-4 shadow-sm space-y-2.5 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-white border border-black/[0.06] flex items-center justify-center p-1 shrink-0">
                            {logo ? (
                              <img src={logo} className="w-full h-full object-contain" alt="" />
                            ) : (
                              <Trophy className="w-4 h-4 text-amber-500" />
                            )}
                          </div>
                          <div>
                            <h4 className="text-xs font-black truncate text-gray-900">
                              {tourn.teamName}
                            </h4>
                            <span className="text-[9px] text-gray-400 font-medium">
                              Season {tourn.seasonYear} &bull; {formatDate(tourn.completedAt)}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            tourn.outcome === "champion"
                              ? "bg-amber-100 text-amber-800 border border-amber-300"
                              : tourn.outcome === "runner_up"
                              ? "bg-blue-100 text-blue-800 border border-blue-300"
                              : tourn.outcome === "playoffs"
                              ? "bg-purple-100 text-purple-800 border border-purple-300"
                              : "bg-gray-100 text-gray-700 border border-gray-200"
                          }`}
                        >
                          {tourn.outcomeBadge}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-black/[0.04]">
                        <div className="p-2 rounded-xl border border-black/[0.04] bg-black/[0.02]">
                          <span className="text-[8px] font-bold uppercase text-gray-400 block">
                            Matches (W / L)
                          </span>
                          <span className="text-[11px] font-bold text-gray-900">
                            {tourn.matchesPlayed} Mat ({tourn.matchesWon}W - {tourn.matchesLost}L)
                          </span>
                        </div>

                        <div className="p-2 rounded-xl border border-black/[0.04] bg-black/[0.02]">
                          <span className="text-[8px] font-bold uppercase text-gray-400 block">
                            Highest Team Total
                          </span>
                          <span className="text-[11px] font-bold truncate block text-gray-900">
                            {tourn.highestTeamScore}
                          </span>
                        </div>

                        <div className="p-2 rounded-xl border border-black/[0.04] bg-black/[0.02]">
                          <span className="text-[8px] font-bold uppercase text-orange-600 block">
                            Top Run Scorer
                          </span>
                          <span className="text-[11px] font-bold text-orange-700 truncate block">
                            {tourn.topRunScorer}
                          </span>
                        </div>

                        <div className="p-2 rounded-xl border border-black/[0.04] bg-black/[0.02]">
                          <span className="text-[8px] font-bold uppercase text-purple-600 block">
                            Top Wicket Taker
                          </span>
                          <span className="text-[11px] font-bold text-purple-700 truncate block">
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
            <div className="px-6 py-3 space-y-2">
              {loadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-8 rounded-2xl border border-black/[0.04] bg-black/[0.02] p-6">
                  <Trophy className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-xs text-gray-600 font-bold">
                    No mega auction records found.
                  </p>
                </div>
              ) : (
                history.map((game) => {
                  const isExpanded = expandedGame === game.id;
                  const color = teamColors[game.team_name] || "#f59e0b";
                  const logo = teamLogos[game.team_name];
                  const spent = +(120 - game.final_purse).toFixed(2);

                  return (
                    <div
                      key={game.id}
                      className="border border-black/[0.06] bg-black/[0.03] rounded-2xl overflow-hidden text-left"
                    >
                      <div className="w-full flex items-center gap-3 px-4 py-3 hover:bg-black/[0.03] transition relative">
                        <button
                          onClick={() => setExpandedGame(isExpanded ? null : game.id)}
                          className="absolute inset-0 w-full h-full z-0"
                        />
                        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden bg-white border border-black/[0.06] shadow-sm relative z-10">
                          {logo ? (
                            <img src={logo} className="w-6 h-6 object-contain" alt="" />
                          ) : (
                            <Trophy className="w-4 h-4 text-amber-500" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 relative z-10">
                          <p className="text-[12px] font-bold truncate" style={{ color }}>
                            {game.team_name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] font-semibold text-gray-400">
                              {formatDate(game.created_at)}
                            </span>
                            <span
                              className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                                game.status === "completed"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {game.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0 relative z-10">
                          <p className="text-[12px] font-bold text-emerald-600">
                            ₹{game.final_purse}Cr
                          </p>
                          <p className="text-[9px] text-gray-400">
                            {game.squad_json?.length || 0} players
                          </p>
                        </div>

                        {game.status === "active" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onResume(game.id);
                            }}
                            className="relative z-20 px-2.5 py-1 text-[10px] font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition ml-1 shrink-0"
                          >
                            Resume
                          </button>
                        )}

                        <ChevronRight
                          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform relative z-10 ${
                            isExpanded ? "rotate-90" : ""
                          }`}
                        />
                      </div>

                      {isExpanded && game.squad_json?.length > 0 && (
                        <div className="border-t border-black/[0.06] px-4 py-3">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-2">
                            Squad (spent ₹{spent}Cr)
                          </p>
                          <div className="space-y-1">
                            {game.squad_json.map((p: any, i: number) => (
                              <div key={i} className="flex items-center justify-between">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                      p.role === "Batsman"
                                        ? "bg-blue-500"
                                        : p.role === "Bowler"
                                        ? "bg-red-500"
                                        : p.role === "All-rounder"
                                        ? "bg-emerald-500"
                                        : "bg-amber-500"
                                    }`}
                                  />
                                  <span className="text-[10px] text-gray-700 truncate">
                                    {p.name}
                                  </span>
                                </div>
                                <span className="text-[10px] font-bold text-emerald-600 flex-shrink-0 ml-2">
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
          <div className="px-6 py-4 border-t border-black/[0.06]">
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-red-200 bg-red-50 text-red-600 text-[13px] font-semibold hover:bg-red-100 transition-all active:scale-[0.98]"
            >
              {signingOut ? (
                <span className="inline-block w-4 h-4 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}