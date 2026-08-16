"use client";
import React, { useState } from "react";
import {
  Trophy,
  Calendar,
  Shield,
  Users,
  Award,
  Play,
  TrendingUp,
  Sparkles,
  ChevronRight,
  Plane,
  Crown,
  CheckCircle2,
  Settings,
  Flame,
  BarChart2,
  Zap,
  RotateCcw,
} from "lucide-react";
import {
  TournamentFixture,
  TeamStanding,
  PlayoffBracket,
  PlayerTournamentStats,
} from "@/lib/tournamentEngine";
import { MatchPlayer } from "@/lib/matchEngine";
import { soundEngine } from "@/lib/soundEngine";
import { buildTournamentHistoryRecord } from "@/lib/tournamentHistory";
import SquadLineupBuilder from "./SquadLineupBuilder";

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

interface TournamentDashboardProps {
  userTeam: string;
  fixtures: TournamentFixture[];
  standings: TeamStanding[];
  currentMatchIndex: number;
  userSquad: MatchPlayer[];
  userPlayingXI: MatchPlayer[];
  userImpactSubs: MatchPlayer[];
  playoffs?: PlayoffBracket;
  playerStats?: Record<string, PlayerTournamentStats>;
  onUpdateLineup: (playingXI: MatchPlayer[], impactSubs: MatchPlayer[]) => void;
  onStartMatch: (fixture: TournamentFixture) => void;
  onSimulateRemainingSeason: () => void;
  onPlayNewTournament: () => void;
}

export default function TournamentDashboard({
  userTeam,
  fixtures,
  standings,
  currentMatchIndex,
  userSquad,
  userPlayingXI,
  userImpactSubs,
  playoffs,
  playerStats = {},
  onUpdateLineup,
  onStartMatch,
  onSimulateRemainingSeason,
  onPlayNewTournament,
}: TournamentDashboardProps) {
  const [activeTab, setActiveTab] = useState<"hub" | "table" | "playoffs" | "squad" | "fixtures" | "stats">("hub");
  const [showLineupModal, setShowLineupModal] = useState(false);

  // Lineup editor state
  const [tempXI, setTempXI] = useState<MatchPlayer[]>(() =>
    userPlayingXI.length >= 11 ? userPlayingXI : userSquad.slice(0, 11)
  );
  const [tempSubs, setTempSubs] = useState<MatchPlayer[]>(() =>
    userImpactSubs.length > 0 ? userImpactSubs : userSquad.slice(11)
  );

  const nextFixture = fixtures[currentMatchIndex] || fixtures[fixtures.length - 1];
  const isLeagueCompleted = currentMatchIndex >= fixtures.length;

  const handleSwapSquadPlayer = (idx1: number, idx2: number, isXI: boolean) => {
    soundEngine.playPopSound(500);
    if (isXI) {
      const copy = [...tempXI];
      const temp = copy[idx1];
      copy[idx1] = copy[idx2];
      copy[idx2] = temp;
      setTempXI(copy);
    } else {
      const copy = [...tempSubs];
      const temp = copy[idx1];
      copy[idx1] = copy[idx2];
      copy[idx2] = temp;
      setTempSubs(copy);
    }
  };

  const handleSaveLineup = () => {
    soundEngine.playSoldFanfare(true);
    onUpdateLineup(tempXI, tempSubs);
    setShowLineupModal(false);
  };

  const allStatsList = Object.values(playerStats);
  const topRunScorers = [...allStatsList].sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate).slice(0, 10);
  const topWicketTakers = [...allStatsList].sort((a, b) => b.wickets - a.wickets || a.economy - b.economy).slice(0, 10);

  const orangeCapHolder = topRunScorers[0];
  const purpleCapHolder = topWicketTakers[0];

  // Completed Season Summary
  const seasonSummary = buildTournamentHistoryRecord(
    userTeam,
    fixtures,
    standings,
    playerStats,
    playoffs
  );

  const glass =
    "liquid-glass rounded-3xl p-6 shadow-xl text-gray-900 border border-white/80";

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 font-sans">
      {/* Navigation Tabs */}
      <div className="flex p-1.5 rounded-2xl border border-black/[0.06] bg-black/[0.04] overflow-x-auto gap-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {[
          { id: "hub", label: "Match Center", icon: Flame },
          { id: "table", label: "Points Table", icon: TrendingUp },
          { id: "stats", label: "Player Stats & Caps", icon: BarChart2 },
          { id: "playoffs", label: "Playoffs Bracket", icon: Crown },
          { id: "squad", label: "Playing XI & Subs", icon: Users },
          { id: "fixtures", label: "All Matches", icon: Calendar },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab(id as any);
            }}
            className={`flex-1 py-2.5 sm:py-3 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-95 shrink-0 sm:shrink ${activeTab === id
              ? "bg-white text-gray-900 shadow-sm scale-[1.01]"
              : "text-gray-500 hover:text-gray-900 hover:bg-white/50"
              }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: MATCH CENTER & NEXT FIXTURE */}
      {activeTab === "hub" && (
        <div className="space-y-6">
          {!isLeagueCompleted && nextFixture ? (
            <div className={`${glass} rounded-3xl p-5 sm:p-8 shadow-xl text-left relative overflow-hidden space-y-5 sm:space-y-6`}>
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Upcoming Match {nextFixture.matchNumber} of 14
                </span>
                <span className="text-xs font-semibold text-gray-500">
                  {nextFixture.venue}
                </span>
              </div>

              {/* Match Card Face-Off */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2 sm:py-3">
                {/* Home */}
                <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto justify-start">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white border border-black/[0.06] flex items-center justify-center p-2 shadow-sm shrink-0 hover:scale-105 transition-transform">
                    <img
                      src={teamLogos[nextFixture.homeTeam]}
                      className="w-full h-full object-contain"
                      alt=""
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-2xl font-extrabold text-gray-900 truncate tracking-tight">
                      {nextFixture.homeTeam}
                    </h3>
                    <span className="text-[10px] font-semibold text-gray-400 uppercase block">
                      {nextFixture.homeTeam === userTeam ? "Your Franchise (Home)" : "Home Team"}
                    </span>
                  </div>
                </div>

                <div className="text-center font-black text-xl sm:text-2xl text-amber-500 shrink-0 italic tracking-widest my-1 sm:my-0">
                  VS
                </div>

                {/* Away */}
                <div className="flex items-center justify-start sm:justify-end gap-3 min-w-0 w-full sm:w-auto text-left sm:text-right flex-row-reverse sm:flex-row">
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-2xl font-extrabold text-gray-900 truncate tracking-tight">
                      {nextFixture.awayTeam}
                    </h3>
                    <span className="text-[10px] font-semibold text-gray-400 uppercase block">
                      {nextFixture.awayTeam === userTeam ? "Your Franchise (Away)" : "Away Team"}
                    </span>
                  </div>
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white border border-black/[0.06] flex items-center justify-center p-2 shadow-sm shrink-0 hover:scale-105 transition-transform">
                    <img
                      src={teamLogos[nextFixture.awayTeam]}
                      className="w-full h-full object-contain"
                      alt=""
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => onStartMatch(nextFixture)}
                  className="flex-1 py-4 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest text-center shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 hover:scale-[1.01]"
                >
                  <Play className="w-4 h-4 fill-current" /> Take the Field (Simulate Ball-by-Ball)
                </button>
                <button
                  onClick={() => setShowLineupModal(true)}
                  className="px-6 py-4 bg-black/[0.04] hover:bg-black/[0.08] border border-black/[0.06] text-gray-700 font-bold text-xs uppercase tracking-wider rounded-2xl transition shadow-xs"
                >
                  Manage Lineup (11 + 4 Subs)
                </button>
              </div>
            </div>
          ) : (
            /* Season Completed / Playoffs Ready */
            <div className={`${glass} rounded-3xl p-6 sm:p-8 shadow-xl text-left space-y-6`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/[0.06] pb-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0 text-white">
                    <Trophy className="w-7 h-7 fill-current" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-700 block">
                      Season Finished
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
                      14 League Matches Completed!
                    </h2>
                    <p className="text-xs text-gray-500 font-medium">
                      Outcome: <strong className="text-amber-700">{seasonSummary.outcomeBadge}</strong>
                    </p>
                  </div>
                </div>

                {/* Primary Action: Play a New Tournament */}
                <button
                  onClick={onPlayNewTournament}
                  className="px-6 py-3.5 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-md transition flex items-center justify-center gap-2 hover:scale-[1.02] shrink-0"
                >
                  <RotateCcw className="w-4 h-4" /> Play a New Tournament
                </button>
              </div>

              {/* Season Key Highlights Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] shadow-xs">
                  <span className="text-[9px] font-semibold uppercase text-gray-400 block mb-0.5">
                    Record (P / W / L)
                  </span>
                  <div className="text-base font-bold text-gray-900">
                    {seasonSummary.matchesPlayed} Mat • {seasonSummary.matchesWon}W - {seasonSummary.matchesLost}L
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700">
                    {seasonSummary.winRate}% Win Rate
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] shadow-xs">
                  <span className="text-[9px] font-semibold uppercase text-gray-400 block mb-0.5">
                    Highest Team Total
                  </span>
                  <div className="text-sm font-bold text-gray-900 truncate">
                    {seasonSummary.highestTeamScore}
                  </div>
                  <span className="text-[10px] font-bold text-amber-700">
                    Season Record
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] shadow-xs">
                  <span className="text-[9px] font-semibold uppercase text-gray-400 block mb-0.5">
                    Top Run Scorer
                  </span>
                  <div className="text-sm font-bold text-amber-700 truncate">
                    {seasonSummary.topRunScorer}
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium">
                    Franchise Batting Leader
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] shadow-xs">
                  <span className="text-[9px] font-semibold uppercase text-gray-400 block mb-0.5">
                    Top Wicket Taker
                  </span>
                  <div className="text-sm font-bold text-purple-700 truncate">
                    {seasonSummary.topWicketTaker}
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium">
                    Franchise Bowling Leader
                  </span>
                </div>
              </div>

              {/* Navigation Options */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => setActiveTab("playoffs")}
                  className="flex-1 py-3.5 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl font-bold text-xs uppercase tracking-wider text-center shadow-md transition flex items-center justify-center gap-2"
                >
                  <Crown className="w-4 h-4 text-amber-400" /> View Playoffs Bracket
                </button>
                <button
                  onClick={() => setActiveTab("stats")}
                  className="flex-1 py-3.5 bg-black/[0.04] hover:bg-black/[0.08] border border-black/[0.06] text-gray-700 rounded-2xl font-bold text-xs uppercase tracking-wider text-center shadow-xs transition flex items-center justify-center gap-2"
                >
                  <BarChart2 className="w-4 h-4 text-amber-600" /> Full Season Stats & Caps
                </button>
              </div>
            </div>
          )}

          {/* Quick Sim All Remaining Season Button */}
          {!isLeagueCompleted && (
            <div className={`${glass} rounded-2xl p-4 flex items-center justify-between text-left`}>
              <div>
                <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                  Fast Sim Season & Playoffs in 1-Click
                </h4>
                <p className="text-[10px] text-gray-500 mt-0.5">
                  Simulates all remaining 14 league games for all 10 teams + Qualifier 1, Eliminator, Qualifier 2, and the Grand Final.
                </p>
              </div>
              <button
                onClick={onSimulateRemainingSeason}
                className="px-5 py-2.5 bg-black/[0.04] hover:bg-black/[0.08] border border-black/[0.06] text-gray-700 rounded-xl text-xs font-bold uppercase tracking-wider transition shrink-0 ml-3"
              >
                Fast Sim Season
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: POINTS TABLE / STANDINGS */}
      {activeTab === "table" && (
        <div className={`${glass} rounded-3xl p-6 shadow-xl text-left space-y-4`}>
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-500" />
              Tournament Standings & Qualification Zone
            </h2>
            <span className="text-xs font-semibold text-gray-400">
              Top 4 Advance to Playoffs
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-black/[0.06]">
                  <th className="py-2.5 text-left pl-2">Pos</th>
                  <th className="py-2.5 text-left">Franchise</th>
                  <th className="py-2.5 text-center">P</th>
                  <th className="py-2.5 text-center">W</th>
                  <th className="py-2.5 text-center">L</th>
                  <th className="py-2.5 text-center">Pts</th>
                  <th className="py-2.5 text-right pr-2">NRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04]">
                {standings.map((s, idx) => {
                  const isTop4 = idx < 4;
                  const isUser = s.teamName === userTeam;
                  const isLastTop4 = idx === 3;
                  return (
                    <React.Fragment key={s.teamName}>
                      <tr
                        className={`${isUser
                          ? "bg-amber-50 font-bold border-l-4 border-amber-500"
                          : isTop4
                            ? "bg-emerald-50/40"
                            : ""
                          } hover:bg-black/[0.02] transition-colors`}
                      >
                        <td className="py-3 font-bold text-gray-500 pl-2">
                          <span
                            className={`w-6 h-6 rounded-lg inline-flex items-center justify-center text-xs font-bold ${idx === 0
                              ? "bg-amber-400 text-white shadow-xs"
                              : isTop4
                                ? "bg-emerald-100 text-emerald-800"
                                : "text-gray-400"
                              }`}
                          >
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-3 font-bold text-gray-900 flex items-center gap-2">
                          <img
                            src={teamLogos[s.teamName]}
                            className="w-5 h-5 object-contain"
                            alt=""
                          />
                          <span>{s.teamName}</span>
                          {isUser && (
                            <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.5 rounded font-bold shadow-xs">
                              YOU
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-center text-gray-600 font-medium">{s.played}</td>
                        <td className="py-3 text-center text-emerald-700 font-bold">{s.won}</td>
                        <td className="py-3 text-center text-red-600 font-medium">{s.lost}</td>
                        <td className="py-3 text-center font-extrabold text-gray-900 text-sm tabular-nums">
                          {s.points}
                        </td>
                        <td className="py-3 text-right font-medium text-gray-600 tabular-nums pr-2 font-mono">
                          {s.nrr > 0 ? `+${s.nrr}` : s.nrr}
                        </td>
                      </tr>
                      {isLastTop4 && (
                        <tr>
                          <td colSpan={7} className="py-1 px-2">
                            <div className="flex items-center gap-2">
                              <div className="h-px bg-emerald-300 flex-1" />
                              <span className="text-[9px] font-bold uppercase text-emerald-800 bg-emerald-100 border border-emerald-300 px-3 py-0.5 rounded-full">
                                ▲ TOP 4 QUALIFICATION ZONE
                              </span>
                              <div className="h-px bg-emerald-300 flex-1" />
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PLAYER STATS & CAPS */}
      {activeTab === "stats" && (
        <div className="space-y-6 text-left">
          {/* Orange & Purple Cap Top Banners */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Orange Cap */}
            <div className="p-5 rounded-3xl liquid-glass-amber border border-amber-300 shadow-md flex items-center justify-between transition-all hover:scale-[1.01]">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-2xl shadow-md text-white border border-amber-200 shrink-0">
                  <Award className="w-7 h-7 fill-current" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full inline-block mb-1">
                    👑 Orange Cap Leader (Most Runs)
                  </span>
                  <h3 className="text-base font-extrabold text-gray-900">
                    {orangeCapHolder ? orangeCapHolder.playerName : "Leader on deck..."}
                  </h3>
                  <p className="text-xs text-gray-600 font-medium">
                    {orangeCapHolder ? `${orangeCapHolder.teamName} • ${orangeCapHolder.runs} Runs (${orangeCapHolder.strikeRate} SR)` : "Play matches to unlock"}
                  </p>
                </div>
              </div>
              {orangeCapHolder && (
                <div className="text-right font-extrabold text-3xl text-amber-800 tabular-nums">
                  {orangeCapHolder.runs} <span className="text-[10px] font-semibold text-amber-700 uppercase block">runs</span>
                </div>
              )}
            </div>

            {/* Purple Cap */}
            <div className="p-5 rounded-3xl liquid-glass-purple border border-purple-300 shadow-md flex items-center justify-between transition-all hover:scale-[1.01]">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center text-2xl shadow-md text-white border border-purple-200 shrink-0">
                  <Shield className="w-7 h-7 fill-current" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 bg-purple-100 border border-purple-300 px-2.5 py-0.5 rounded-full inline-block mb-1">
                    🎯 Purple Cap Leader (Most Wickets)
                  </span>
                  <h3 className="text-base font-extrabold text-gray-900">
                    {purpleCapHolder ? purpleCapHolder.playerName : "Leader on deck..."}
                  </h3>
                  <p className="text-xs text-gray-600 font-medium">
                    {purpleCapHolder ? `${purpleCapHolder.teamName} • ${purpleCapHolder.wickets} Wkts (${purpleCapHolder.economy} Econ)` : "Play matches to unlock"}
                  </p>
                </div>
              </div>
              {purpleCapHolder && (
                <div className="text-right font-extrabold text-3xl text-purple-800 tabular-nums">
                  {purpleCapHolder.wickets} <span className="text-[10px] font-semibold text-purple-700 uppercase block">wkts</span>
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard Tables (Batting & Bowling) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Top Batters Table */}
            <div className={`${glass} rounded-3xl p-5 shadow-sm space-y-3`}>
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-2">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <span className="text-amber-600 font-extrabold">RUNS</span> Top Run Scorers (Orange Cap Race)
                </h3>
                <span className="text-[10px] font-semibold text-gray-400">Top 10</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[9px] font-bold text-gray-400 uppercase tracking-wider border-b border-black/[0.06]">
                      <th className="py-1.5 text-left">Player</th>
                      <th className="py-1.5 text-center">Mat</th>
                      <th className="py-1.5 text-right">Runs</th>
                      <th className="py-1.5 text-right">HS</th>
                      <th className="py-1.5 text-right">SR</th>
                      <th className="py-1.5 text-right">6s</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.04]">
                    {topRunScorers.length > 0 ? (
                      topRunScorers.map((p, idx) => (
                        <tr key={idx} className="hover:bg-black/[0.02] transition-colors">
                          <td className="py-2 font-bold text-gray-900">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-amber-600 font-extrabold w-3.5">{idx + 1}</span>
                              <span className="truncate max-w-[100px]">{p.playerName}</span>
                            </div>
                          </td>
                          <td className="py-2 text-center text-gray-500 tabular-nums">{p.matches}</td>
                          <td className="py-2 text-right font-extrabold text-amber-700 tabular-nums">{p.runs}</td>
                          <td className="py-2 text-right text-gray-600 tabular-nums">{p.highestScore}</td>
                          <td className="py-2 text-right text-gray-600 tabular-nums">{p.strikeRate}</td>
                          <td className="py-2 text-right font-bold text-purple-700 tabular-nums">{p.sixes}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-gray-400 text-xs italic">
                          No matches played yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Bowlers Table */}
            <div className={`${glass} rounded-3xl p-5 shadow-sm space-y-3`}>
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-2">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <span className="text-purple-600 font-extrabold">WKTS</span> Top Wicket Takers (Purple Cap Race)
                </h3>
                <span className="text-[10px] font-semibold text-gray-400">Top 10</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[9px] font-bold text-gray-400 uppercase tracking-wider border-b border-black/[0.06]">
                      <th className="py-1.5 text-left">Player</th>
                      <th className="py-1.5 text-center">Mat</th>
                      <th className="py-1.5 text-right">Wkts</th>
                      <th className="py-1.5 text-right">Overs</th>
                      <th className="py-1.5 text-right">Best</th>
                      <th className="py-1.5 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.04]">
                    {topWicketTakers.length > 0 ? (
                      topWicketTakers.map((p, idx) => (
                        <tr key={idx} className="hover:bg-black/[0.02] transition-colors">
                          <td className="py-2 font-bold text-gray-900">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-purple-600 font-extrabold w-3.5">{idx + 1}</span>
                              <span className="truncate max-w-[100px]">{p.playerName}</span>
                            </div>
                          </td>
                          <td className="py-2 text-center text-gray-500 tabular-nums">{p.matches}</td>
                          <td className="py-2 text-right font-extrabold text-purple-700 tabular-nums">{p.wickets}</td>
                          <td className="py-2 text-right text-gray-600 tabular-nums">{p.overs.toFixed(1)}</td>
                          <td className="py-2 text-right text-gray-600 tabular-nums">{p.bestBowling}</td>
                          <td className="py-2 text-right font-bold text-emerald-700 tabular-nums">{p.economy}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-gray-400 text-xs italic">
                          No matches played yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PLAYOFFS BRACKET */}
      {activeTab === "playoffs" && (
        <div className={`${glass} rounded-3xl p-6 sm:p-8 shadow-xl text-left space-y-5`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                2026 Playoffs Bracket & Road to Trophy
              </h2>
              <p className="text-xs text-gray-500 font-medium">
                Qualifier 1, Eliminator, Qualifier 2 & Grand Final
              </p>
            </div>
            {playoffs?.champion && (
              <button
                onClick={onPlayNewTournament}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-md transition flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Play New Tournament
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Qualifier 1 */}
            <div className="p-4 rounded-2xl bg-white border border-black/[0.06] shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  Qualifier 1 (#1 vs #2)
                </span>
                <span className="text-[9px] text-gray-400">Ahmedabad</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/[0.02]">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.qualifier1?.homeTeam || standings[0]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.qualifier1?.homeTeam || standings[0]?.teamName || "Rank #1"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-amber-700">
                    {playoffs?.qualifier1?.homeScore ? `${playoffs.qualifier1.homeScore.runs}/${playoffs.qualifier1.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/[0.02]">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.qualifier1?.awayTeam || standings[1]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.qualifier1?.awayTeam || standings[1]?.teamName || "Rank #2"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-amber-700">
                    {playoffs?.qualifier1?.awayScore ? `${playoffs.qualifier1.awayScore.runs}/${playoffs.qualifier1.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.qualifier1?.resultSummary && (
                <p className="text-[11px] text-emerald-700 font-bold pt-1">
                  ✓ {playoffs.qualifier1.resultSummary} (Advances to Final)
                </p>
              )}
            </div>

            {/* Eliminator */}
            <div className="p-4 rounded-2xl bg-white border border-black/[0.06] shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-600">
                  Eliminator (#3 vs #4)
                </span>
                <span className="text-[9px] text-gray-400">Chennai</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/[0.02]">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.eliminator?.homeTeam || standings[2]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.eliminator?.homeTeam || standings[2]?.teamName || "Team 3"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-red-600">
                    {playoffs?.eliminator?.homeScore ? `${playoffs.eliminator.homeScore.runs}/${playoffs.eliminator.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/[0.02]">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.eliminator?.awayTeam || standings[3]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.eliminator?.awayTeam || standings[3]?.teamName || "Team 4"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-red-600">
                    {playoffs?.eliminator?.awayScore ? `${playoffs.eliminator.awayScore.runs}/${playoffs.eliminator.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.eliminator?.resultSummary && (
                <p className="text-[11px] text-emerald-700 font-bold pt-1">
                  ✓ {playoffs.eliminator.resultSummary} (Advances to Qualifier 2)
                </p>
              )}
            </div>

            {/* Qualifier 2 */}
            <div className="p-4 rounded-2xl bg-white border border-black/[0.06] shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                  Qualifier 2 (Q1 Loser vs Elim Winner)
                </span>
                <span className="text-[9px] text-gray-400">Kolkata</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/[0.02]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.qualifier2?.homeTeam || "Q1 Runner-Up"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-blue-600">
                    {playoffs?.qualifier2?.homeScore ? `${playoffs.qualifier2.homeScore.runs}/${playoffs.qualifier2.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-black/[0.02]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.qualifier2?.awayTeam || "Eliminator Winner"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-blue-600">
                    {playoffs?.qualifier2?.awayScore ? `${playoffs.qualifier2.awayScore.runs}/${playoffs.qualifier2.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.qualifier2?.resultSummary && (
                <p className="text-[11px] text-emerald-700 font-bold pt-1">
                  ✓ {playoffs.qualifier2.resultSummary} (Advances to Final)
                </p>
              )}
            </div>

            {/* Grand Final */}
            <div className="p-4 rounded-2xl liquid-glass-amber border border-amber-300 shadow-md space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-600 fill-current" />
                  Grand Championship Final
                </span>
                <span className="text-[9px] text-amber-700 font-bold">Wankhede Stadium</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/80 border border-amber-200">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.finalMatch?.homeTeam || "Q1 Winner"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-amber-800">
                    {playoffs?.finalMatch?.homeScore ? `${playoffs.finalMatch.homeScore.runs}/${playoffs.finalMatch.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/80 border border-amber-200">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.finalMatch?.awayTeam || "Q2 Winner"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold tabular-nums text-amber-800">
                    {playoffs?.finalMatch?.awayScore ? `${playoffs.finalMatch.awayScore.runs}/${playoffs.finalMatch.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.champion && (
                <div className="space-y-2 pt-1">
                  <div className="p-2.5 bg-amber-500 text-white rounded-xl text-xs font-black text-center shadow-md animate-bounce">
                    {playoffs.champion} ARE THE 2026 CHAMPIONS!
                  </div>
                  <button
                    onClick={onPlayNewTournament}
                    className="w-full py-3 bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold uppercase rounded-xl shadow-md transition flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Start New Tournament Season
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SQUAD & PLAYING XI */}
      {activeTab === "squad" && (
        <div className={`${glass} rounded-3xl p-6 shadow-xl text-left`}>
          <SquadLineupBuilder
            key={`tab-${userTeam}-${userSquad.length}`}
            teamName={userTeam}
            allSquadPlayers={userSquad}
            initialPlayingXI={userPlayingXI}
            initialImpactSubs={userImpactSubs}
            onSaveLineup={(xi, subs) => {
              onUpdateLineup(xi, subs);
            }}
          />
        </div>
      )}

      {/* TAB 6: ALL MATCH SCORES */}
      {activeTab === "fixtures" && (
        <div className={`${glass} rounded-3xl p-6 shadow-xl text-left space-y-3`}>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-bold text-gray-900">
              14-Match Season Schedule & Scorecards
            </h2>
            <span className="text-xs font-bold text-gray-400">
              {fixtures.filter((f) => f.isPlayed).length} / {fixtures.length} Played
            </span>
          </div>

          <div className="space-y-2.5 max-h-[60vh] overflow-y-auto">
            {fixtures.map((m, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl border text-xs ${m.isPlayed
                  ? "bg-white border-black/[0.08] shadow-sm"
                  : idx === currentMatchIndex
                    ? "bg-amber-50 border-amber-300 font-bold shadow-md"
                    : "bg-black/[0.02] border-black/[0.05]"
                  }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase text-gray-400">
                    Match {m.matchNumber} • {m.venue.split(",")[0]}
                  </span>
                  {m.isPlayed && (
                    <span className="text-[10px] font-extrabold text-emerald-600">
                      Completed
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between font-bold">
                  <div className="flex items-center gap-2">
                    <img src={teamLogos[m.homeTeam]} className="w-5 h-5 object-contain" alt="" />
                    <span>{m.homeTeam}</span>
                  </div>
                  <span className="tabular-nums">
                    {m.homeScore ? `${m.homeScore.runs}/${m.homeScore.wickets}` : "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between font-bold mt-1">
                  <div className="flex items-center gap-2">
                    <img src={teamLogos[m.awayTeam]} className="w-5 h-5 object-contain" alt="" />
                    <span>{m.awayTeam}</span>
                  </div>
                  <span className="tabular-nums">
                    {m.awayScore ? `${m.awayScore.runs}/${m.awayScore.wickets}` : "-"}
                  </span>
                </div>

                {m.resultSummary && (
                  <div className="mt-2 pt-2 border-t border-black/[0.04] text-[11px] text-gray-600 flex items-center justify-between font-medium">
                    <span>{m.resultSummary}</span>
                    {m.potm && (
                      <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-bold text-[10px]">
                        POTM: {m.potm}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LINEUP & IMPACT SUBS MANAGER MODAL */}
      {showLineupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md px-4 overflow-y-auto py-8">
          <div className={`${glass} rounded-3xl p-6 sm:p-7 max-w-3xl w-full text-left space-y-4 shadow-2xl animate-in fade-in zoom-in-95`}>
            <div className="flex items-center justify-end">
              <button
                onClick={() => setShowLineupModal(false)}
                className="w-7 h-7 rounded-full bg-black/[0.05] flex items-center justify-center text-xs font-bold hover:bg-black/[0.1] transition"
              >
                ✕
              </button>
            </div>
            <SquadLineupBuilder
              key={`modal-${userTeam}-${userSquad.length}`}
              teamName={userTeam}
              allSquadPlayers={userSquad}
              initialPlayingXI={userPlayingXI}
              initialImpactSubs={userImpactSubs}
              onSaveLineup={(xi, subs) => {
                onUpdateLineup(xi, subs);
                setShowLineupModal(false);
              }}
              onCancel={() => setShowLineupModal(false)}
              isModal={true}
            />
          </div>
        </div>
      )}
    </div>
  );
}
