"use client";
import React, { useState } from "react";
import { Trophy, Award, MessageSquare, Check, ArrowRight, BarChart2, Shield, Flame } from "lucide-react";
import { soundEngine } from "@/lib/soundEngine";
import { InningsState } from "@/lib/matchEngine";

interface MatchSummaryModalProps {
  result: {
    winner: string;
    homeScore: { runs: number; wickets: number; overs: number };
    awayScore: { runs: number; wickets: number; overs: number };
    potm: { name: string; summary: string };
    innings1?: InningsState;
    innings2?: InningsState;
  };
  homeTeam: string;
  awayTeam: string;
  userTeam: string;
  onContinue: () => void;
}

export default function MatchSummaryModal({
  result,
  homeTeam,
  awayTeam,
  userTeam,
  onContinue,
}: MatchSummaryModalProps) {
  const isUserWinner = result.winner === userTeam;
  const [activeTab, setActiveTab] = useState<"summary" | "inn1" | "inn2">("summary");
  const [answeredQuestion, setAnsweredQuestion] = useState(false);
  const [moraleBoostText, setMoraleBoostText] = useState<string | null>(null);

  const pressQuestions = isUserWinner
    ? [
        {
          q: "What was the game plan that secured this massive victory?",
          options: [
            { text: "We backed our skills and played fearlessly!", effect: "Team Morale +15%" },
            { text: "Bowlers executed the death overs to perfection.", effect: "Bowling Confidence +10%" },
            { text: "Just another day at the office. We move forward.", effect: "Focus Maintained" },
          ],
        },
      ]
    : [
        {
          q: "Tough match out there today. Where did the game slip away?",
          options: [
            { text: "We fell short in the middle overs, but we'll bounce back!", effect: "Resilience +10%" },
            { text: "We need more discipline with the ball.", effect: "Tactical Review" },
            { text: "Full credit to the opposition, they outplayed us.", effect: "Sportsmanship High" },
          ],
        },
      ];

  const handleSelectAnswer = (effect: string) => {
    soundEngine.playPopSound(700);
    setAnsweredQuestion(true);
    setMoraleBoostText(effect);
  };

  const glass =
    "bg-white/95 backdrop-blur-2xl border border-white/80 shadow-[0_20px_50px_rgba(0,0,0,0.15)]";

  const renderInningsScorecard = (inn?: InningsState) => {
    if (!inn) {
      return (
        <div className="p-8 text-center text-gray-400 text-xs italic">
          No detailed scorecard recorded for this innings.
        </div>
      );
    }

    return (
      <div className="space-y-4 text-left">
        {/* Innings Header */}
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-2">
          <div className="font-extrabold text-sm text-gray-900">
            {inn.battingTeam} Batting
          </div>
          <div className="text-xs font-black text-gray-900 tabular-nums">
            {inn.score}/{inn.wickets} ({inn.overs}.{inn.balls} ov)
          </div>
        </div>

        {/* Batting Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[10px] font-bold text-gray-400 uppercase border-b border-black/[0.04]">
                <th className="py-1.5 text-left font-bold">Batter</th>
                <th className="py-1.5 text-left font-bold">Dismissal</th>
                <th className="py-1.5 text-right font-bold">R</th>
                <th className="py-1.5 text-right font-bold">B</th>
                <th className="py-1.5 text-right font-bold">4s</th>
                <th className="py-1.5 text-right font-bold">6s</th>
                <th className="py-1.5 text-right font-bold">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.03]">
              {inn.batters.map((b, idx) => {
                if (b.balls === 0 && !b.isOut) return null;
                const sr = +( (b.runs / Math.max(1, b.balls)) * 100 ).toFixed(1);
                return (
                  <tr key={idx} className="hover:bg-black/[0.02]">
                    <td className="py-2 font-bold text-gray-900 flex items-center gap-1">
                      <span>{b.player.name}</span>
                      {!b.isOut && <span className="text-amber-500 font-bold">*</span>}
                    </td>
                    <td className="py-2 text-[10px] text-gray-400 truncate max-w-[120px]">
                      {b.isOut ? (b.dismissal || "out") : "not out"}
                    </td>
                    <td className="py-2 text-right font-black text-gray-900 tabular-nums">{b.runs}</td>
                    <td className="py-2 text-right text-gray-500 tabular-nums">{b.balls}</td>
                    <td className="py-2 text-right text-gray-500 tabular-nums">{b.fours}</td>
                    <td className="py-2 text-right text-gray-500 tabular-nums">{b.sixes}</td>
                    <td className="py-2 text-right text-amber-700 font-semibold tabular-nums">{sr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bowling Table */}
        <div className="pt-2">
          <div className="font-extrabold text-xs text-gray-800 mb-1.5">
            {inn.bowlingTeam} Bowling
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] font-bold text-gray-400 uppercase border-b border-black/[0.04]">
                  <th className="py-1.5 text-left font-bold">Bowler</th>
                  <th className="py-1.5 text-right font-bold">O</th>
                  <th className="py-1.5 text-right font-bold">M</th>
                  <th className="py-1.5 text-right font-bold">R</th>
                  <th className="py-1.5 text-right font-bold">W</th>
                  <th className="py-1.5 text-right font-bold">Econ</th>
                  <th className="py-1.5 text-right font-bold">Dots</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.03]">
                {inn.bowlers.map((bw, idx) => {
                  if (bw.overs === 0 && bw.ballsInCurrentOver === 0) return null;
                  const totalOvers = bw.overs + (bw.ballsInCurrentOver ? bw.ballsInCurrentOver / 6 : 0);
                  const econ = +( bw.runsConceded / Math.max(0.1, totalOvers) ).toFixed(2);
                  return (
                    <tr key={idx} className="hover:bg-black/[0.02]">
                      <td className="py-2 font-bold text-gray-900">{bw.player.name}</td>
                      <td className="py-2 text-right text-gray-600 tabular-nums">{bw.overs}.{bw.ballsInCurrentOver}</td>
                      <td className="py-2 text-right text-gray-500 tabular-nums">{bw.maidens}</td>
                      <td className="py-2 text-right text-gray-600 tabular-nums">{bw.runsConceded}</td>
                      <td className="py-2 text-right font-black text-blue-600 tabular-nums">{bw.wickets}</td>
                      <td className="py-2 text-right text-gray-500 tabular-nums">{econ}</td>
                      <td className="py-2 text-right text-emerald-600 font-semibold tabular-nums">{bw.dots}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md px-4 overflow-y-auto py-6">
      <div className={`${glass} rounded-[32px] p-6 sm:p-7 max-w-xl w-full text-center space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-300 max-h-[90vh] overflow-y-auto`}>
        {/* Top Segmented Tabs */}
        <div className="flex bg-black/[0.04] p-1 rounded-2xl border border-black/[0.05]">
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("summary");
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all ${
              activeTab === "summary"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Summary & POTM
          </button>
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("inn1");
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all ${
              activeTab === "inn1"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            1st Innings
          </button>
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("inn2");
            }}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition-all ${
              activeTab === "inn2"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-900"
            }`}
          >
            2nd Innings
          </button>
        </div>

        {activeTab === "summary" && (
          <div className="space-y-4">
            {/* Victory Banner */}
            <div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-2 shadow-md">
                <Trophy className="w-6 h-6 text-amber-500" />
              </div>
              <h2 className="text-2xl font-black text-gray-900 leading-tight">
                {result.winner} Won!
              </h2>
              <p className="text-xs font-semibold text-gray-500 mt-0.5">
                {isUserWinner ? "Outstanding victory, Captain!" : "Regroup for the next tournament clash."}
              </p>
            </div>

            {/* Scorecard Duel */}
            <div className="grid grid-cols-2 gap-3 p-3.5 bg-black/[0.03] rounded-2xl border border-black/[0.05]">
              <div className="text-left border-r border-black/[0.06] pr-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase truncate block">
                  {homeTeam}
                </span>
                <span className="text-xl font-black text-gray-900 tabular-nums">
                  {result.homeScore.runs}/{result.homeScore.wickets}
                </span>
                <span className="text-[10px] text-gray-500 font-semibold block">
                  ({result.homeScore.overs} ov)
                </span>
              </div>

              <div className="text-right pl-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase truncate block">
                  {awayTeam}
                </span>
                <span className="text-xl font-black text-gray-900 tabular-nums">
                  {result.awayScore.runs}/{result.awayScore.wickets}
                </span>
                <span className="text-[10px] text-gray-500 font-semibold block">
                  ({result.awayScore.overs} ov)
                </span>
              </div>
            </div>

            {/* Player of the Match Award */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-amber-500/10 border border-amber-500/30 flex items-center justify-between text-left">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-white shadow-md">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-amber-700 block">
                    Player of the Match
                  </span>
                  <h4 className="text-sm font-bold text-gray-900">
                    {result.potm.name}
                  </h4>
                  <p className="text-[11px] text-gray-600 font-medium">
                    {result.potm.summary}
                  </p>
                </div>
              </div>
            </div>

            {/* Press Conference */}
            <div className="text-left space-y-2 pt-1">
              <div className="flex items-center gap-1.5 text-gray-700">
                <MessageSquare className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  Post-Match Press Conference
                </h4>
              </div>

              <p className="text-xs text-gray-600 font-medium italic">
                "{pressQuestions[0].q}"
              </p>

              {!answeredQuestion ? (
                <div className="space-y-1.5 pt-1">
                  {pressQuestions[0].options.map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => handleSelectAnswer(opt.effect)}
                      className="w-full text-left p-2.5 rounded-xl bg-white hover:bg-amber-50 border border-black/[0.06] hover:border-amber-300 text-xs font-semibold text-gray-800 transition shadow-sm"
                    >
                      "{opt.text}"
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Press statement delivered! {moraleBoostText}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "inn1" && renderInningsScorecard(result.innings1)}
        {activeTab === "inn2" && renderInningsScorecard(result.innings2)}

        <button
          onClick={onContinue}
          className="w-full py-3.5 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-2 mt-2"
        >
          Return to Tournament Hub <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
