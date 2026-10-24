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
  Crown,
  Flame,
  BarChart2,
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

  const nextFixture = fixtures[currentMatchIndex] || fixtures[fixtures.length - 1];
  const isLeagueCompleted = currentMatchIndex >= fixtures.length;

  const allStatsList = Object.values(playerStats);
  const topRunScorers = [...allStatsList].sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate).slice(0, 10);
  const topWicketTakers = [...allStatsList].sort((a, b) => b.wickets - a.wickets || a.economy - b.economy).slice(0, 10);

  const orangeCapHolder = topRunScorers[0];
  const purpleCapHolder = topWicketTakers[0];

  const seasonSummary = buildTournamentHistoryRecord(
    userTeam,
    fixtures,
    standings,
    playerStats,
    playoffs
  );

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 font-sans text-zinc-100">
      {/* Navigation Tabs */}
      <div className="liquid-glass-dock p-1.5 rounded-2xl border border-white/10 overflow-x-auto flex gap-1 backdrop-blur-2xl shadow-xl">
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
            className={`flex-1 py-2.5 px-3.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 whitespace-nowrap transition-all shrink-0 sm:shrink cursor-pointer ${
              activeTab === id
                ? "bg-amber-400 text-black border border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.35)]"
                : "text-zinc-400 hover:text-white hover:bg-white/10 border border-transparent"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: MATCH CENTER & NEXT FIXTURE */}
      {activeTab === "hub" && (
        <div className="space-y-5">
          {!isLeagueCompleted && nextFixture ? (
            <div className="liquid-glass-card liquid-shimmer p-5 sm:p-7 text-left space-y-5 border border-white/15 rounded-3xl shadow-2xl relative overflow-hidden backdrop-blur-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="flex items-center gap-2 bg-amber-400/15 border border-amber-400/30 text-amber-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-[0_0_12px_rgba(251,191,36,0.15)]">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  Upcoming Match {nextFixture.matchNumber} of 14
                </span>
                <span className="text-xs font-medium text-zinc-400 bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-full">
                  {nextFixture.venue}
                </span>
              </div>

              {/* Match Card Face-Off */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
                {/* Home */}
                <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto justify-start">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-black/40 border border-white/15 flex items-center justify-center p-2.5 shadow-xl shrink-0">
                    <img
                      src={teamLogos[nextFixture.homeTeam]}
                      className="w-full h-full object-contain"
                      alt=""
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-white truncate tracking-tight">
                      {nextFixture.homeTeam}
                    </h3>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                      {nextFixture.homeTeam === userTeam ? "Your Franchise (Home)" : "Home Team"}
                    </span>
                  </div>
                </div>

                <div className="text-center font-black text-xl sm:text-2xl bg-amber-400/20 border border-amber-400/40 text-amber-300 px-4 py-1.5 rounded-xl shadow-[0_0_20px_rgba(251,191,36,0.2)] shrink-0 italic tracking-widest my-1 sm:my-0">
                  VS
                </div>

                {/* Away */}
                <div className="flex items-center justify-start sm:justify-end gap-3.5 min-w-0 w-full sm:w-auto text-left sm:text-right flex-row-reverse sm:flex-row">
                  <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-white truncate tracking-tight">
                      {nextFixture.awayTeam}
                    </h3>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                      {nextFixture.awayTeam === userTeam ? "Your Franchise (Away)" : "Away Team"}
                    </span>
                  </div>
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-black/40 border border-white/15 flex items-center justify-center p-2.5 shadow-xl shrink-0">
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
                  className="btn-primary flex-1 py-4 text-xs font-black uppercase tracking-widest text-center shadow-[0_0_25px_rgba(251,191,36,0.4)] flex items-center justify-center gap-2 rounded-xl cursor-pointer transition-all"
                >
                  <Play className="w-4 h-4 fill-black text-black" /> Take the Field (Simulate Ball-by-Ball)
                </button>
                <button
                  onClick={() => setShowLineupModal(true)}
                  className="liquid-glass-interactive px-6 py-4 rounded-xl text-xs font-bold uppercase tracking-wider text-zinc-200 hover:text-white border border-white/10 cursor-pointer transition-colors"
                >
                  Manage Lineup (11 + 4 Subs)
                </button>
              </div>
            </div>
          ) : (
            /* Season Completed */
            <div className="liquid-glass-card liquid-shimmer p-6 sm:p-8 text-left space-y-6 border border-white/15 rounded-3xl shadow-2xl relative overflow-hidden backdrop-blur-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.3)] shrink-0 text-amber-300">
                    <Trophy className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="bg-amber-400/15 border border-amber-400/30 text-amber-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 inline-block">
                      Season Finished
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      14 League Matches Completed!
                    </h2>
                    <p className="text-xs text-zinc-400 font-medium">
                      Outcome: <strong className="text-amber-300 bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded-md font-bold">{seasonSummary.outcomeBadge}</strong>
                    </p>
                  </div>
                </div>

                <button
                  onClick={onPlayNewTournament}
                  className="btn-primary px-6 py-3.5 text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 shrink-0 rounded-xl shadow-[0_0_20px_rgba(251,191,36,0.35)] cursor-pointer transition-all"
                >
                  <RotateCcw className="w-4 h-4" /> Play a New Tournament
                </button>
              </div>

              {/* Season Key Highlights Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl liquid-glass-card border border-white/10">
                  <span className="text-[9px] font-bold uppercase text-zinc-400 block mb-0.5">
                    Record (P / W / L)
                  </span>
                  <div className="text-sm font-bold text-white">
                    {seasonSummary.matchesPlayed}M • {seasonSummary.matchesWon}W-{seasonSummary.matchesLost}L
                  </div>
                  <span className="text-[10px] font-bold text-emerald-400">
                    {seasonSummary.winRate}% Win Rate
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl liquid-glass-card border border-white/10">
                  <span className="text-[9px] font-bold uppercase text-zinc-400 block mb-0.5">
                    Highest Team Total
                  </span>
                  <div className="text-sm font-bold text-white truncate">
                    {seasonSummary.highestTeamScore}
                  </div>
                  <span className="text-[10px] font-bold text-amber-300">
                    Season Record
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl liquid-glass-card border border-white/10">
                  <span className="text-[9px] font-bold uppercase text-zinc-400 block mb-0.5">
                    Top Run Scorer
                  </span>
                  <div className="text-sm font-bold text-white truncate">
                    {seasonSummary.topRunScorer}
                  </div>
                  <span className="text-[10px] text-zinc-400 font-medium">
                    Franchise Batting Leader
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl liquid-glass-card border border-white/10">
                  <span className="text-[9px] font-bold uppercase text-zinc-400 block mb-0.5">
                    Top Wicket Taker
                  </span>
                  <div className="text-sm font-bold text-white truncate">
                    {seasonSummary.topWicketTaker}
                  </div>
                  <span className="text-[10px] text-zinc-400 font-medium">
                    Franchise Bowling Leader
                  </span>
                </div>
              </div>

              {/* Navigation Options */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => setActiveTab("playoffs")}
                  className="liquid-glass-interactive flex-1 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-center flex items-center justify-center gap-2 cursor-pointer border border-white/10"
                >
                  <Crown className="w-4 h-4 text-amber-400" /> View Playoffs Bracket
                </button>
                <button
                  onClick={() => setActiveTab("stats")}
                  className="liquid-glass-interactive flex-1 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider text-center flex items-center justify-center gap-2 cursor-pointer border border-white/10"
                >
                  <BarChart2 className="w-4 h-4 text-amber-400" /> Full Season Stats & Caps
                </button>
              </div>
            </div>
          )}

          {/* Quick Sim All Remaining Season Button */}
          {!isLeagueCompleted && (
            <div className="liquid-glass-card p-4 flex items-center justify-between text-left border border-white/10 rounded-2xl bg-white/[0.02]">
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Fast Sim Season & Playoffs in 1-Click
                </h4>
                <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
                  Simulates all remaining 14 league games for all 10 teams + Qualifier 1, Eliminator, Qualifier 2, and Final.
                </p>
              </div>
              <button
                onClick={onSimulateRemainingSeason}
                className="liquid-glass-interactive px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider shrink-0 ml-3 text-amber-300 border border-amber-400/30 bg-amber-400/10 cursor-pointer transition-colors"
              >
                Fast Sim Season
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: POINTS TABLE / STANDINGS */}
      {activeTab === "table" && (
        <div className="liquid-glass-card p-6 text-left space-y-4 border border-white/15 rounded-3xl shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
              <TrendingUp className="w-5 h-5 text-amber-400" />
              Tournament Standings & Qualification Zone
            </h2>
            <span className="bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-[0_0_12px_rgba(52,211,153,0.15)]">
              Top 4 Advance to Playoffs
            </span>
          </div>

          <div className="overflow-x-auto border border-white/10 rounded-2xl backdrop-blur-xl">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[11px] font-bold text-zinc-400 uppercase bg-white/5 border-b border-white/10">
                  <th className="py-3 px-3.5 text-left">Pos</th>
                  <th className="py-3 px-3.5 text-left">Franchise</th>
                  <th className="py-3 px-2 text-center">P</th>
                  <th className="py-3 px-2 text-center">W</th>
                  <th className="py-3 px-2 text-center">L</th>
                  <th className="py-3 px-2 text-center">Pts</th>
                  <th className="py-3 px-3.5 text-right">NRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {standings.map((s, idx) => {
                  const isTop4 = idx < 4;
                  const isUser = s.teamName === userTeam;
                  const isLastTop4 = idx === 3;
                  return (
                    <React.Fragment key={s.teamName}>
                      <tr
                        className={`transition-colors ${
                          isUser
                            ? "bg-amber-400/15 font-bold border-l-2 border-l-amber-400"
                            : isTop4
                              ? "bg-emerald-500/[0.04]"
                              : "bg-transparent"
                        } hover:bg-white/5`}
                      >
                        <td className="py-3 px-3.5 font-bold text-zinc-200">
                          <span
                            className={`w-6 h-6 rounded-lg border inline-flex items-center justify-center text-xs font-bold ${
                              idx === 0
                                ? "bg-amber-400 text-black border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.35)]"
                                : isTop4
                                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                                  : "bg-white/5 text-zinc-400 border-white/10"
                            }`}
                          >
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 font-bold text-white flex items-center gap-2.5">
                          <img
                            src={teamLogos[s.teamName]}
                            className="w-5 h-5 object-contain"
                            alt=""
                          />
                          <span>{s.teamName}</span>
                          {isUser && (
                            <span className="text-[9px] bg-amber-400 text-black px-1.5 py-0.2 rounded font-black tracking-wider shadow-[0_0_8px_rgba(251,191,36,0.4)]">
                              YOU
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2 text-center text-zinc-400 font-medium">{s.played}</td>
                        <td className="py-3 px-2 text-center text-emerald-400 font-bold">{s.won}</td>
                        <td className="py-3 px-2 text-center text-rose-400 font-medium">{s.lost}</td>
                        <td className="py-3 px-2 text-center font-black text-amber-300 text-sm tabular-nums">
                          {s.points}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono font-bold text-zinc-200 tabular-nums">
                          {s.nrr > 0 ? `+${s.nrr}` : s.nrr}
                        </td>
                      </tr>
                      {isLastTop4 && (
                        <tr>
                          <td colSpan={7} className="py-1 px-2 bg-emerald-500/15 border-y border-emerald-500/30">
                            <div className="flex items-center justify-center gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                                ▲ TOP 4 QUALIFICATION ZONE ▲
                              </span>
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
        <div className="space-y-5 text-left">
          {/* Orange & Purple Cap Top Banners */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Orange Cap */}
            <div className="liquid-glass-card p-5 flex items-center justify-between border border-amber-500/30 rounded-2xl bg-gradient-to-br from-amber-500/15 via-orange-500/5 to-transparent shadow-[0_0_25px_rgba(245,158,11,0.15)]">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shadow-[0_0_15px_rgba(251,191,36,0.3)] text-amber-300 shrink-0">
                  <Award className="w-7 h-7" />
                </div>
                <div>
                  <span className="bg-amber-400/20 border border-amber-400/30 text-amber-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 inline-block">
                    👑 Orange Cap (Most Runs)
                  </span>
                  <h3 className="text-base font-black text-white">
                    {orangeCapHolder ? orangeCapHolder.playerName : "Leader on deck..."}
                  </h3>
                  <p className="text-xs text-zinc-400 font-medium">
                    {orangeCapHolder ? `${orangeCapHolder.teamName} • ${orangeCapHolder.runs} Runs (${orangeCapHolder.strikeRate} SR)` : "Play matches to unlock"}
                  </p>
                </div>
              </div>
              {orangeCapHolder && (
                <div className="text-right font-black font-mono text-3xl text-amber-300 tabular-nums bg-white/5 px-3 py-1.5 rounded-xl border border-amber-400/30 shadow-[0_0_12px_rgba(251,191,36,0.2)]">
                  {orangeCapHolder.runs} <span className="text-[10px] font-bold uppercase block text-zinc-400">runs</span>
                </div>
              )}
            </div>

            {/* Purple Cap */}
            <div className="liquid-glass-card p-5 flex items-center justify-between border border-purple-500/30 rounded-2xl bg-gradient-to-br from-purple-500/15 via-indigo-500/5 to-transparent shadow-[0_0_25px_rgba(168,85,247,0.15)]">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center shadow-[0_0_15px_rgba(168,85,247,0.3)] text-purple-300 shrink-0">
                  <Shield className="w-7 h-7" />
                </div>
                <div>
                  <span className="bg-purple-500/20 border border-purple-400/30 text-purple-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 inline-block">
                    🎯 Purple Cap (Most Wickets)
                  </span>
                  <h3 className="text-base font-black text-white">
                    {purpleCapHolder ? purpleCapHolder.playerName : "Leader on deck..."}
                  </h3>
                  <p className="text-xs text-zinc-400 font-medium">
                    {purpleCapHolder ? `${purpleCapHolder.teamName} • ${purpleCapHolder.wickets} Wkts (${purpleCapHolder.economy} Econ)` : "Play matches to unlock"}
                  </p>
                </div>
              </div>
              {purpleCapHolder && (
                <div className="text-right font-black font-mono text-3xl text-purple-300 tabular-nums bg-white/5 px-3 py-1.5 rounded-xl border border-purple-400/30 shadow-[0_0_12px_rgba(168,85,247,0.2)]">
                  {purpleCapHolder.wickets} <span className="text-[10px] font-bold uppercase block text-zinc-400">wkts</span>
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard Tables */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Top Batters Table */}
            <div className="liquid-glass-card p-5 space-y-3 border border-white/10 rounded-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Top Run Scorers (Orange Cap Race)
                </h3>
                <span className="bg-amber-400/15 border border-amber-400/30 text-amber-300 px-2 py-0.5 rounded-full text-[10px] font-bold">Top 10</span>
              </div>
              <div className="overflow-x-auto border border-white/10 rounded-xl">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[10px] font-bold text-zinc-400 uppercase bg-white/5 border-b border-white/10">
                      <th className="py-2 px-2.5 text-left">Player</th>
                      <th className="py-2 px-1 text-center">Mat</th>
                      <th className="py-2 px-2 text-right">Runs</th>
                      <th className="py-2 px-1 text-right">HS</th>
                      <th className="py-2 px-1 text-right">SR</th>
                      <th className="py-2 px-2 text-right">6s</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {topRunScorers.length > 0 ? (
                      topRunScorers.map((p, idx) => (
                        <tr key={idx} className="hover:bg-white/5">
                          <td className="py-2 px-2.5 font-bold text-white">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-amber-400 font-bold w-3.5">{idx + 1}</span>
                              <span className="truncate max-w-[100px]">{p.playerName}</span>
                            </div>
                          </td>
                          <td className="py-2 px-1 text-center text-zinc-400 font-medium tabular-nums">{p.matches}</td>
                          <td className="py-2 px-2 text-right font-bold text-amber-300 tabular-nums">{p.runs}</td>
                          <td className="py-2 px-1 text-right text-zinc-400 tabular-nums">{p.highestScore}</td>
                          <td className="py-2 px-1 text-right text-zinc-400 tabular-nums">{p.strikeRate}</td>
                          <td className="py-2 px-2 text-right font-bold text-purple-400 tabular-nums">{p.sixes}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-zinc-500 text-xs italic font-medium">
                          No matches played yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Bowlers Table */}
            <div className="liquid-glass-card p-5 space-y-3 border border-white/10 rounded-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Top Wicket Takers (Purple Cap Race)
                </h3>
                <span className="bg-purple-500/15 border border-purple-400/30 text-purple-300 px-2 py-0.5 rounded-full text-[10px] font-bold">Top 10</span>
              </div>
              <div className="overflow-x-auto border border-white/10 rounded-xl">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[10px] font-bold text-zinc-400 uppercase bg-white/5 border-b border-white/10">
                      <th className="py-2 px-2.5 text-left">Player</th>
                      <th className="py-2 px-1 text-center">Mat</th>
                      <th className="py-2 px-2 text-right">Wkts</th>
                      <th className="py-2 px-1 text-right">Overs</th>
                      <th className="py-2 px-1 text-right">Best</th>
                      <th className="py-2 px-2 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {topWicketTakers.length > 0 ? (
                      topWicketTakers.map((p, idx) => (
                        <tr key={idx} className="hover:bg-white/5">
                          <td className="py-2 px-2.5 font-bold text-white">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-purple-400 font-bold w-3.5">{idx + 1}</span>
                              <span className="truncate max-w-[100px]">{p.playerName}</span>
                            </div>
                          </td>
                          <td className="py-2 px-1 text-center text-zinc-400 font-medium tabular-nums">{p.matches}</td>
                          <td className="py-2 px-2 text-right font-bold text-purple-300 tabular-nums">{p.wickets}</td>
                          <td className="py-2 px-1 text-right text-zinc-400 tabular-nums">{p.overs.toFixed(1)}</td>
                          <td className="py-2 px-1 text-right text-zinc-400 tabular-nums">{p.bestBowling}</td>
                          <td className="py-2 px-2 text-right font-bold text-emerald-400 tabular-nums">{p.economy}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-zinc-500 text-xs italic font-medium">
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
        <div className="liquid-glass-card p-6 sm:p-8 text-left space-y-5 border border-white/15 rounded-3xl shadow-2xl backdrop-blur-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h2 className="text-lg font-black text-white uppercase tracking-wide">
                2026 Playoffs Bracket & Road to Trophy
              </h2>
              <p className="text-xs text-zinc-400 font-medium">
                Qualifier 1, Eliminator, Qualifier 2 & Grand Final
              </p>
            </div>
            {playoffs?.champion && (
              <button
                onClick={onPlayNewTournament}
                className="btn-primary px-5 py-2.5 text-xs font-black uppercase tracking-widest flex items-center justify-center gap-1.5 rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Play New Tournament
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Qualifier 1 */}
            <div className="p-4 rounded-2xl liquid-glass-card border border-amber-400/30 bg-amber-400/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="bg-amber-400/20 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">
                  Qualifier 1 (#1 vs #2)
                </span>
                <span className="text-[10px] font-bold text-zinc-400">Ahmedabad</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.qualifier1?.homeTeam || standings[0]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-bold text-white">
                      {playoffs?.qualifier1?.homeTeam || standings[0]?.teamName || "Rank #1"}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold tabular-nums text-zinc-200">
                    {playoffs?.qualifier1?.homeScore ? `${playoffs.qualifier1.homeScore.runs}/${playoffs.qualifier1.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.qualifier1?.awayTeam || standings[1]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-bold text-white">
                      {playoffs?.qualifier1?.awayTeam || standings[1]?.teamName || "Rank #2"}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold tabular-nums text-zinc-200">
                    {playoffs?.qualifier1?.awayScore ? `${playoffs.qualifier1.awayScore.runs}/${playoffs.qualifier1.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.qualifier1?.resultSummary && (
                <p className="text-[11px] text-emerald-300 font-bold bg-emerald-500/15 p-2 rounded-xl border border-emerald-400/30">
                  ✓ {playoffs.qualifier1.resultSummary} (Advances to Final)
                </p>
              )}
            </div>

            {/* Eliminator */}
            <div className="p-4 rounded-2xl liquid-glass-card border border-rose-500/30 bg-rose-500/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">
                  Eliminator (#3 vs #4)
                </span>
                <span className="text-[10px] font-bold text-zinc-400">Chennai</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.eliminator?.homeTeam || standings[2]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-bold text-white">
                      {playoffs?.eliminator?.homeTeam || standings[2]?.teamName || "Team 3"}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold tabular-nums text-zinc-200">
                    {playoffs?.eliminator?.homeScore ? `${playoffs.eliminator.homeScore.runs}/${playoffs.eliminator.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.eliminator?.awayTeam || standings[3]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-bold text-white">
                      {playoffs?.eliminator?.awayTeam || standings[3]?.teamName || "Team 4"}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold tabular-nums text-zinc-200">
                    {playoffs?.eliminator?.awayScore ? `${playoffs.eliminator.awayScore.runs}/${playoffs.eliminator.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.eliminator?.resultSummary && (
                <p className="text-[11px] text-emerald-300 font-bold bg-emerald-500/15 p-2 rounded-xl border border-emerald-400/30">
                  ✓ {playoffs.eliminator.resultSummary} (Advances to Qualifier 2)
                </p>
              )}
            </div>

            {/* Qualifier 2 */}
            <div className="p-4 rounded-2xl liquid-glass-card border border-sky-400/30 bg-sky-400/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="bg-sky-400/20 text-sky-300 border border-sky-400/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">
                  Qualifier 2 (Q1 Loser vs Elim Winner)
                </span>
                <span className="text-[10px] font-bold text-zinc-400">Kolkata</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/10">
                  <span className="text-xs font-bold text-white">
                    {playoffs?.qualifier2?.homeTeam || "Q1 Runner-Up"}
                  </span>
                  <span className="text-xs font-mono font-bold tabular-nums text-zinc-200">
                    {playoffs?.qualifier2?.homeScore ? `${playoffs.qualifier2.homeScore.runs}/${playoffs.qualifier2.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/10">
                  <span className="text-xs font-bold text-white">
                    {playoffs?.qualifier2?.awayTeam || "Eliminator Winner"}
                  </span>
                  <span className="text-xs font-mono font-bold tabular-nums text-zinc-200">
                    {playoffs?.qualifier2?.awayScore ? `${playoffs.qualifier2.awayScore.runs}/${playoffs.qualifier2.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.qualifier2?.resultSummary && (
                <p className="text-[11px] text-emerald-300 font-bold bg-emerald-500/15 p-2 rounded-xl border border-emerald-400/30">
                  ✓ {playoffs.qualifier2.resultSummary} (Advances to Final)
                </p>
              )}
            </div>

            {/* Grand Final */}
            <div className="p-4 rounded-2xl liquid-glass-card liquid-shimmer border border-amber-400/40 bg-gradient-to-br from-amber-400/20 via-yellow-400/10 to-amber-500/20 shadow-[0_0_30px_rgba(251,191,36,0.2)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="bg-amber-400 text-black px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase flex items-center gap-1 shadow-[0_0_10px_rgba(251,191,36,0.4)]">
                  <Trophy className="w-3.5 h-3.5 fill-black" />
                  Grand Championship Final
                </span>
                <span className="text-[10px] font-bold text-zinc-400">Wankhede Stadium</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-xl bg-black/40 border border-white/10">
                  <span className="text-xs font-bold text-white">
                    {playoffs?.finalMatch?.homeTeam || "Q1 Winner"}
                  </span>
                  <span className="text-xs font-mono font-bold tabular-nums text-amber-300">
                    {playoffs?.finalMatch?.homeScore ? `${playoffs.finalMatch.homeScore.runs}/${playoffs.finalMatch.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-black/40 border border-white/10">
                  <span className="text-xs font-bold text-white">
                    {playoffs?.finalMatch?.awayTeam || "Q2 Winner"}
                  </span>
                  <span className="text-xs font-mono font-bold tabular-nums text-amber-300">
                    {playoffs?.finalMatch?.awayScore ? `${playoffs.finalMatch.awayScore.runs}/${playoffs.finalMatch.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.champion && (
                <div className="space-y-2 pt-1">
                  <div className="p-3 bg-gradient-to-r from-amber-400 to-yellow-400 text-black rounded-xl text-xs font-black text-center shadow-[0_0_20px_rgba(251,191,36,0.4)] uppercase tracking-wider">
                    🏆 {playoffs.champion} ARE THE 2026 CHAMPIONS!
                  </div>
                  <button
                    onClick={onPlayNewTournament}
                    className="w-full py-3 btn-primary text-xs uppercase font-black rounded-xl"
                  >
                    <RotateCcw className="w-4 h-4 mr-1 inline" /> Start New Tournament Season
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SQUAD & PLAYING XI */}
      {activeTab === "squad" && (
        <div className="liquid-glass-card p-6 text-left border border-white/15 rounded-3xl shadow-2xl backdrop-blur-2xl">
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
        <div className="liquid-glass-card p-6 text-left space-y-3 border border-white/15 rounded-3xl shadow-2xl backdrop-blur-2xl">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-black text-white uppercase tracking-wide">
              14-Match Season Schedule & Scorecards
            </h2>
            <span className="bg-amber-400/15 border border-amber-400/30 text-amber-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
              {fixtures.filter((f) => f.isPlayed).length} / {fixtures.length} Played
            </span>
          </div>

          <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {fixtures.map((m, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-2xl border text-xs transition-all ${
                  m.isPlayed
                    ? "liquid-glass-card border-white/10"
                    : idx === currentMatchIndex
                      ? "bg-amber-400/10 border-amber-400/40 shadow-[0_0_15px_rgba(251,191,36,0.15)]"
                      : "bg-white/[0.02] border-white/5"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase text-zinc-400">
                    Match {m.matchNumber} • {m.venue.split(",")[0]}
                  </span>
                  {m.isPlayed && (
                    <span className="text-[9px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                      Completed
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between font-bold text-white">
                  <div className="flex items-center gap-2">
                    <img src={teamLogos[m.homeTeam]} className="w-5 h-5 object-contain" alt="" />
                    <span>{m.homeTeam}</span>
                  </div>
                  <span className="tabular-nums font-mono">
                    {m.homeScore ? `${m.homeScore.runs}/${m.homeScore.wickets}` : "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between font-bold text-white mt-1">
                  <div className="flex items-center gap-2">
                    <img src={teamLogos[m.awayTeam]} className="w-5 h-5 object-contain" alt="" />
                    <span>{m.awayTeam}</span>
                  </div>
                  <span className="tabular-nums font-mono">
                    {m.awayScore ? `${m.awayScore.runs}/${m.awayScore.wickets}` : "-"}
                  </span>
                </div>

                {m.resultSummary && (
                  <div className="mt-2 pt-2 border-t border-white/10 text-[11px] text-zinc-300 flex items-center justify-between font-medium">
                    <span>{m.resultSummary}</span>
                    {m.potm && (
                      <span className="text-amber-300 bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 rounded-full font-bold text-[9px]">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4 overflow-y-auto py-8">
          <div className="liquid-glass-card liquid-shimmer p-6 sm:p-7 max-w-3xl w-full text-left space-y-4 shadow-2xl border border-white/20 rounded-3xl backdrop-blur-2xl">
            <div className="flex items-center justify-end">
              <button
                onClick={() => setShowLineupModal(false)}
                className="w-8 h-8 rounded-lg liquid-glass-interactive flex items-center justify-center text-xs font-bold text-zinc-400 hover:text-white transition cursor-pointer"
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
