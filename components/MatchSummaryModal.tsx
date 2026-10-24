"use client";
import React, { useState } from "react";
import { Trophy, Award, MessageSquare, Check, ArrowRight } from "lucide-react";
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

  const renderInningsScorecard = (inn?: InningsState) => {
    if (!inn) {
      return (
        <div className="p-8 text-center text-zinc-600 text-xs italic font-bold border-2 border-black rounded-xl bg-zinc-100">
          No detailed scorecard recorded for this innings.
        </div>
      );
    }

    return (
      <div className="space-y-4 text-left">
        {/* Innings Header */}
        <div className="flex items-center justify-between border-2 border-black p-3 rounded-xl bg-yellow-300 shadow-[2px_2px_0px_#000]">
          <div className="font-black text-sm text-black uppercase tracking-wider">
            {inn.battingTeam} Batting
          </div>
          <div className="text-sm font-mono font-black text-black tabular-nums bg-white px-2.5 py-0.5 border-1.5 border-black rounded-lg">
            {inn.score}/{inn.wickets} ({inn.overs}.{inn.balls} ov)
          </div>
        </div>

        {/* Batting Table */}
        <div className="overflow-x-auto border-2 border-black rounded-xl bg-white shadow-[3px_3px_0px_#000]">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[11px] font-black text-black uppercase bg-zinc-100 border-b-2 border-black">
                <th className="py-2.5 px-3 text-left">Batter</th>
                <th className="py-2.5 px-2 text-left">Dismissal</th>
                <th className="py-2.5 px-2 text-right">R</th>
                <th className="py-2.5 px-2 text-right">B</th>
                <th className="py-2.5 px-2 text-right">4s</th>
                <th className="py-2.5 px-2 text-right">6s</th>
                <th className="py-2.5 px-3 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/15">
              {inn.batters.map((b, idx) => {
                if (b.balls === 0 && !b.isOut) return null;
                const sr = +((b.runs / Math.max(1, b.balls)) * 100).toFixed(1);
                return (
                  <tr key={idx} className="hover:bg-yellow-50 transition-colors">
                    <td className="py-2 px-3 font-black text-black flex items-center gap-1.5">
                      <span>{b.player.name}</span>
                      {!b.isOut && <span className="text-amber-600 font-bold">*</span>}
                    </td>
                    <td className="py-2 px-2 text-[10px] text-zinc-600 font-medium truncate max-w-[120px]">
                      {b.isOut ? (b.dismissal || "out") : "not out"}
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-black text-black tabular-nums">{b.runs}</td>
                    <td className="py-2 px-2 text-right text-zinc-700 font-mono tabular-nums">{b.balls}</td>
                    <td className="py-2 px-2 text-right text-zinc-700 font-mono tabular-nums">{b.fours}</td>
                    <td className="py-2 px-2 text-right text-zinc-700 font-mono tabular-nums">{b.sixes}</td>
                    <td className="py-2 px-3 text-right text-black font-mono font-bold tabular-nums">{sr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bowling Table */}
        <div className="pt-2">
          <div className="font-black text-xs text-black uppercase tracking-wider mb-2 flex items-center gap-1">
            <span>{inn.bowlingTeam} Bowling</span>
          </div>
          <div className="overflow-x-auto border-2 border-black rounded-xl bg-white shadow-[3px_3px_0px_#000]">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[11px] font-black text-black uppercase bg-zinc-100 border-b-2 border-black">
                  <th className="py-2.5 px-3 text-left">Bowler</th>
                  <th className="py-2.5 px-2 text-right">O</th>
                  <th className="py-2.5 px-2 text-right">M</th>
                  <th className="py-2.5 px-2 text-right">R</th>
                  <th className="py-2.5 px-2 text-right">W</th>
                  <th className="py-2.5 px-2 text-right">Econ</th>
                  <th className="py-2.5 px-3 text-right">Dots</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/15">
                {inn.bowlers.map((bw, idx) => {
                  if (bw.overs === 0 && bw.ballsInCurrentOver === 0) return null;
                  const totalOvers = bw.overs + (bw.ballsInCurrentOver ? bw.ballsInCurrentOver / 6 : 0);
                  const econ = +(bw.runsConceded / Math.max(0.1, totalOvers)).toFixed(2);
                  return (
                    <tr key={idx} className="hover:bg-yellow-50 transition-colors">
                      <td className="py-2 px-3 font-black text-black">{bw.player.name}</td>
                      <td className="py-2 px-2 text-right text-zinc-700 font-mono tabular-nums">{bw.overs}.{bw.ballsInCurrentOver}</td>
                      <td className="py-2 px-2 text-right text-zinc-700 font-mono tabular-nums">{bw.maidens}</td>
                      <td className="py-2 px-2 text-right text-zinc-700 font-mono tabular-nums">{bw.runsConceded}</td>
                      <td className="py-2 px-2 text-right font-mono font-black text-black tabular-nums bg-yellow-200">{bw.wickets}</td>
                      <td className="py-2 px-2 text-right text-zinc-700 font-mono tabular-nums">{econ}</td>
                      <td className="py-2 px-3 text-right text-emerald-700 font-mono font-black tabular-nums">{bw.dots}</td>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4 overflow-y-auto py-6 font-sans">
      <div className="bg-white text-black border-3 border-black rounded-2xl p-6 sm:p-7 max-w-xl w-full text-center space-y-5 shadow-[8px_8px_0px_#000] max-h-[90vh] overflow-y-auto">
        {/* Top Segmented Tabs */}
        <div className="bg-zinc-100 border-2 border-black p-1 rounded-xl flex gap-1 shadow-[2px_2px_0px_#000]">
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("summary");
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer border-2 ${
              activeTab === "summary"
                ? "bg-yellow-400 text-black border-black shadow-[2px_2px_0px_#000]"
                : "text-zinc-600 hover:text-black border-transparent"
            }`}
          >
            Summary & POTM
          </button>
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("inn1");
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer border-2 ${
              activeTab === "inn1"
                ? "bg-yellow-400 text-black border-black shadow-[2px_2px_0px_#000]"
                : "text-zinc-600 hover:text-black border-transparent"
            }`}
          >
            1st Innings
          </button>
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("inn2");
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer border-2 ${
              activeTab === "inn2"
                ? "bg-yellow-400 text-black border-black shadow-[2px_2px_0px_#000]"
                : "text-zinc-600 hover:text-black border-transparent"
            }`}
          >
            2nd Innings
          </button>
        </div>

        {activeTab === "summary" && (
          <div className="space-y-4">
            {/* Victory Banner */}
            <div className="p-5 rounded-xl border-2.5 border-black bg-[#fef9c3] text-center space-y-2 shadow-[4px_4px_0px_#000]">
              <div className="w-12 h-12 rounded-xl bg-yellow-400 border-2 border-black flex items-center justify-center mx-auto mb-1 text-black shadow-[2px_2px_0px_#000]">
                <Trophy className="w-6 h-6 stroke-[2.5]" />
              </div>
              <h2 className="text-2xl font-black text-black leading-tight uppercase tracking-tight">
                {result.winner} Won!
              </h2>
              <p className="text-xs font-bold text-zinc-700">
                {isUserWinner ? "Outstanding victory, Director!" : "Regroup for the next tournament clash."}
              </p>
            </div>

            {/* Scorecard Duel */}
            <div className="grid grid-cols-2 gap-3 p-4 bg-white rounded-xl border-2 border-black shadow-[3px_3px_0px_#000]">
              <div className="text-left border-r-2 border-black pr-2">
                <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest truncate block">
                  {homeTeam}
                </span>
                <span className="text-2xl font-mono font-black text-black tabular-nums">
                  {result.homeScore.runs}/{result.homeScore.wickets}
                </span>
                <span className="text-[11px] text-zinc-600 font-bold block">
                  ({result.homeScore.overs} ov)
                </span>
              </div>

              <div className="text-right pl-2">
                <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest truncate block">
                  {awayTeam}
                </span>
                <span className="text-2xl font-mono font-black text-black tabular-nums">
                  {result.awayScore.runs}/{result.awayScore.wickets}
                </span>
                <span className="text-[11px] text-zinc-600 font-bold block">
                  ({result.awayScore.overs} ov)
                </span>
              </div>
            </div>

            {/* Player of the Match Award */}
            <div className="p-4 rounded-xl bg-emerald-100 border-2 border-black shadow-[3px_3px_0px_#000] flex items-center justify-between text-left">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-emerald-300 border-2 border-black text-black flex items-center justify-center shadow-[2px_2px_0px_#000]">
                  <Award className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-black bg-white border border-black px-2 py-0.5 rounded inline-block">
                    Player of the Match
                  </span>
                  <h4 className="text-sm font-black text-black mt-0.5">
                    {result.potm.name}
                  </h4>
                  <p className="text-[11px] text-zinc-700 font-bold">
                    {result.potm.summary}
                  </p>
                </div>
              </div>
            </div>

            {/* Press Conference */}
            <div className="text-left space-y-2 pt-1">
              <div className="flex items-center gap-2 text-black">
                <MessageSquare className="w-4 h-4 text-black stroke-[2.5]" />
                <h4 className="text-xs font-black uppercase tracking-wider">
                  Post-Match Press Conference
                </h4>
              </div>

              <p className="text-xs text-zinc-800 font-bold italic bg-zinc-50 p-3 border-2 border-black rounded-lg">
                "{pressQuestions[0].q}"
              </p>

              {!answeredQuestion ? (
                <div className="space-y-2 pt-1">
                  {pressQuestions[0].options.map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => handleSelectAnswer(opt.effect)}
                      className="w-full text-left p-3 rounded-lg border-2 border-black bg-white text-xs font-bold text-black hover:bg-yellow-100 transition-all cursor-pointer shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5"
                    >
                      "{opt.text}"
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-3 bg-emerald-200 border-2 border-black rounded-lg text-xs font-black text-black flex items-center gap-2 shadow-[2px_2px_0px_#000]">
                  <Check className="w-4 h-4 text-black stroke-[3]" />
                  <span>Statement delivered: {moraleBoostText}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "inn1" && renderInningsScorecard(result.innings1)}
        {activeTab === "inn2" && renderInningsScorecard(result.innings2)}

        <button
          onClick={onContinue}
          className="nb-btn nb-btn-primary w-full py-3.5 text-xs uppercase tracking-wider flex items-center justify-center gap-2 mt-2 cursor-pointer shadow-[4px_4px_0px_#000]"
        >
          Return to Tournament Hub <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
