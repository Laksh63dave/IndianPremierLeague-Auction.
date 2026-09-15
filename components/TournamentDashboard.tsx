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
    <div className="w-full max-w-5xl mx-auto space-y-5 font-sans">
      {/* Navigation Tabs */}
      <div className="flex p-1.5 rounded-xl border-2 border-black bg-white shadow-[3px_3px_0px_#000] overflow-x-auto gap-1">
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
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 whitespace-nowrap transition-all shrink-0 sm:shrink ${
              activeTab === id
                ? "bg-yellow-300 text-black border-2 border-black shadow-[2px_2px_0px_#000]"
                : "text-zinc-700 hover:text-black hover:bg-zinc-100 border-2 border-transparent"
            }`}
          >
            <Icon className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: MATCH CENTER & NEXT FIXTURE */}
      {activeTab === "hub" && (
        <div className="space-y-5">
          {!isLeagueCompleted && nextFixture ? (
            <div className="nb-card p-5 sm:p-7 text-left space-y-5 border-3 border-black shadow-[6px_6px_0px_#000] bg-white">
              <div className="flex items-center justify-between border-b-2 border-black pb-3">
                <span className="nb-badge nb-badge-yellow flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-black" />
                  Upcoming Match {nextFixture.matchNumber} of 14
                </span>
                <span className="text-xs font-black text-zinc-700 bg-zinc-100 border border-black px-2 py-0.5 rounded">
                  {nextFixture.venue}
                </span>
              </div>

              {/* Match Card Face-Off */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
                {/* Home */}
                <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto justify-start">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-zinc-100 border-2 border-black flex items-center justify-center p-2 shadow-[2px_2px_0px_#000] shrink-0">
                    <img
                      src={teamLogos[nextFixture.homeTeam]}
                      className="w-full h-full object-contain"
                      alt=""
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-black truncate tracking-tight">
                      {nextFixture.homeTeam}
                    </h3>
                    <span className="text-[10px] font-bold text-zinc-500 uppercase block">
                      {nextFixture.homeTeam === userTeam ? "Your Franchise (Home)" : "Home Team"}
                    </span>
                  </div>
                </div>

                <div className="text-center font-black text-xl sm:text-2xl bg-yellow-300 border-2 border-black px-3 py-1 rounded-lg shadow-[2px_2px_0px_#000] shrink-0 italic tracking-widest my-1 sm:my-0">
                  VS
                </div>

                {/* Away */}
                <div className="flex items-center justify-start sm:justify-end gap-3 min-w-0 w-full sm:w-auto text-left sm:text-right flex-row-reverse sm:flex-row">
                  <div className="min-w-0">
                    <h3 className="text-lg sm:text-2xl font-black text-black truncate tracking-tight">
                      {nextFixture.awayTeam}
                    </h3>
                    <span className="text-[10px] font-bold text-zinc-500 uppercase block">
                      {nextFixture.awayTeam === userTeam ? "Your Franchise (Away)" : "Away Team"}
                    </span>
                  </div>
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-zinc-100 border-2 border-black flex items-center justify-center p-2 shadow-[2px_2px_0px_#000] shrink-0">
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
                  className="flex-1 py-4 nb-btn nb-btn-primary text-xs uppercase tracking-widest text-center shadow-[4px_4px_0px_#000] flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-black stroke-[2.5]" /> Take the Field (Simulate Ball-by-Ball)
                </button>
                <button
                  onClick={() => setShowLineupModal(true)}
                  className="px-6 py-4 nb-btn nb-btn-white text-xs uppercase tracking-wider"
                >
                  Manage Lineup (11 + 4 Subs)
                </button>
              </div>
            </div>
          ) : (
            /* Season Completed */
            <div className="nb-card p-6 sm:p-8 text-left space-y-6 border-3 border-black shadow-[6px_6px_0px_#000] bg-white">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-black pb-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-xl bg-yellow-300 border-2 border-black flex items-center justify-center shadow-[2.5px_2.5px_0px_#000] shrink-0 text-black">
                    <Trophy className="w-7 h-7 stroke-[2.5]" />
                  </div>
                  <div>
                    <span className="nb-badge nb-badge-yellow mb-1 inline-block">
                      Season Finished
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-black tracking-tight">
                      14 League Matches Completed!
                    </h2>
                    <p className="text-xs text-zinc-700 font-bold">
                      Outcome: <strong className="text-black bg-yellow-200 border border-black px-1.5 py-0.2 rounded">{seasonSummary.outcomeBadge}</strong>
                    </p>
                  </div>
                </div>

                <button
                  onClick={onPlayNewTournament}
                  className="px-6 py-3.5 nb-btn nb-btn-primary text-xs uppercase tracking-widest flex items-center justify-center gap-2 shrink-0"
                >
                  <RotateCcw className="w-4 h-4 stroke-[2.5]" /> Play a New Tournament
                </button>
              </div>

              {/* Season Key Highlights Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-zinc-50 border-2 border-black shadow-[2px_2px_0px_#000]">
                  <span className="text-[9px] font-black uppercase text-zinc-500 block mb-0.5">
                    Record (P / W / L)
                  </span>
                  <div className="text-sm font-black text-black">
                    {seasonSummary.matchesPlayed}M • {seasonSummary.matchesWon}W-{seasonSummary.matchesLost}L
                  </div>
                  <span className="text-[10px] font-black text-emerald-700">
                    {seasonSummary.winRate}% Win Rate
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-50 border-2 border-black shadow-[2px_2px_0px_#000]">
                  <span className="text-[9px] font-black uppercase text-zinc-500 block mb-0.5">
                    Highest Team Total
                  </span>
                  <div className="text-sm font-black text-black truncate">
                    {seasonSummary.highestTeamScore}
                  </div>
                  <span className="text-[10px] font-bold text-amber-700">
                    Season Record
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-50 border-2 border-black shadow-[2px_2px_0px_#000]">
                  <span className="text-[9px] font-black uppercase text-zinc-500 block mb-0.5">
                    Top Run Scorer
                  </span>
                  <div className="text-sm font-black text-black truncate">
                    {seasonSummary.topRunScorer}
                  </div>
                  <span className="text-[10px] text-zinc-600 font-semibold">
                    Franchise Batting Leader
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-50 border-2 border-black shadow-[2px_2px_0px_#000]">
                  <span className="text-[9px] font-black uppercase text-zinc-500 block mb-0.5">
                    Top Wicket Taker
                  </span>
                  <div className="text-sm font-black text-black truncate">
                    {seasonSummary.topWicketTaker}
                  </div>
                  <span className="text-[10px] text-zinc-600 font-semibold">
                    Franchise Bowling Leader
                  </span>
                </div>
              </div>

              {/* Navigation Options */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => setActiveTab("playoffs")}
                  className="flex-1 py-3.5 nb-btn nb-btn-black text-xs uppercase tracking-wider text-center flex items-center justify-center gap-2"
                >
                  <Crown className="w-4 h-4 text-yellow-300 stroke-[2.5]" /> View Playoffs Bracket
                </button>
                <button
                  onClick={() => setActiveTab("stats")}
                  className="flex-1 py-3.5 nb-btn nb-btn-white text-xs uppercase tracking-wider text-center flex items-center justify-center gap-2"
                >
                  <BarChart2 className="w-4 h-4 stroke-[2.5]" /> Full Season Stats & Caps
                </button>
              </div>
            </div>
          )}

          {/* Quick Sim All Remaining Season Button */}
          {!isLeagueCompleted && (
            <div className="nb-card p-4 flex items-center justify-between text-left border-2 border-black shadow-[3px_3px_0px_#000] bg-zinc-100">
              <div>
                <h4 className="text-xs font-black text-black uppercase tracking-wider">
                  Fast Sim Season & Playoffs in 1-Click
                </h4>
                <p className="text-[11px] text-zinc-600 font-semibold mt-0.5">
                  Simulates all remaining 14 league games for all 10 teams + Qualifier 1, Eliminator, Qualifier 2, and Final.
                </p>
              </div>
              <button
                onClick={onSimulateRemainingSeason}
                className="px-4 py-2.5 nb-btn nb-btn-white text-xs uppercase tracking-wider shrink-0 ml-3"
              >
                Fast Sim Season
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: POINTS TABLE / STANDINGS */}
      {activeTab === "table" && (
        <div className="nb-card p-6 text-left space-y-4 border-3 border-black shadow-[6px_6px_0px_#000] bg-white">
          <div className="flex items-center justify-between border-b-2 border-black pb-3">
            <h2 className="text-base font-black text-black flex items-center gap-2 uppercase tracking-wide">
              <TrendingUp className="w-5 h-5 stroke-[2.5]" />
              Tournament Standings & Qualification Zone
            </h2>
            <span className="nb-badge nb-badge-emerald">
              Top 4 Advance to Playoffs
            </span>
          </div>

          <div className="overflow-x-auto border-2 border-black rounded-xl">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[11px] font-black text-black uppercase bg-zinc-100 border-b-2 border-black">
                  <th className="py-2.5 px-3 text-left">Pos</th>
                  <th className="py-2.5 px-3 text-left">Franchise</th>
                  <th className="py-2.5 px-2 text-center">P</th>
                  <th className="py-2.5 px-2 text-center">W</th>
                  <th className="py-2.5 px-2 text-center">L</th>
                  <th className="py-2.5 px-2 text-center">Pts</th>
                  <th className="py-2.5 px-3 text-right">NRR</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-zinc-200">
                {standings.map((s, idx) => {
                  const isTop4 = idx < 4;
                  const isUser = s.teamName === userTeam;
                  const isLastTop4 = idx === 3;
                  return (
                    <React.Fragment key={s.teamName}>
                      <tr
                        className={`${
                          isUser
                            ? "bg-yellow-100 font-extrabold"
                            : isTop4
                              ? "bg-emerald-50/50"
                              : "bg-white"
                        } hover:bg-yellow-50`}
                      >
                        <td className="py-2.5 px-3 font-black text-black">
                          <span
                            className={`w-6 h-6 rounded border border-black inline-flex items-center justify-center text-xs font-black ${
                              idx === 0
                                ? "bg-yellow-300 text-black shadow-[1px_1px_0px_#000]"
                                : isTop4
                                  ? "bg-emerald-200 text-black"
                                  : "bg-zinc-100 text-zinc-700"
                            }`}
                          >
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-black text-black flex items-center gap-2">
                          <img
                            src={teamLogos[s.teamName]}
                            className="w-5 h-5 object-contain"
                            alt=""
                          />
                          <span>{s.teamName}</span>
                          {isUser && (
                            <span className="text-[9px] bg-black text-white px-1.5 py-0.2 rounded font-black border border-black">
                              YOU
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center text-zinc-700 font-bold">{s.played}</td>
                        <td className="py-2.5 px-2 text-center text-emerald-800 font-black">{s.won}</td>
                        <td className="py-2.5 px-2 text-center text-red-700 font-bold">{s.lost}</td>
                        <td className="py-2.5 px-2 text-center font-black text-black text-sm tabular-nums">
                          {s.points}
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-black tabular-nums font-mono">
                          {s.nrr > 0 ? `+${s.nrr}` : s.nrr}
                        </td>
                      </tr>
                      {isLastTop4 && (
                        <tr>
                          <td colSpan={7} className="py-1 px-2 bg-emerald-100 border-y-2 border-black">
                            <div className="flex items-center justify-center gap-2">
                              <span className="text-[10px] font-black uppercase tracking-wider text-black">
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
            <div className="nb-card nb-card-orange p-5 flex items-center justify-between border-3 border-black shadow-[4px_4px_0px_#000]">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-yellow-400 border-2 border-black flex items-center justify-center text-2xl shadow-[2px_2px_0px_#000] text-black shrink-0">
                  <Award className="w-7 h-7 stroke-[2.5]" />
                </div>
                <div>
                  <span className="nb-badge nb-badge-yellow mb-1 inline-block">
                    👑 Orange Cap (Most Runs)
                  </span>
                  <h3 className="text-base font-black text-black">
                    {orangeCapHolder ? orangeCapHolder.playerName : "Leader on deck..."}
                  </h3>
                  <p className="text-xs text-zinc-800 font-bold">
                    {orangeCapHolder ? `${orangeCapHolder.teamName} • ${orangeCapHolder.runs} Runs (${orangeCapHolder.strikeRate} SR)` : "Play matches to unlock"}
                  </p>
                </div>
              </div>
              {orangeCapHolder && (
                <div className="text-right font-black text-3xl text-black tabular-nums bg-white px-3 py-1 rounded-lg border-2 border-black shadow-[2px_2px_0px_#000]">
                  {orangeCapHolder.runs} <span className="text-[10px] font-black uppercase block">runs</span>
                </div>
              )}
            </div>

            {/* Purple Cap */}
            <div className="nb-card nb-card-purple p-5 flex items-center justify-between border-3 border-black shadow-[4px_4px_0px_#000]">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-purple-400 border-2 border-black flex items-center justify-center text-2xl shadow-[2px_2px_0px_#000] text-black shrink-0">
                  <Shield className="w-7 h-7 stroke-[2.5]" />
                </div>
                <div>
                  <span className="nb-badge nb-badge-purple mb-1 inline-block">
                    🎯 Purple Cap (Most Wickets)
                  </span>
                  <h3 className="text-base font-black text-black">
                    {purpleCapHolder ? purpleCapHolder.playerName : "Leader on deck..."}
                  </h3>
                  <p className="text-xs text-zinc-800 font-bold">
                    {purpleCapHolder ? `${purpleCapHolder.teamName} • ${purpleCapHolder.wickets} Wkts (${purpleCapHolder.economy} Econ)` : "Play matches to unlock"}
                  </p>
                </div>
              </div>
              {purpleCapHolder && (
                <div className="text-right font-black text-3xl text-black tabular-nums bg-white px-3 py-1 rounded-lg border-2 border-black shadow-[2px_2px_0px_#000]">
                  {purpleCapHolder.wickets} <span className="text-[10px] font-black uppercase block">wkts</span>
                </div>
              )}
            </div>
          </div>

          {/* Leaderboard Tables */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Top Batters Table */}
            <div className="nb-card p-5 space-y-3 border-2.5 border-black shadow-[4px_4px_0px_#000] bg-white">
              <div className="flex items-center justify-between border-b-2 border-black pb-2">
                <h3 className="text-xs font-black text-black uppercase tracking-wider">
                  Top Run Scorers (Orange Cap Race)
                </h3>
                <span className="nb-badge nb-badge-yellow">Top 10</span>
              </div>
              <div className="overflow-x-auto border-2 border-black rounded-lg">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[10px] font-black text-black uppercase bg-zinc-100 border-b-2 border-black">
                      <th className="py-1.5 px-2 text-left">Player</th>
                      <th className="py-1.5 px-1 text-center">Mat</th>
                      <th className="py-1.5 px-2 text-right">Runs</th>
                      <th className="py-1.5 px-1 text-right">HS</th>
                      <th className="py-1.5 px-1 text-right">SR</th>
                      <th className="py-1.5 px-2 text-right">6s</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {topRunScorers.length > 0 ? (
                      topRunScorers.map((p, idx) => (
                        <tr key={idx} className="hover:bg-yellow-50">
                          <td className="py-2 px-2 font-black text-black">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-amber-700 font-black w-3.5">{idx + 1}</span>
                              <span className="truncate max-w-[100px]">{p.playerName}</span>
                            </div>
                          </td>
                          <td className="py-2 px-1 text-center text-zinc-700 font-bold tabular-nums">{p.matches}</td>
                          <td className="py-2 px-2 text-right font-black text-black tabular-nums">{p.runs}</td>
                          <td className="py-2 px-1 text-right text-zinc-700 font-semibold tabular-nums">{p.highestScore}</td>
                          <td className="py-2 px-1 text-right text-zinc-700 font-semibold tabular-nums">{p.strikeRate}</td>
                          <td className="py-2 px-2 text-right font-black text-purple-800 tabular-nums">{p.sixes}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-zinc-400 text-xs italic font-bold">
                          No matches played yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top Bowlers Table */}
            <div className="nb-card p-5 space-y-3 border-2.5 border-black shadow-[4px_4px_0px_#000] bg-white">
              <div className="flex items-center justify-between border-b-2 border-black pb-2">
                <h3 className="text-xs font-black text-black uppercase tracking-wider">
                  Top Wicket Takers (Purple Cap Race)
                </h3>
                <span className="nb-badge nb-badge-purple">Top 10</span>
              </div>
              <div className="overflow-x-auto border-2 border-black rounded-lg">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-[10px] font-black text-black uppercase bg-zinc-100 border-b-2 border-black">
                      <th className="py-1.5 px-2 text-left">Player</th>
                      <th className="py-1.5 px-1 text-center">Mat</th>
                      <th className="py-1.5 px-2 text-right">Wkts</th>
                      <th className="py-1.5 px-1 text-right">Overs</th>
                      <th className="py-1.5 px-1 text-right">Best</th>
                      <th className="py-1.5 px-2 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {topWicketTakers.length > 0 ? (
                      topWicketTakers.map((p, idx) => (
                        <tr key={idx} className="hover:bg-purple-50">
                          <td className="py-2 px-2 font-black text-black">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-purple-700 font-black w-3.5">{idx + 1}</span>
                              <span className="truncate max-w-[100px]">{p.playerName}</span>
                            </div>
                          </td>
                          <td className="py-2 px-1 text-center text-zinc-700 font-bold tabular-nums">{p.matches}</td>
                          <td className="py-2 px-2 text-right font-black text-black tabular-nums">{p.wickets}</td>
                          <td className="py-2 px-1 text-right text-zinc-700 font-semibold tabular-nums">{p.overs.toFixed(1)}</td>
                          <td className="py-2 px-1 text-right text-zinc-700 font-semibold tabular-nums">{p.bestBowling}</td>
                          <td className="py-2 px-2 text-right font-black text-emerald-800 tabular-nums">{p.economy}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="text-center py-6 text-zinc-400 text-xs italic font-bold">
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
        <div className="nb-card p-6 sm:p-8 text-left space-y-5 border-3 border-black shadow-[6px_6px_0px_#000] bg-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-black pb-3">
            <div>
              <h2 className="text-lg font-black text-black uppercase tracking-wide">
                2026 Playoffs Bracket & Road to Trophy
              </h2>
              <p className="text-xs text-zinc-600 font-bold">
                Qualifier 1, Eliminator, Qualifier 2 & Grand Final
              </p>
            </div>
            {playoffs?.champion && (
              <button
                onClick={onPlayNewTournament}
                className="px-5 py-2.5 nb-btn nb-btn-primary text-xs uppercase tracking-widest flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" /> Play New Tournament
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Qualifier 1 */}
            <div className="p-4 rounded-xl bg-amber-100 border-2 border-black shadow-[3px_3px_0px_#000] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="nb-badge nb-badge-yellow">
                  Qualifier 1 (#1 vs #2)
                </span>
                <span className="text-[10px] font-black text-zinc-600">Ahmedabad</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-black">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.qualifier1?.homeTeam || standings[0]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-black text-black">
                      {playoffs?.qualifier1?.homeTeam || standings[0]?.teamName || "Rank #1"}
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums text-black">
                    {playoffs?.qualifier1?.homeScore ? `${playoffs.qualifier1.homeScore.runs}/${playoffs.qualifier1.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-black">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.qualifier1?.awayTeam || standings[1]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-black text-black">
                      {playoffs?.qualifier1?.awayTeam || standings[1]?.teamName || "Rank #2"}
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums text-black">
                    {playoffs?.qualifier1?.awayScore ? `${playoffs.qualifier1.awayScore.runs}/${playoffs.qualifier1.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.qualifier1?.resultSummary && (
                <p className="text-[11px] text-black font-black bg-emerald-300 p-1.5 rounded border border-black">
                  ✓ {playoffs.qualifier1.resultSummary} (Advances to Final)
                </p>
              )}
            </div>

            {/* Eliminator */}
            <div className="p-4 rounded-xl bg-red-100 border-2 border-black shadow-[3px_3px_0px_#000] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="nb-badge nb-badge-red">
                  Eliminator (#3 vs #4)
                </span>
                <span className="text-[10px] font-black text-zinc-600">Chennai</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-black">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.eliminator?.homeTeam || standings[2]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-black text-black">
                      {playoffs?.eliminator?.homeTeam || standings[2]?.teamName || "Team 3"}
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums text-black">
                    {playoffs?.eliminator?.homeScore ? `${playoffs.eliminator.homeScore.runs}/${playoffs.eliminator.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-black">
                  <div className="flex items-center gap-2">
                    <img
                      src={teamLogos[playoffs?.eliminator?.awayTeam || standings[3]?.teamName]}
                      className="w-5 h-5 object-contain"
                      alt=""
                    />
                    <span className="text-xs font-black text-black">
                      {playoffs?.eliminator?.awayTeam || standings[3]?.teamName || "Team 4"}
                    </span>
                  </div>
                  <span className="text-xs font-black tabular-nums text-black">
                    {playoffs?.eliminator?.awayScore ? `${playoffs.eliminator.awayScore.runs}/${playoffs.eliminator.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.eliminator?.resultSummary && (
                <p className="text-[11px] text-black font-black bg-emerald-300 p-1.5 rounded border border-black">
                  ✓ {playoffs.eliminator.resultSummary} (Advances to Qualifier 2)
                </p>
              )}
            </div>

            {/* Qualifier 2 */}
            <div className="p-4 rounded-xl bg-cyan-100 border-2 border-black shadow-[3px_3px_0px_#000] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="nb-badge nb-badge-cyan">
                  Qualifier 2 (Q1 Loser vs Elim Winner)
                </span>
                <span className="text-[10px] font-black text-zinc-600">Kolkata</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-black">
                  <span className="text-xs font-black text-black">
                    {playoffs?.qualifier2?.homeTeam || "Q1 Runner-Up"}
                  </span>
                  <span className="text-xs font-black tabular-nums text-black">
                    {playoffs?.qualifier2?.homeScore ? `${playoffs.qualifier2.homeScore.runs}/${playoffs.qualifier2.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-black">
                  <span className="text-xs font-black text-black">
                    {playoffs?.qualifier2?.awayTeam || "Eliminator Winner"}
                  </span>
                  <span className="text-xs font-black tabular-nums text-black">
                    {playoffs?.qualifier2?.awayScore ? `${playoffs.qualifier2.awayScore.runs}/${playoffs.qualifier2.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.qualifier2?.resultSummary && (
                <p className="text-[11px] text-black font-black bg-emerald-300 p-1.5 rounded border border-black">
                  ✓ {playoffs.qualifier2.resultSummary} (Advances to Final)
                </p>
              )}
            </div>

            {/* Grand Final */}
            <div className="p-4 rounded-xl bg-yellow-300 border-3 border-black shadow-[4px_4px_0px_#000] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="nb-badge bg-black text-white flex items-center gap-1 border-white">
                  <Trophy className="w-3.5 h-3.5 text-yellow-300 fill-current" />
                  Grand Championship Final
                </span>
                <span className="text-[10px] font-black text-black">Wankhede Stadium</span>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border-2 border-black">
                  <span className="text-xs font-black text-black">
                    {playoffs?.finalMatch?.homeTeam || "Q1 Winner"}
                  </span>
                  <span className="text-xs font-black tabular-nums text-black">
                    {playoffs?.finalMatch?.homeScore ? `${playoffs.finalMatch.homeScore.runs}/${playoffs.finalMatch.homeScore.wickets}` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border-2 border-black">
                  <span className="text-xs font-black text-black">
                    {playoffs?.finalMatch?.awayTeam || "Q2 Winner"}
                  </span>
                  <span className="text-xs font-black tabular-nums text-black">
                    {playoffs?.finalMatch?.awayScore ? `${playoffs.finalMatch.awayScore.runs}/${playoffs.finalMatch.awayScore.wickets}` : "-"}
                  </span>
                </div>
              </div>
              {playoffs?.champion && (
                <div className="space-y-2 pt-1">
                  <div className="p-3 bg-black text-yellow-300 border-2 border-black rounded-lg text-xs font-black text-center shadow-[2px_2px_0px_#525252]">
                    🏆 {playoffs.champion} ARE THE 2026 CHAMPIONS!
                  </div>
                  <button
                    onClick={onPlayNewTournament}
                    className="w-full py-3 nb-btn nb-btn-black text-xs uppercase"
                  >
                    <RotateCcw className="w-4 h-4 mr-1 stroke-[2.5]" /> Start New Tournament Season
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SQUAD & PLAYING XI */}
      {activeTab === "squad" && (
        <div className="nb-card p-6 text-left border-3 border-black shadow-[6px_6px_0px_#000] bg-white">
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
        <div className="nb-card p-6 text-left space-y-3 border-3 border-black shadow-[6px_6px_0px_#000] bg-white">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-black text-black uppercase tracking-wide">
              14-Match Season Schedule & Scorecards
            </h2>
            <span className="nb-badge nb-badge-yellow">
              {fixtures.filter((f) => f.isPlayed).length} / {fixtures.length} Played
            </span>
          </div>

          <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {fixtures.map((m, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-xl border-2 border-black text-xs ${
                  m.isPlayed
                    ? "bg-white shadow-[2px_2px_0px_#000]"
                    : idx === currentMatchIndex
                      ? "bg-yellow-100 font-bold shadow-[3.5px_3.5px_0px_#000]"
                      : "bg-zinc-50"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-black uppercase text-zinc-600">
                    Match {m.matchNumber} • {m.venue.split(",")[0]}
                  </span>
                  {m.isPlayed && (
                    <span className="text-[9px] font-black uppercase bg-emerald-200 border border-black px-1.5 py-0.2 rounded text-black">
                      Completed
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between font-black text-black">
                  <div className="flex items-center gap-2">
                    <img src={teamLogos[m.homeTeam]} className="w-5 h-5 object-contain" alt="" />
                    <span>{m.homeTeam}</span>
                  </div>
                  <span className="tabular-nums">
                    {m.homeScore ? `${m.homeScore.runs}/${m.homeScore.wickets}` : "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between font-black text-black mt-1">
                  <div className="flex items-center gap-2">
                    <img src={teamLogos[m.awayTeam]} className="w-5 h-5 object-contain" alt="" />
                    <span>{m.awayTeam}</span>
                  </div>
                  <span className="tabular-nums">
                    {m.awayScore ? `${m.awayScore.runs}/${m.awayScore.wickets}` : "-"}
                  </span>
                </div>

                {m.resultSummary && (
                  <div className="mt-2 pt-2 border-t border-black/10 text-[11px] text-zinc-800 flex items-center justify-between font-bold">
                    <span>{m.resultSummary}</span>
                    {m.potm && (
                      <span className="text-black bg-yellow-200 border border-black px-1.5 py-0.2 rounded font-black text-[9px]">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 overflow-y-auto py-8">
          <div className="nb-card p-6 sm:p-7 max-w-3xl w-full text-left space-y-4 shadow-[8px_8px_0px_#000] border-3 border-black bg-[#faf9f5]">
            <div className="flex items-center justify-end">
              <button
                onClick={() => setShowLineupModal(false)}
                className="w-8 h-8 rounded-lg bg-white border-2 border-black flex items-center justify-center text-xs font-black hover:bg-red-200 transition shadow-[1.5px_1.5px_0px_#000]"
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
