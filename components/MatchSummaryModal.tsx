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
        <div className="p-8 text-center text-zinc-500 text-xs italic font-bold border-2 border-black rounded-xl bg-zinc-100">
          No detailed scorecard recorded for this innings.
        </div>
      );
    }

    return (
      <div className="space-y-4 text-left">
        {/* Innings Header */}
        <div className="flex items-center justify-between border-2 border-black p-2.5 rounded-lg bg-yellow-300 shadow-[2px_2px_0px_#000]">
          <div className="font-black text-sm text-black uppercase">
            {inn.battingTeam} Batting
          </div>
          <div className="text-sm font-black text-black tabular-nums bg-white px-2 py-0.5 border-2 border-black rounded">
            {inn.score}/{inn.wickets} ({inn.overs}.{inn.balls} ov)
          </div>
        </div>

        {/* Batting Table */}
        <div className="overflow-x-auto border-2 border-black rounded-lg bg-white shadow-[3px_3px_0px_#000]">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[11px] font-black text-black uppercase bg-zinc-100 border-b-2 border-black">
                <th className="py-2 px-2.5 text-left font-black">Batter</th>
                <th className="py-2 px-2 text-left font-black">Dismissal</th>
                <th className="py-2 px-2 text-right font-black">R</th>
                <th className="py-2 px-2 text-right font-black">B</th>
                <th className="py-2 px-2 text-right font-black">4s</th>
                <th className="py-2 px-2 text-right font-black">6s</th>
                <th className="py-2 px-2.5 text-right font-black">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-zinc-200">
              {inn.batters.map((b, idx) => {
                if (b.balls === 0 && !b.isOut) return null;
                const sr = +((b.runs / Math.max(1, b.balls)) * 100).toFixed(1);
                return (
                  <tr key={idx} className="hover:bg-amber-50/50">
                    <td className="py-2 px-2.5 font-extrabold text-black flex items-center gap-1">
                      <span>{b.player.name}</span>
                      {!b.isOut && <span className="text-amber-600 font-black">*</span>}
                    </td>
                    <td className="py-2 px-2 text-[10px] text-zinc-600 font-semibold truncate max-w-[120px]">
                      {b.isOut ? (b.dismissal || "out") : "not out"}
                    </td>
                    <td className="py-2 px-2 text-right font-black text-black tabular-nums">{b.runs}</td>
                    <td className="py-2 px-2 text-right text-zinc-700 font-bold tabular-nums">{b.balls}</td>
                    <td className="py-2 px-2 text-right text-zinc-700 font-bold tabular-nums">{b.fours}</td>
                    <td className="py-2 px-2 text-right text-zinc-700 font-bold tabular-nums">{b.sixes}</td>
                    <td className="py-2 px-2.5 text-right text-black font-black tabular-nums">{sr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bowling Table */}
        <div className="pt-2">
          <div className="font-black text-xs text-black uppercase mb-1.5 flex items-center gap-1">
            <span>{inn.bowlingTeam} Bowling</span>
          </div>
          <div className="overflow-x-auto border-2 border-black rounded-lg bg-white shadow-[3px_3px_0px_#000]">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[11px] font-black text-black uppercase bg-zinc-100 border-b-2 border-black">
                  <th className="py-2 px-2.5 text-left font-black">Bowler</th>
                  <th className="py-2 px-2 text-right font-black">O</th>
                  <th className="py-2 px-2 text-right font-black">M</th>
                  <th className="py-2 px-2 text-right font-black">R</th>
                  <th className="py-2 px-2 text-right font-black">W</th>
                  <th className="py-2 px-2 text-right font-black">Econ</th>
                  <th className="py-2 px-2.5 text-right font-black">Dots</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-zinc-200">
                {inn.bowlers.map((bw, idx) => {
                  if (bw.overs === 0 && bw.ballsInCurrentOver === 0) return null;
                  const totalOvers = bw.overs + (bw.ballsInCurrentOver ? bw.ballsInCurrentOver / 6 : 0);
                  const econ = +(bw.runsConceded / Math.max(0.1, totalOvers)).toFixed(2);
                  return (
                    <tr key={idx} className="hover:bg-amber-50/50">
                      <td className="py-2 px-2.5 font-extrabold text-black">{bw.player.name}</td>
                      <td className="py-2 px-2 text-right text-zinc-800 font-bold tabular-nums">{bw.overs}.{bw.ballsInCurrentOver}</td>
                      <td className="py-2 px-2 text-right text-zinc-700 font-bold tabular-nums">{bw.maidens}</td>
                      <td className="py-2 px-2 text-right text-zinc-800 font-bold tabular-nums">{bw.runsConceded}</td>
                      <td className="py-2 px-2 text-right font-black text-black tabular-nums bg-blue-100/50">{bw.wickets}</td>
                      <td className="py-2 px-2 text-right text-zinc-700 font-bold tabular-nums">{econ}</td>
                      <td className="py-2 px-2.5 text-right text-emerald-800 font-black tabular-nums">{bw.dots}</td>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 overflow-y-auto py-6">
      <div className="nb-card p-6 sm:p-7 max-w-xl w-full text-center space-y-5 shadow-[8px_8px_0px_#000] max-h-[90vh] overflow-y-auto border-3 border-black bg-[#faf9f5]">
        {/* Top Segmented Tabs */}
        <div className="flex bg-white p-1 rounded-xl border-2 border-black shadow-[2px_2px_0px_#000] gap-1">
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("summary");
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-black uppercase transition-all ${
              activeTab === "summary"
                ? "bg-yellow-300 text-black border-2 border-black shadow-[1.5px_1.5px_0px_#000]"
                : "text-zinc-700 hover:text-black hover:bg-zinc-100 border-2 border-transparent"
            }`}
          >
            Summary & POTM
          </button>
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("inn1");
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-black uppercase transition-all ${
              activeTab === "inn1"
                ? "bg-yellow-300 text-black border-2 border-black shadow-[1.5px_1.5px_0px_#000]"
                : "text-zinc-700 hover:text-black hover:bg-zinc-100 border-2 border-transparent"
            }`}
          >
            1st Innings
          </button>
          <button
            onClick={() => {
              soundEngine.playPopSound(500);
              setActiveTab("inn2");
            }}
            className={`flex-1 py-2 rounded-lg text-xs font-black uppercase transition-all ${
              activeTab === "inn2"
                ? "bg-yellow-300 text-black border-2 border-black shadow-[1.5px_1.5px_0px_#000]"
                : "text-zinc-700 hover:text-black hover:bg-zinc-100 border-2 border-transparent"
            }`}
          >
            2nd Innings
          </button>
        </div>

        {activeTab === "summary" && (
          <div className="space-y-4">
            {/* Victory Banner */}
            <div className="bg-white border-2.5 border-black rounded-xl p-4 shadow-[3.5px_3.5px_0px_#000]">
              <div className="w-12 h-12 rounded-xl bg-yellow-300 border-2 border-black flex items-center justify-center mx-auto mb-2 shadow-[2px_2px_0px_#000]">
                <Trophy className="w-6 h-6 text-black stroke-[2.5]" />
              </div>
              <h2 className="text-2xl font-black text-black leading-tight uppercase tracking-tight">
                {result.winner} Won!
              </h2>
              <p className="text-xs font-bold text-zinc-600 mt-1">
                {isUserWinner ? "Outstanding victory, Captain!" : "Regroup for the next tournament clash."}
              </p>
            </div>

            {/* Scorecard Duel */}
            <div className="grid grid-cols-2 gap-3 p-3.5 bg-white rounded-xl border-2 border-black shadow-[3px_3px_0px_#000]">
              <div className="text-left border-r-2 border-black pr-2">
                <span className="text-[10px] font-black text-zinc-500 uppercase truncate block">
                  {homeTeam}
                </span>
                <span className="text-2xl font-black text-black tabular-nums">
                  {result.homeScore.runs}/{result.homeScore.wickets}
                </span>
                <span className="text-[11px] text-zinc-700 font-bold block">
                  ({result.homeScore.overs} ov)
                </span>
              </div>

              <div className="text-right pl-2">
                <span className="text-[10px] font-black text-zinc-500 uppercase truncate block">
                  {awayTeam}
                </span>
                <span className="text-2xl font-black text-black tabular-nums">
                  {result.awayScore.runs}/{result.awayScore.wickets}
                </span>
                <span className="text-[11px] text-zinc-700 font-bold block">
                  ({result.awayScore.overs} ov)
                </span>
              </div>
            </div>

            {/* Player of the Match Award */}
            <div className="p-3.5 rounded-xl bg-emerald-200 border-2 border-black shadow-[3px_3px_0px_#000] flex items-center justify-between text-left">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-black text-white flex items-center justify-center border-2 border-black shadow-[1.5px_1.5px_0px_#525252]">
                  <Award className="w-5 h-5 text-yellow-300 stroke-[2.5]" />
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-black bg-white border border-black px-1.5 py-0.2 rounded inline-block">
                    Player of the Match
                  </span>
                  <h4 className="text-sm font-black text-black">
                    {result.potm.name}
                  </h4>
                  <p className="text-[11px] text-zinc-800 font-bold">
                    {result.potm.summary}
                  </p>
                </div>
              </div>
            </div>

            {/* Press Conference */}
            <div className="text-left space-y-2 pt-1">
              <div className="flex items-center gap-1.5 text-black">
                <MessageSquare className="w-4 h-4 text-black stroke-[2.5]" />
                <h4 className="text-xs font-black uppercase tracking-wider">
                  Post-Match Press Conference
                </h4>
              </div>

              <p className="text-xs text-zinc-700 font-bold italic bg-white p-2.5 border-2 border-black rounded-lg shadow-[2px_2px_0px_#000]">
                "{pressQuestions[0].q}"
              </p>

              {!answeredQuestion ? (
                <div className="space-y-2 pt-1">
                  {pressQuestions[0].options.map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => handleSelectAnswer(opt.effect)}
                      className="w-full text-left p-3 rounded-lg bg-white hover:bg-yellow-200 border-2 border-black text-xs font-bold text-black transition-all shadow-[2.5px_2.5px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                    >
                      "{opt.text}"
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-3 bg-emerald-300 border-2 border-black rounded-lg text-xs font-black text-black flex items-center gap-2 shadow-[2px_2px_0px_#000]">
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
          className="w-full py-3.5 bg-black hover:bg-zinc-800 text-white rounded-xl font-black text-xs uppercase tracking-wider border-2 border-black transition-all shadow-[4px_4px_0px_#525252] flex items-center justify-center gap-2 mt-2 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
        >
          Return to Tournament Hub <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
