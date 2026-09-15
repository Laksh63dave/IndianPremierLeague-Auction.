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
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/60 px-4 pb-4 sm:pb-0 font-sans"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="nb-card w-full max-w-lg rounded-2xl overflow-hidden flex flex-col shadow-[8px_8px_0px_#000] border-3 border-black bg-[#faf9f5]"
        style={{ maxHeight: "88vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-black bg-white">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-yellow-300 border-1.5 border-black flex items-center justify-center shadow-[1px_1px_0px_#000]">
              <Trophy className="w-3.5 h-3.5 text-black stroke-[2.5]" />
            </div>
            <h2 className="text-xs font-black uppercase tracking-wider text-black">
              AuctionArena Career Profile & Honors
            </h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-zinc-100 hover:bg-red-200 border-2 border-black flex items-center justify-center text-black transition text-sm font-black shadow-[1.5px_1.5px_0px_#000]"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {/* User Info Card */}
          <div className="px-6 py-4 border-b-2 border-black bg-white">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-yellow-300 border-2.5 border-black flex items-center justify-center shadow-[3px_3px_0px_#000] flex-shrink-0">
                <span className="text-black font-black text-2xl uppercase">
                  {username[0]}
                </span>
              </div>
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-2">
                  <p className="text-[17px] font-black text-black tracking-tight truncate">
                    {username}
                  </p>
                  <span className="nb-badge nb-badge-yellow">
                    DIRECTOR
                  </span>
                </div>
                <p className="text-xs text-zinc-600 truncate font-bold mt-0.5">{email || "Local Franchise Director"}</p>
                {memberSince && (
                  <span className="text-[10px] font-bold text-zinc-500 block mt-0.5 uppercase tracking-wider">
                    Member since {memberSince}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="px-6 py-3 border-b-2 border-black bg-zinc-50">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl p-2.5 text-center bg-yellow-100 border-2 border-black shadow-[2px_2px_0px_#000]">
                <p className="text-2xl font-black text-black leading-none flex items-center justify-center gap-1">
                  <Trophy className="w-4 h-4 text-black stroke-[2.5]" />
                  {trophiesCount}
                </p>
                <p className="text-[9px] font-black uppercase tracking-wider text-black mt-1">
                  Trophies
                </p>
              </div>

              <div className="rounded-xl p-2.5 text-center bg-white border-2 border-black shadow-[2px_2px_0px_#000]">
                <p className="text-2xl font-black text-black leading-none">
                  {totalTournaments}
                </p>
                <p className="text-[9px] font-black uppercase tracking-wider text-zinc-600 mt-1">
                  Tournaments
                </p>
              </div>

              <div className="rounded-xl p-2.5 text-center bg-emerald-100 border-2 border-black shadow-[2px_2px_0px_#000]">
                <p className="text-2xl font-black text-black leading-none">
                  {overallWinRate}%
                </p>
                <p className="text-[9px] font-black uppercase tracking-wider text-black mt-1">
                  Win Rate
                </p>
              </div>
            </div>
          </div>

          {/* 3-Way Tab Selector */}
          <div className="px-6 pt-4 pb-2">
            <div className="flex bg-white p-1 rounded-xl border-2 border-black shadow-[2px_2px_0px_#000] gap-1">
              <button
                onClick={() => setActiveTab("trophies")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition flex items-center justify-center gap-1.5 ${
                  activeTab === "trophies"
                    ? "bg-yellow-300 text-black border-2 border-black shadow-[1.5px_1.5px_0px_#000]"
                    : "text-zinc-700 hover:text-black hover:bg-zinc-100 border-2 border-transparent"
                }`}
              >
                <Trophy className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Trophies</span>
              </button>
              <button
                onClick={() => setActiveTab("tournaments")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition flex items-center justify-center gap-1.5 ${
                  activeTab === "tournaments"
                    ? "bg-yellow-300 text-black border-2 border-black shadow-[1.5px_1.5px_0px_#000]"
                    : "text-zinc-700 hover:text-black hover:bg-zinc-100 border-2 border-transparent"
                }`}
              >
                <span>Seasons ({tournamentHistory.length})</span>
              </button>
              <button
                onClick={() => setActiveTab("auctions")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition flex items-center justify-center gap-1.5 ${
                  activeTab === "auctions"
                    ? "bg-yellow-300 text-black border-2 border-black shadow-[1.5px_1.5px_0px_#000]"
                    : "text-zinc-700 hover:text-black hover:bg-zinc-100 border-2 border-transparent"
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
                  <Crown className="w-4 h-4 text-black stroke-[2.5]" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-black">
                    Championship Titles ({trophiesCount})
                  </h3>
                </div>

                {trophiesCount === 0 ? (
                  <div className="p-5 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#000] text-center">
                    <Trophy className="w-8 h-8 text-zinc-400 mx-auto mb-2 stroke-[2]" />
                    <p className="text-xs font-black text-black uppercase">
                      Trophy cabinet is waiting for its first title.
                    </p>
                    <p className="text-[11px] text-zinc-600 font-bold mt-0.5">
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
                            className="p-4 rounded-xl bg-yellow-200 border-2 border-black shadow-[3px_3px_0px_#000] flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-lg bg-yellow-400 border-2 border-black flex items-center justify-center p-2 text-black shrink-0 shadow-[1.5px_1.5px_0px_#000]">
                                {logo ? (
                                  <img src={logo} className="w-full h-full object-contain" alt="" />
                                ) : (
                                  <Trophy className="w-5 h-5 stroke-[2.5]" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <h4 className="text-sm font-black text-black uppercase truncate">
                                  {t.teamName}
                                </h4>
                                <p className="text-xs font-black text-amber-900">
                                  Season {t.seasonYear} Champions
                                </p>
                                <span className="text-[10px] font-bold text-zinc-800 block mt-0.5">
                                  {t.matchesWon} Wins &bull; Top Score: <strong className="text-black font-black">{t.highestTeamScore}</strong>
                                </span>
                              </div>
                            </div>

                            <span className="nb-badge bg-black text-yellow-300 border-black shrink-0">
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
                  <Award className="w-4 h-4 text-black stroke-[2.5]" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-black">
                    Career Milestones & Badges
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {/* Badge 1 */}
                  <div
                    className={`p-3 rounded-xl border-2 border-black flex items-center gap-3 transition ${
                      hasWonChampionship
                        ? "bg-yellow-100 shadow-[2px_2px_0px_#000]"
                        : "bg-zinc-100 opacity-60"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-white border-1.5 border-black flex items-center justify-center shrink-0 shadow-[1px_1px_0px_#000]">
                      <Crown className="w-4 h-4 text-black stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-black leading-tight uppercase">
                        Champion
                      </div>
                      <span className="text-[9px] text-zinc-600 font-bold block">
                        Win a season
                      </span>
                      <span className={`text-[8px] font-black uppercase mt-0.5 inline-block ${hasWonChampionship ? "text-emerald-800" : "text-zinc-500"}`}>
                        {hasWonChampionship ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 2 */}
                  <div
                    className={`p-3 rounded-xl border-2 border-black flex items-center gap-3 transition ${
                      hasDynasty
                        ? "bg-purple-100 shadow-[2px_2px_0px_#000]"
                        : "bg-zinc-100 opacity-60"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-white border-1.5 border-black flex items-center justify-center shrink-0 shadow-[1px_1px_0px_#000]">
                      <Sparkles className="w-4 h-4 text-black stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-black leading-tight uppercase">
                        Dynasty
                      </div>
                      <span className="text-[9px] text-zinc-600 font-bold block">
                        Win 2+ trophies
                      </span>
                      <span className={`text-[8px] font-black uppercase mt-0.5 inline-block ${hasDynasty ? "text-purple-800" : "text-zinc-500"}`}>
                        {hasDynasty ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 3 */}
                  <div
                    className={`p-3 rounded-xl border-2 border-black flex items-center gap-3 transition ${
                      hasHighWinRate
                        ? "bg-emerald-100 shadow-[2px_2px_0px_#000]"
                        : "bg-zinc-100 opacity-60"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-white border-1.5 border-black flex items-center justify-center shrink-0 shadow-[1px_1px_0px_#000]">
                      <Zap className="w-4 h-4 text-black stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-black leading-tight uppercase">
                        Elite Win %
                      </div>
                      <span className="text-[9px] text-zinc-600 font-bold block">
                        65%+ win rate
                      </span>
                      <span className={`text-[8px] font-black uppercase mt-0.5 inline-block ${hasHighWinRate ? "text-emerald-800" : "text-zinc-500"}`}>
                        {hasHighWinRate ? "Unlocked" : "Locked"}
                      </span>
                    </div>
                  </div>

                  {/* Badge 4 */}
                  <div
                    className={`p-3 rounded-xl border-2 border-black flex items-center gap-3 transition ${
                      hasSpentBigAuction
                        ? "bg-cyan-100 shadow-[2px_2px_0px_#000]"
                        : "bg-zinc-100 opacity-60"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-lg bg-white border-1.5 border-black flex items-center justify-center shrink-0 shadow-[1px_1px_0px_#000]">
                      <Target className="w-4 h-4 text-black stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-black leading-tight uppercase">
                        Auction Titan
                      </div>
                      <span className="text-[9px] text-zinc-600 font-bold block">
                        Spend ₹100+ Cr
                      </span>
                      <span className={`text-[8px] font-black uppercase mt-0.5 inline-block ${hasSpentBigAuction ? "text-blue-800" : "text-zinc-500"}`}>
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
                <div className="text-center py-8 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#000] p-6">
                  <Trophy className="w-8 h-8 text-zinc-400 mx-auto mb-2 stroke-[2]" />
                  <p className="text-xs text-zinc-700 font-black uppercase">
                    No completed tournaments yet.
                  </p>
                </div>
              ) : (
                tournamentHistory.map((tourn) => {
                  const logo = teamLogos[tourn.teamName];
                  return (
                    <div
                      key={tourn.id}
                      className="border-2 border-black bg-white rounded-xl p-4 shadow-[3px_3px_0px_#000] space-y-2.5 text-left"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-zinc-100 border border-black flex items-center justify-center p-1 shrink-0">
                            {logo ? (
                              <img src={logo} className="w-full h-full object-contain" alt="" />
                            ) : (
                              <Trophy className="w-4 h-4 text-black stroke-[2.5]" />
                            )}
                          </div>
                          <div>
                            <h4 className="text-xs font-black truncate text-black uppercase">
                              {tourn.teamName}
                            </h4>
                            <span className="text-[10px] text-zinc-600 font-bold">
                              Season {tourn.seasonYear} &bull; {formatDate(tourn.completedAt)}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`nb-badge ${
                            tourn.outcome === "champion"
                              ? "nb-badge-yellow"
                              : tourn.outcome === "runner_up"
                                ? "nb-badge-cyan"
                                : tourn.outcome === "playoffs"
                                  ? "nb-badge-purple"
                                  : "bg-zinc-100 text-black"
                          }`}
                        >
                          {tourn.outcomeBadge}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-200">
                        <div className="p-2 rounded-lg border border-black bg-zinc-50">
                          <span className="text-[8px] font-black uppercase text-zinc-500 block">
                            Matches (W / L)
                          </span>
                          <span className="text-[11px] font-black text-black">
                            {tourn.matchesPlayed}M ({tourn.matchesWon}W - {tourn.matchesLost}L)
                          </span>
                        </div>

                        <div className="p-2 rounded-lg border border-black bg-zinc-50">
                          <span className="text-[8px] font-black uppercase text-zinc-500 block">
                            Highest Team Total
                          </span>
                          <span className="text-[11px] font-black truncate block text-amber-700">
                            {tourn.highestTeamScore}
                          </span>
                        </div>

                        <div className="p-2 rounded-lg border border-black bg-zinc-50">
                          <span className="text-[8px] font-black uppercase text-orange-700 block">
                            Top Run Scorer
                          </span>
                          <span className="text-[11px] font-black text-black truncate block">
                            {tourn.topRunScorer}
                          </span>
                        </div>

                        <div className="p-2 rounded-lg border border-black bg-zinc-50">
                          <span className="text-[8px] font-black uppercase text-purple-700 block">
                            Top Wicket Taker
                          </span>
                          <span className="text-[11px] font-black text-black truncate block">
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
                  <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-8 rounded-xl border-2 border-black bg-white shadow-[2px_2px_0px_#000] p-6">
                  <Trophy className="w-8 h-8 text-zinc-400 mx-auto mb-2 stroke-[2]" />
                  <p className="text-xs text-zinc-700 font-black uppercase">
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
                      className="border-2 border-black bg-white rounded-xl overflow-hidden text-left shadow-[2.5px_2.5px_0px_#000]"
                    >
                      <div className="w-full flex items-center gap-3 px-4 py-3 hover:bg-yellow-50 transition relative">
                        <button
                          onClick={() => setExpandedGame(isExpanded ? null : game.id)}
                          className="absolute inset-0 w-full h-full z-0"
                        />
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden bg-zinc-100 border border-black shadow-[1px_1px_0px_#000] relative z-10">
                          {logo ? (
                            <img src={logo} className="w-6 h-6 object-contain" alt="" />
                          ) : (
                            <Trophy className="w-4 h-4 text-black stroke-[2.5]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 relative z-10">
                          <p className="text-[12px] font-black uppercase tracking-wider truncate text-black">
                            {game.team_name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] font-bold text-zinc-500">
                              {formatDate(game.created_at)}
                            </span>
                            <span
                              className={`nb-badge ${
                                game.status === "completed"
                                  ? "nb-badge-emerald"
                                  : "nb-badge-yellow"
                              }`}
                            >
                              {game.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0 relative z-10">
                          <p className="text-base font-black text-black leading-none">
                            ₹{game.final_purse}Cr
                          </p>
                          <p className="text-[9px] text-zinc-600 font-bold">
                            {game.squad_json?.length || 0} players
                          </p>
                        </div>

                        {game.status === "active" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onResume(game.id);
                            }}
                            className="relative z-20 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-black bg-yellow-300 hover:bg-yellow-400 border border-black rounded-lg transition ml-1 shrink-0 shadow-[1px_1px_0px_#000]"
                          >
                            Resume
                          </button>
                        )}

                        <ChevronRight
                          className={`w-4 h-4 text-black flex-shrink-0 transition-transform relative z-10 ${
                            isExpanded ? "rotate-90" : ""
                          }`}
                        />
                      </div>

                      {isExpanded && game.squad_json?.length > 0 && (
                        <div className="border-t-2 border-black px-4 py-3 bg-zinc-50">
                          <p className="text-[9px] font-black uppercase tracking-widest text-zinc-700 mb-2">
                            Squad (spent ₹{spent}Cr)
                          </p>
                          <div className="space-y-1">
                            {game.squad_json.map((p: any, i: number) => (
                              <div key={i} className="flex items-center justify-between text-[11px] font-bold">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="truncate text-black">{p.name}</span>
                                </div>
                                <span className="text-black font-black flex-shrink-0 ml-2">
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
          <div className="px-6 py-4 border-t-2 border-black bg-white">
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full flex items-center justify-center gap-2 py-3 nb-btn nb-btn-danger text-xs uppercase tracking-wider shadow-[3px_3px_0px_#000]"
            >
              {signingOut ? (
                <span className="inline-block w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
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