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
    "bg-white/70 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] text-gray-900";

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Navigation Tabs */}
      <div className="flex p-1.5 rounded-2xl border border-black/[0.06] bg-black/[0.04] overflow-x-auto gap-1">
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
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
              activeTab === id
                ? "bg-white text-gray-900 shadow-md scale-[1.01]"
                : "text-gray-500 hover:text-gray-900"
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
            <div className={`${glass} rounded-3xl p-6 sm:p-8 shadow-xl text-left relative overflow-hidden space-y-6`}>
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  Upcoming Match {nextFixture.matchNumber} of 14
                </span>
                <span className="text-xs font-bold text-gray-500">
                  {nextFixture.venue}
                </span>
              </div>

              {/* Match Card Face-Off */}
              <div className="flex items-center justify-between gap-4 py-2">
                {/* Home */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-white border border-black/[0.08] flex items-center justify-center p-2 shadow-md shrink-0">
                    <img
                      src={teamLogos[nextFixture.homeTeam]}
                      className="w-full h-full object-contain"
                      alt=""
                    />
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 truncate">
                      {nextFixture.homeTeam}
                    </h3>
                    <span className="text-[10px] font-bold text-gray-400 uppercase">
                      {nextFixture.homeTeam === userTeam ? "Your Franchise (Home)" : "Home Team"}
                    </span>
                  </div>
                </div>

                <div className="text-center font-black text-xl text-amber-500 shrink-0">
                  VS
                </div>

                {/* Away */}
                <div className="flex items-center justify-end gap-3 min-w-0 text-right">
                  <div>
                    <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 truncate">
                      {nextFixture.awayTeam}
                    </h3>
                    <span className="text-[10px] font-bold text-gray-400 uppercase">
                      {nextFixture.awayTeam === userTeam ? "Your Franchise (Away)" : "Away Team"}
                    </span>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-white border border-black/[0.08] flex items-center justify-center p-2 shadow-md shrink-0">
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
                  className="flex-1 py-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-2xl font-bold text-xs uppercase tracking-wider text-center shadow-lg transition flex items-center justify-center gap-2 hover:scale-[1.01]"
                >
                  <Play className="w-4 h-4 fill-white" /> Take the Field (Simulate Ball-by-Ball)
                </button>
                <button
                  onClick={() => setShowLineupModal(true)}
                  className="px-6 py-4 bg-white hover:bg-gray-50 border border-black/[0.08] text-gray-700 font-bold text-xs uppercase tracking-wider rounded-2xl transition shadow-sm"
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
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-200 shrink-0 text-white">
                    <Trophy className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-600 block">
                      Season Finished
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-gray-900">
                      14 League Matches Completed!
                    </h2>
                    <p className="text-xs text-gray-500 font-medium">
                      Outcome: <strong className="text-gray-900">{seasonSummary.outcomeBadge}</strong>
                    </p>
                  </div>
                </div>

                {/* Primary Action: Play a New Tournament */}
                <button
                  onClick={onPlayNewTournament}
                  className="px-6 py-3.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg hover:shadow-xl transition flex items-center justify-center gap-2 hover:scale-[1.02] shrink-0"
                >
                  <RotateCcw className="w-4 h-4" /> Play a New Tournament
                </button>
              </div>

              {/* Season Key Highlights Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] shadow-sm">
                  <span className="text-[9px] font-bold uppercase text-gray-400 block mb-0.5">
                    Record (P / W / L)
                  </span>
                  <div className="text-base font-black text-gray-900">
                    {seasonSummary.matchesPlayed} Mat • {seasonSummary.matchesWon}W - {seasonSummary.matchesLost}L
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600">
                    {seasonSummary.winRate}% Win Rate
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] shadow-sm">
                  <span className="text-[9px] font-bold uppercase text-gray-400 block mb-0.5">
                    Highest Team Total
                  </span>
                  <div className="text-sm font-black text-gray-900 truncate">
                    {seasonSummary.highestTeamScore}
                  </div>
                  <span className="text-[10px] font-bold text-amber-600">
                    Season Record
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] shadow-sm">
                  <span className="text-[9px] font-bold uppercase text-gray-400 block mb-0.5">
                    Top Run Scorer
                  </span>
                  <div className="text-sm font-black text-orange-600 truncate">
                    {seasonSummary.topRunScorer}
                  </div>
                  <span className="text-[10px] text-gray-400 font-semibold">
                    Franchise Batting Leader
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-black/[0.06] shadow-sm">
                  <span className="text-[9px] font-bold uppercase text-gray-400 block mb-0.5">
                    Top Wicket Taker
                  </span>
                  <div className="text-sm font-black text-purple-600 truncate">
                    {seasonSummary.topWicketTaker}
                  </div>
                  <span className="text-[10px] text-gray-400 font-semibold">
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
                  className="flex-1 py-3.5 bg-white hover:bg-gray-50 border border-black/[0.08] text-gray-800 rounded-2xl font-bold text-xs uppercase tracking-wider text-center shadow-sm transition flex items-center justify-center gap-2"
                >
                  <BarChart2 className="w-4 h-4 text-orange-500" /> Full Season Stats & Caps
                </button>
              </div>
            </div>
          )}

          {/* Quick Sim All Remaining Season Button */}
          {!isLeagueCompleted && (
            <div className={`${glass} rounded-2xl p-4 flex items-center justify-between text-left`}>
              <div>
                <h4 className="text-xs font-bold text-gray-900">
                  Fast Sim Season & Playoffs in 1-Click
                </h4>
                <p className="text-[10px] text-gray-400">
                  Simulates all remaining 14 league games for all 10 teams + Qualifier 1, Eliminator, Qualifier 2, and the Grand Final.
                </p>
              </div>
              <button
                onClick={onSimulateRemainingSeason}
                className="px-4 py-2 bg-gray-900 text-white rounded-xl text-xs font-bold hover:bg-gray-800 transition shrink-0"
              >
                Fast Sim Season
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: POINTS TABLE */}
      {activeTab === "table" && (
        <div className={`${glass} rounded-3xl p-6 shadow-xl text-left space-y-4`}>
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
            <h2 className="text-lg font-bold text-gray-900">
              2026 Championship Points Table
            </h2>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
              Top 4 Advance to Playoffs
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] font-bold text-gray-400 uppercase border-b border-black/[0.06]">
                  <th className="py-2 text-left">Pos</th>
                  <th className="py-2 text-left">Franchise</th>
                  <th className="py-2 text-center">P</th>
                  <th className="py-2 text-center">W</th>
                  <th className="py-2 text-center">L</th>
                  <th className="py-2 text-center">Pts</th>
                  <th className="py-2 text-right">NRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04]">
                {standings.map((s, idx) => {
                  const isTop4 = idx < 4;
                  const isUser = s.teamName === userTeam;
                  return (
                    <tr
                      key={s.teamName}
                      className={`${
                        isUser ? "bg-amber-500/10 font-bold" : isTop4 ? "bg-emerald-500/[0.02]" : ""
                      } hover:bg-black/[0.02]`}
                    >
                      <td className="py-3 font-black text-gray-400 pl-2">
                        {idx + 1}
                      </td>
                      <td className="py-3 font-bold text-gray-900 flex items-center gap-2">
                        <img
                          src={teamLogos[s.teamName]}
                          className="w-5 h-5 object-contain"
                          alt=""
                        />
                        <span>{s.teamName}</span>
                        {isUser && (
                          <span className="text-[9px] bg-amber-500 text-white px-1.5 py-0.5 rounded font-black">
                            YOU
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-center text-gray-600 font-semibold">{s.played}</td>
                      <td className="py-3 text-center text-emerald-600 font-bold">{s.won}</td>
                      <td className="py-3 text-center text-red-500 font-semibold">{s.lost}</td>
                      <td className="py-3 text-center font-black text-gray-900 text-sm tabular-nums">
                        {s.points}
                      </td>
                      <td className="py-3 text-right font-medium text-gray-600 tabular-nums pr-2">
                        {s.nrr > 0 ? `+${s.nrr}` : s.nrr}
                      </td>
                    </tr>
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
            <div className="p-5 rounded-3xl bg-gradient-to-br from-orange-500/15 via-amber-500/10 to-orange-500/5 border-2 border-orange-400 shadow-md flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-orange-500 flex items-center justify-center text-2xl shadow-md text-white">
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-orange-700 block">
                    Orange Cap Leader (Most Runs)
                  </span>
                  <h3 className="text-base font-extrabold text-gray-900">
                    {orangeCapHolder ? orangeCapHolder.playerName : "Leader on deck..."}
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    {orangeCapHolder ? `${orangeCapHolder.teamName} • ${orangeCapHolder.runs} Runs (${orangeCapHolder.strikeRate} SR)` : "Play matches to unlock"}
                  </p>
                </div>
              </div>
              {orangeCapHolder && (
                <div className="text-right font-black text-2xl text-orange-600 tabular-nums">
                  {orangeCapHolder.runs} <span className="text-xs font-bold text-gray-400 block">runs</span>
                </div>
              )}
            </div>

            {/* Purple Cap */}
            <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-500/15 via-indigo-500/10 to-purple-500/5 border-2 border-purple-400 shadow-md flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-purple-600 flex items-center justify-center text-2xl shadow-md text-white">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 block">
                    Purple Cap Leader (Most Wickets)
                  </span>
                  <h3 className="text-base font-extrabold text-gray-900">
                    {purpleCapHolder ? purpleCapHolder.playerName : "Leader on deck..."}
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    {purpleCapHolder ? `${purpleCapHolder.teamName} • ${purpleCapHolder.wickets} Wkts (${purpleCapHolder.economy} Econ)` : "Play matches to unlock"}
                  </p>
                </div>
              </div>
              {purpleCapHolder && (
                <div className="text-right font-black text-2xl text-purple-600 tabular-nums">
                  {purpleCapHolder.wickets} <span className="text-xs font-bold text-gray-400 block">wkts</span>
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard Tables (Batting & Bowling) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Top Batters Table */}
            <div className={`${glass} rounded-3xl p-5 shadow-xl space-y-3`}>
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-2">
                <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                  <span className="text-orange-500 font-black">RUNS</span> Top Run Scorers (Orange Cap Race)
                </h3>
                <span className="text-[10px] font-bold text-gray-400">Top 10</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[9px] font-bold text-gray-400 uppercase border-b border-black/[0.04]">
                      <th className="py-1.5 text-left">Player</th>
                      <th className="py-1.5 text-center">Mat</th>
                      <th className="py-1.5 text-right">Runs</th>
                      <th className="py-1.5 text-right">HS</th>
                      <th className="py-1.5 text-right">SR</th>
                      <th className="py-1.5 text-right">6s</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.03]">
                    {topRunScorers.length > 0 ? (
                      topRunScorers.map((p, idx) => (
                        <tr key={idx} className="hover:bg-black/[0.02]">
                          <td className="py-2 font-bold text-gray-900">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-gray-400 w-3.5">{idx + 1}</span>
                              <span className="truncate max-w-[100px]">{p.playerName}</span>
                            </div>
                          </td>
                          <td className="py-2 text-center text-gray-500 tabular-nums">{p.matches}</td>
                          <td className="py-2 text-right font-black text-orange-600 tabular-nums">{p.runs}</td>
                          <td className="py-2 text-right text-gray-600 tabular-nums">{p.highestScore}</td>
                          <td className="py-2 text-right text-gray-600 tabular-nums">{p.strikeRate}</td>
                          <td className="py-2 text-right font-bold text-purple-600 tabular-nums">{p.sixes}</td>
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
            <div className={`${glass} rounded-3xl p-5 shadow-xl space-y-3`}>
              <div className="flex items-center justify-between border-b border-black/[0.06] pb-2">
                <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
                  <span className="text-purple-600 font-black">WKTS</span> Top Wicket Takers (Purple Cap Race)
                </h3>
                <span className="text-[10px] font-bold text-gray-400">Top 10</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[9px] font-bold text-gray-400 uppercase border-b border-black/[0.04]">
                      <th className="py-1.5 text-left">Player</th>
                      <th className="py-1.5 text-center">Mat</th>
                      <th className="py-1.5 text-right">Wkts</th>
                      <th className="py-1.5 text-right">Overs</th>
                      <th className="py-1.5 text-right">Best</th>
                      <th className="py-1.5 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.03]">
                    {topWicketTakers.length > 0 ? (
                      topWicketTakers.map((p, idx) => (
                        <tr key={idx} className="hover:bg-black/[0.02]">
                          <td className="py-2 font-bold text-gray-900">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-gray-400 w-3.5">{idx + 1}</span>
                              <span className="truncate max-w-[100px]">{p.playerName}</span>
                            </div>
                          </td>
                          <td className="py-2 text-center text-gray-500 tabular-nums">{p.matches}</td>
                          <td className="py-2 text-right font-black text-purple-600 tabular-nums">{p.wickets}</td>
                          <td className="py-2 text-right text-gray-600 tabular-nums">{p.overs.toFixed(1)}</td>
                          <td className="py-2 text-right text-gray-600 tabular-nums">{p.bestBowling}</td>
                          <td className="py-2 text-right font-bold text-emerald-600 tabular-nums">{p.economy}</td>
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
        <div className={`${glass} rounded-3xl p-6 shadow-xl text-left space-y-5`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
            <div>
              <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
                2026 Playoffs Bracket & Road to Trophy
              </h2>
              <p className="text-xs text-gray-400 font-semibold">
                Qualifier 1, Eliminator, Qualifier 2 & Grand Final
              </p>
            </div>
            {playoffs?.champion && (
              <button
                onClick={onPlayNewTournament}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl font-bold text-xs uppercase tracking-wider shadow-md transition flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Play New Tournament
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Qualifier 1 */}
            <div className="p-4 rounded-2xl bg-white border border-black/[0.08] shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-amber-600">
                  Qualifier 1 (#1 vs #2)
                </span>
                <span className="text-[9px] text-gray-400">Ahmedabad</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-xl bg-black/[0.02]">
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
                  <span className="text-xs font-black tabular-nums">
                    {playoffs?.qualifier1?.homeScore ? `${playoffs.qualifier1.homeScore.runs}/${playoffs.qualifier1.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-black/[0.02]">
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
                  <span className="text-xs font-black tabular-nums">
                    {playoffs?.qualifier1?.awayScore ? `${playoffs.qualifier1.awayScore.runs}/${playoffs.qualifier1.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.qualifier1?.resultSummary && (
                <p className="text-[11px] text-emerald-600 font-bold pt-1">
                  ✓ {playoffs.qualifier1.resultSummary} (Advances to Final)
                </p>
              )}
            </div>

            {/* Eliminator */}
            <div className="p-4 rounded-2xl bg-white border border-black/[0.08] shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-red-600">
                  Eliminator (#3 vs #4)
                </span>
                <span className="text-[9px] text-gray-400">Chennai</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-xl bg-black/[0.02]">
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
                  <span className="text-xs font-black tabular-nums">
                    {playoffs?.eliminator?.homeScore ? `${playoffs.eliminator.homeScore.runs}/${playoffs.eliminator.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-black/[0.02]">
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
                  <span className="text-xs font-black tabular-nums">
                    {playoffs?.eliminator?.awayScore ? `${playoffs.eliminator.awayScore.runs}/${playoffs.eliminator.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.eliminator?.resultSummary && (
                <p className="text-[11px] text-emerald-600 font-bold pt-1">
                  ✓ {playoffs.eliminator.resultSummary} (Advances to Qualifier 2)
                </p>
              )}
            </div>

            {/* Qualifier 2 */}
            <div className="p-4 rounded-2xl bg-white border border-black/[0.08] shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-blue-600">
                  Qualifier 2 (Q1 Loser vs Elim Winner)
                </span>
                <span className="text-[9px] text-gray-400">Kolkata</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-xl bg-black/[0.02]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.qualifier2?.homeTeam || "Q1 Runner-Up"}
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums">
                    {playoffs?.qualifier2?.homeScore ? `${playoffs.qualifier2.homeScore.runs}/${playoffs.qualifier2.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-xl bg-black/[0.02]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.qualifier2?.awayTeam || "Eliminator Winner"}
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums">
                    {playoffs?.qualifier2?.awayScore ? `${playoffs.qualifier2.awayScore.runs}/${playoffs.qualifier2.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.qualifier2?.resultSummary && (
                <p className="text-[11px] text-emerald-600 font-bold pt-1">
                  ✓ {playoffs.qualifier2.resultSummary} (Advances to Final)
                </p>
              )}
            </div>

            {/* Grand Final */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-amber-500/15 border-2 border-amber-400 shadow-md space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-amber-700 flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  Grand Championship Final
                </span>
                <span className="text-[9px] text-amber-700 font-bold">Wankhede Stadium</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-white shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.finalMatch?.homeTeam || "Q1 Winner"}
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums">
                    {playoffs?.finalMatch?.homeScore ? `${playoffs.finalMatch.homeScore.runs}/${playoffs.finalMatch.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-white shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">
                      {playoffs?.finalMatch?.awayTeam || "Q2 Winner"}
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums">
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
        <div className={`${glass} rounded-3xl p-6 shadow-xl text-left space-y-4`}>
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Playing XI & Impact Player Options
              </h2>
              <p className="text-xs text-gray-500">
                11 Starting Lineup + 4 Designated Impact Subs.
              </p>
            </div>
            <button
              onClick={() => setShowLineupModal(true)}
              className="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-xl hover:bg-gray-800 transition"
            >
              Reorder Lineup
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {userPlayingXI.map((player, idx) => (
              <div
                key={idx}
                className="p-3 rounded-2xl bg-white border border-black/[0.08] shadow-sm"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] font-black uppercase tracking-wider text-amber-600">
                    #{idx + 1} Starter
                  </span>
                  <span className="text-[10px] font-bold text-gray-700">
                    ★{player.rating}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-gray-900 truncate">
                  {player.name}
                </h4>
                <span className="text-[10px] text-gray-400">{player.role}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-black/[0.06]">
            <h3 className="text-xs font-black uppercase tracking-wider text-purple-700 mb-2">
              4 Designated Impact Player Options:
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {userImpactSubs.map((sub, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-xs text-left"
                >
                  <span className="text-[9px] font-bold text-purple-600 block">
                    Impact Sub #{idx + 1}
                  </span>
                  <div className="font-bold text-gray-900 truncate">{sub.name}</div>
                  <span className="text-[10px] text-gray-500">{sub.role}</span>
                </div>
              ))}
            </div>
          </div>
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
                className={`p-4 rounded-2xl border text-xs ${
                  m.isPlayed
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
          <div className={`${glass} rounded-3xl p-6 sm:p-7 max-w-2xl w-full text-left space-y-4 shadow-2xl animate-in fade-in zoom-in-95`}>
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <div>
                <h3 className="text-lg font-black text-gray-900">
                  Select Playing XI & 4 Impact Substitutes
                </h3>
                <p className="text-xs text-gray-500">
                  Click on any player to reorder batting order or swap starters with impact subs.
                </p>
              </div>
              <button
                onClick={() => setShowLineupModal(false)}
                className="w-7 h-7 rounded-full bg-black/[0.05] flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Starting XI Section */}
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-amber-600 block mb-2">
                Starting XI ({tempXI.length} Players):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
                {tempXI.map((p, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-xl bg-white border border-black/[0.06] flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <span className="text-[10px] text-gray-400 font-bold mr-1">#{i + 1}</span>
                      <span className="font-bold text-gray-900 truncate">{p.name}</span>
                      <span className="text-[9px] text-gray-400 block">{p.role}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {i > 0 && (
                        <button
                          onClick={() => handleSwapSquadPlayer(i, i - 1, true)}
                          className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center text-[10px] font-bold"
                        >
                          ▲
                        </button>
                      )}
                      {i < tempXI.length - 1 && (
                        <button
                          onClick={() => handleSwapSquadPlayer(i, i + 1, true)}
                          className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center text-[10px] font-bold"
                        >
                          ▼
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Impact Subs Section */}
            <div className="pt-2 border-t border-black/[0.06]">
              <span className="text-xs font-black uppercase tracking-wider text-purple-600 block mb-2">
                4 Designated Impact Substitutes:
              </span>
              <div className="grid grid-cols-2 gap-2">
                {tempSubs.map((sub, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-xl bg-purple-50 border border-purple-200 text-xs"
                  >
                    <span className="text-[9px] font-bold text-purple-600 block">Sub #{i + 1}</span>
                    <div className="font-bold text-gray-900 truncate">{sub.name}</div>
                    <span className="text-[10px] text-gray-500">{sub.role}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={handleSaveLineup}
              className="w-full py-3.5 bg-gray-900 text-white rounded-2xl font-bold text-xs uppercase tracking-wider shadow-lg hover:bg-gray-800 transition"
            >
              Save Lineup & Subs
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
