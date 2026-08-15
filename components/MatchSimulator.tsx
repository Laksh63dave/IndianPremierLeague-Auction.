"use client";
import React, { useState, useEffect } from "react";
import {
  Zap,
  Play,
  Volume2,
  VolumeX,
  Clock,
  ChevronRight,
  User,
  Users,
  Award,
  FastForward,
  Shield,
  Plane,
  Target,
  Flame,
  RotateCcw,
} from "lucide-react";
import {
  InningsState,
  MatchPlayer,
  BattingAggression,
  BowlingTactic,
  simulateBall,
  simulateFullOver,
  simulateEntireInnings,
  initializeInnings,
  selectNextBatter,
  selectNextBowler,
  replaceWithImpactSub,
} from "@/lib/matchEngine";
import { soundEngine } from "@/lib/soundEngine";
import { fireTeamConfetti } from "@/lib/confetti";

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

interface MatchSimulatorProps {
  homeTeam: { name: string; squad: MatchPlayer[] };
  awayTeam: { name: string; squad: MatchPlayer[] };
  userPlayingXI?: MatchPlayer[];
  userImpactSubs?: MatchPlayer[];
  venue: string;
  matchTitle: string;
  userTeam: string;
  onMatchComplete: (result: {
    winner: string;
    homeScore: { runs: number; wickets: number; overs: number };
    awayScore: { runs: number; wickets: number; overs: number };
    resultSummary: string;
    potm: { name: string; summary: string };
    innings1: InningsState;
    innings2: InningsState;
  }) => void;
}

export default function MatchSimulator({
  homeTeam,
  awayTeam,
  userPlayingXI,
  userImpactSubs,
  venue,
  matchTitle,
  userTeam,
  onMatchComplete,
}: MatchSimulatorProps) {
  // Coin toss
  const [isHomeBattingFirst] = useState(() => Math.random() > 0.5);

  const [activeHomeXI, setActiveHomeXI] = useState<MatchPlayer[]>(() =>
    homeTeam.name === userTeam && userPlayingXI && userPlayingXI.length >= 11
      ? userPlayingXI.slice(0, 11)
      : homeTeam.squad.slice(0, 11)
  );

  const [activeAwayXI, setActiveAwayXI] = useState<MatchPlayer[]>(() =>
    awayTeam.name === userTeam && userPlayingXI && userPlayingXI.length >= 11
      ? userPlayingXI.slice(0, 11)
      : awayTeam.squad.slice(0, 11)
  );

  const availableUserImpactSubs =
    userImpactSubs && userImpactSubs.length > 0
      ? userImpactSubs
      : (userTeam === homeTeam.name ? homeTeam.squad : awayTeam.squad).slice(11);

  const battingFirstTeam = isHomeBattingFirst ? homeTeam : awayTeam;
  const bowlingFirstTeam = isHomeBattingFirst ? awayTeam : homeTeam;
  const battingFirstXI = isHomeBattingFirst ? activeHomeXI : activeAwayXI;
  const bowlingFirstXI = isHomeBattingFirst ? activeAwayXI : activeHomeXI;

  const [currentInningsNum, setCurrentInningsNum] = useState<1 | 2>(1);
  const [aggression, setAggression] = useState<BattingAggression>("rotate");
  const [bowlingTactic, setBowlingTactic] = useState<BowlingTactic>("good_length");
  const [autoPlay, setAutoPlay] = useState(false);
  const [showTimeoutModal, setShowTimeoutModal] = useState(false);
  const [showNextBatterModal, setShowNextBatterModal] = useState(false);
  const [showNextBowlerModal, setShowNextBowlerModal] = useState(false);
  const [timeoutTaken, setTimeoutTaken] = useState(false);

  // Impact Sub Modal State
  const [showImpactModal, setShowImpactModal] = useState(false);
  const [selectedOutgoingIndex, setSelectedOutgoingIndex] = useState<number | null>(null);
  const [selectedImpactPlayer, setSelectedImpactPlayer] = useState<MatchPlayer | null>(null);
  const [impactPlayerUsed, setImpactPlayerUsed] = useState(false);

  // Initialize Innings 1
  const [innings1, setInnings1] = useState<InningsState>(() =>
    initializeInnings(
      battingFirstTeam.name,
      bowlingFirstTeam.name,
      battingFirstXI,
      bowlingFirstXI
    )
  );

  // Innings 2 State
  const [innings2, setInnings2] = useState<InningsState | null>(null);

  const isUserBatting =
    (currentInningsNum === 1 && battingFirstTeam.name === userTeam) ||
    (currentInningsNum === 2 && bowlingFirstTeam.name === userTeam);

  const isUserBowling = !isUserBatting;

  const activeInnings: InningsState = currentInningsNum === 1 ? innings1 : (innings2 || innings1);

  // Auto-play timer
  useEffect(() => {
    if (
      !autoPlay ||
      activeInnings.waitingForNextBatter ||
      activeInnings.waitingForNextBowler ||
      showNextBatterModal ||
      showNextBowlerModal
    )
      return;
    const interval = setInterval(() => {
      handleNextBall();
    }, 450);
    return () => clearInterval(interval);
  }, [
    autoPlay,
    currentInningsNum,
    innings1,
    innings2,
    aggression,
    bowlingTactic,
    showNextBatterModal,
    showNextBowlerModal,
  ]);

  const handleNextBall = () => {
    if (currentInningsNum === 1) {
      if (innings1.isCompleted) {
        startInnings2();
        return;
      }
      const { nextInnings, outcome } = simulateBall(
        innings1,
        aggression,
        bowlingTactic,
        isUserBatting,
        isUserBowling
      );
      if (outcome.isWicket) soundEngine.playHammerSound();
      else if (outcome.runs >= 4) soundEngine.playPopSound(750);
      else soundEngine.playPopSound(450);

      setInnings1(nextInnings);

      if (outcome.requiresNextBatterSelection) {
        setAutoPlay(false);
        setShowNextBatterModal(true);
        return;
      }

      if (outcome.requiresNextBowlerSelection) {
        setAutoPlay(false);
        setShowNextBowlerModal(true);
        return;
      }

      // Check for strategic timeout at 9.0 overs
      if (nextInnings.overs === 9 && nextInnings.balls === 0 && !timeoutTaken) {
        setAutoPlay(false);
        setShowTimeoutModal(true);
        setTimeoutTaken(true);
      }

      if (nextInnings.isCompleted) {
        setAutoPlay(false);
        soundEngine.playSoldFanfare(false);
        setTimeout(() => {
          startInnings2(nextInnings.score + 1);
        }, 1200);
      }
    } else if (innings2) {
      if (innings2.isCompleted) {
        finishMatch(innings2);
        return;
      }
      const { nextInnings, outcome } = simulateBall(
        innings2,
        aggression,
        bowlingTactic,
        isUserBatting,
        isUserBowling
      );
      if (outcome.isWicket) soundEngine.playHammerSound();
      else if (outcome.runs >= 4) soundEngine.playPopSound(750);
      else soundEngine.playPopSound(450);

      setInnings2(nextInnings);

      if (outcome.requiresNextBatterSelection) {
        setAutoPlay(false);
        setShowNextBatterModal(true);
        return;
      }

      if (outcome.requiresNextBowlerSelection) {
        setAutoPlay(false);
        setShowNextBowlerModal(true);
        return;
      }

      if (nextInnings.isCompleted) {
        setAutoPlay(false);
        finishMatch(nextInnings);
      }
    }
  };

  const handleSimOver = () => {
    soundEngine.playPopSound(600);
    if (currentInningsNum === 1) {
      const next = simulateFullOver(
        innings1,
        aggression,
        bowlingTactic,
        isUserBatting,
        isUserBowling
      );
      setInnings1(next);
      if (next.waitingForNextBatter) {
        setShowNextBatterModal(true);
      } else if (next.waitingForNextBowler) {
        setShowNextBowlerModal(true);
      } else if (next.isCompleted) {
        setAutoPlay(false);
        setTimeout(() => startInnings2(next.score + 1), 1000);
      }
    } else if (innings2) {
      const next = simulateFullOver(
        innings2,
        aggression,
        bowlingTactic,
        isUserBatting,
        isUserBowling
      );
      setInnings2(next);
      if (next.waitingForNextBatter) {
        setShowNextBatterModal(true);
      } else if (next.waitingForNextBowler) {
        setShowNextBowlerModal(true);
      } else if (next.isCompleted) {
        setAutoPlay(false);
        finishMatch(next);
      }
    }
  };

  const handleSimInnings = () => {
    soundEngine.playPopSound(800);
    if (currentInningsNum === 1) {
      const next = simulateEntireInnings(innings1, aggression);
      setInnings1(next);
      setAutoPlay(false);
      startInnings2(next.score + 1);
    } else if (innings2) {
      const next = simulateEntireInnings(innings2, aggression);
      setInnings2(next);
      setAutoPlay(false);
      finishMatch(next);
    }
  };

  const startInnings2 = (targetScore?: number) => {
    const target = targetScore || innings1.score + 1;
    const inn2BattingXI = isHomeBattingFirst ? activeAwayXI : activeHomeXI;
    const inn2BowlingXI = isHomeBattingFirst ? activeHomeXI : activeAwayXI;

    const inn2 = initializeInnings(
      bowlingFirstTeam.name,
      battingFirstTeam.name,
      inn2BattingXI,
      inn2BowlingXI,
      target
    );
    setInnings2(inn2);
    setCurrentInningsNum(2);
    soundEngine.playBlockbusterChime();
  };

  const handleSelectNextBatsman = (chosenIndex: number) => {
    soundEngine.playPopSound(700);
    setShowNextBatterModal(false);
    if (currentInningsNum === 1) {
      const updated = selectNextBatter(innings1, chosenIndex);
      setInnings1(updated);
    } else if (innings2) {
      const updated = selectNextBatter(innings2, chosenIndex);
      setInnings2(updated);
    }
  };

  const handleSelectNextBowler = (chosenIndex: number) => {
    soundEngine.playPopSound(700);
    setShowNextBowlerModal(false);
    if (currentInningsNum === 1) {
      const updated = selectNextBowler(innings1, chosenIndex);
      setInnings1(updated);
    } else if (innings2) {
      const updated = selectNextBowler(innings2, chosenIndex);
      setInnings2(updated);
    }
  };

  const handleApplyImpactSub = () => {
    if (selectedOutgoingIndex === null || !selectedImpactPlayer) return;
    soundEngine.playSoldFanfare(true);
    setShowImpactModal(false);
    setImpactPlayerUsed(true);

    const isUserHome = userTeam === homeTeam.name;
    const userCurrentXI = isUserHome ? [...activeHomeXI] : [...activeAwayXI];
    userCurrentXI[selectedOutgoingIndex] = selectedImpactPlayer;

    if (isUserHome) setActiveHomeXI(userCurrentXI);
    else setActiveAwayXI(userCurrentXI);

    if (currentInningsNum === 1) {
      const updated = replaceWithImpactSub(
        innings1,
        selectedOutgoingIndex,
        selectedImpactPlayer,
        isUserBatting
      );
      setInnings1(updated);
    } else if (innings2) {
      const updated = replaceWithImpactSub(
        innings2,
        selectedOutgoingIndex,
        selectedImpactPlayer,
        isUserBatting
      );
      setInnings2(updated);
    }
  };

  const finishMatch = (finalInn2?: InningsState) => {
    const inn2 = finalInn2 || innings2;
    if (!inn2) return;

    let winner = "";
    let resultSummary = "";

    if (inn2.score >= (inn2.target || 0)) {
      winner = inn2.battingTeam;
      const wicketsLeft = 10 - inn2.wickets;
      resultSummary = `${winner} won by ${wicketsLeft} wickets`;
    } else if (inn2.score < innings1.score) {
      winner = innings1.battingTeam;
      const runMargin = innings1.score - inn2.score;
      resultSummary = `${winner} won by ${runMargin} runs`;
    } else {
      winner = innings1.battingTeam;
      resultSummary = `Match tied (${winner} won Super Over)`;
    }

    const allBatters = [...innings1.batters, ...inn2.batters];
    const allBowlers = [...innings1.bowlers, ...inn2.bowlers];

    const bestBatter = [...allBatters].sort((a, b) => b.runs - a.runs)[0];
    const bestBowler = [...allBowlers].sort((a, b) => b.wickets - a.wickets)[0];

    const potmName =
      (bestBowler?.wickets || 0) >= 3
        ? bestBowler.player.name
        : bestBatter?.player.name || homeTeam.squad[0].name;

    const potmSummary =
      (bestBowler?.wickets || 0) >= 3
        ? `${bestBowler.wickets}/${bestBowler.runsConceded} (${bestBowler.overs} ov)`
        : `${bestBatter?.runs || 45} runs (${bestBatter?.balls || 28}b, ${bestBatter?.fours || 4}x4, ${bestBatter?.sixes || 2}x6)`;

    soundEngine.playSoldFanfare(winner === userTeam);
    fireTeamConfetti([teamColors[winner] || "#ffd700", "#ffffff"]);

    onMatchComplete({
      winner,
      homeScore: {
        runs: isHomeBattingFirst ? innings1.score : inn2.score,
        wickets: isHomeBattingFirst ? innings1.wickets : inn2.wickets,
        overs: isHomeBattingFirst ? innings1.overs : inn2.overs,
      },
      awayScore: {
        runs: !isHomeBattingFirst ? innings1.score : inn2.score,
        wickets: !isHomeBattingFirst ? innings1.wickets : inn2.wickets,
        overs: !isHomeBattingFirst ? innings1.overs : inn2.overs,
      },
      resultSummary,
      potm: { name: potmName, summary: potmSummary },
      innings1,
      innings2: inn2,
    });
  };

  const striker = activeInnings?.batters[activeInnings.strikerIndex];
  const nonStriker = activeInnings?.batters[activeInnings.nonStrikerIndex];
  const bowler = activeInnings?.bowlers[activeInnings.currentBowlerIndex] || activeInnings?.bowlers[0];

  const currentRunRate = +(
    activeInnings.score /
    Math.max(0.1, activeInnings.overs + activeInnings.balls / 6)
  ).toFixed(2);

  const requiredRate =
    activeInnings.target && activeInnings.overs < 20
      ? +(
          (activeInnings.target - activeInnings.score) /
          Math.max(0.1, 20 - (activeInnings.overs + activeInnings.balls / 6))
        ).toFixed(2)
      : null;

  const userActiveXI = userTeam === homeTeam.name ? activeHomeXI : activeAwayXI;

  const glass =
    "bg-white/70 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.9)]";

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      {/* Broadcast Stadium Scoreboard Header */}
      <div className={`${glass} rounded-3xl p-5 sm:p-6 shadow-xl`}>
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-3 mb-4">
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            {matchTitle} • {venue}
          </span>
          <span className="text-[10px] font-bold text-gray-500 uppercase">
            Innings {currentInningsNum} of 2
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          {/* Batting Team */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white border border-black/[0.08] flex items-center justify-center p-1.5 shadow-md">
              <img
                src={teamLogos[activeInnings.battingTeam]}
                className="w-full h-full object-contain"
                alt=""
              />
            </div>
            <div className="text-left min-w-0">
              <h2 className="text-lg font-bold text-gray-900 truncate leading-tight">
                {activeInnings.battingTeam}
              </h2>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                Batting {activeInnings.battingTeam === userTeam ? "(YOU)" : ""}
              </p>
            </div>
          </div>

          {/* Big Score Center */}
          <div className="text-center shrink-0">
            <div className="text-[38px] sm:text-[48px] font-black text-gray-900 tabular-nums leading-none tracking-tight">
              {activeInnings.score}/{activeInnings.wickets}
            </div>
            <div className="text-xs font-bold text-gray-500 mt-1 tabular-nums">
              ({activeInnings.overs}.{activeInnings.balls} / 20 ov)
            </div>
          </div>

          {/* Bowling Team / Target */}
          <div className="flex items-center justify-end gap-3 min-w-0 text-right">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-gray-900 truncate leading-tight">
                {activeInnings.bowlingTeam}
              </h2>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                Bowling {activeInnings.bowlingTeam === userTeam ? "(YOU)" : ""}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-white border border-black/[0.08] flex items-center justify-center p-1.5 shadow-md">
              <img
                src={teamLogos[activeInnings.bowlingTeam]}
                className="w-full h-full object-contain"
                alt=""
              />
            </div>
          </div>
        </div>

        {/* Rates & Target Bar */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-black/[0.06] text-xs font-bold">
          <span className="text-gray-500">
            CRR: <span className="text-gray-900 tabular-nums">{currentRunRate}</span>
          </span>
          {activeInnings.target && (
            <span className="text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full text-[11px]">
              Target: {activeInnings.target} (Need{" "}
              {Math.max(0, activeInnings.target - activeInnings.score)} off{" "}
              {Math.max(0, 120 - (activeInnings.overs * 6 + activeInnings.balls))} balls)
            </span>
          )}
          {requiredRate && (
            <span className="text-red-600">
              RRR: <span className="tabular-nums">{requiredRate}</span>
            </span>
          )}
        </div>
      </div>

      {/* Center Stage: On-Field Batsmen & Bowler Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* On-Strike Batter */}
        <div className={`${glass} rounded-2xl p-4 text-left border-amber-300 shadow-md`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-600 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Striker
            </span>
            <span className="text-[10px] font-bold text-gray-400">
              ★ {striker?.player.rating || 80}
            </span>
          </div>
          <h3 className="text-[14px] font-bold text-gray-900 truncate">
            {striker?.player.name} *
          </h3>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/[0.06]">
            <span className="text-2xl font-black text-gray-900 tabular-nums">
              {striker?.runs} <span className="text-xs text-gray-400 font-bold">({striker?.balls})</span>
            </span>
            <span className="text-[10px] text-gray-500 font-medium">
              4s: {striker?.fours} | 6s: {striker?.sixes}
            </span>
          </div>
        </div>

        {/* Non-Striker Batter */}
        <div className={`${glass} rounded-2xl p-4 text-left`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
              Non-Striker
            </span>
            <span className="text-[10px] font-bold text-gray-400">
              ★ {nonStriker?.player.rating || 80}
            </span>
          </div>
          <h3 className="text-[14px] font-bold text-gray-800 truncate">
            {nonStriker?.player.name}
          </h3>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/[0.06]">
            <span className="text-2xl font-black text-gray-700 tabular-nums">
              {nonStriker?.runs} <span className="text-xs text-gray-400 font-bold">({nonStriker?.balls})</span>
            </span>
            <span className="text-[10px] text-gray-500 font-medium">
              4s: {nonStriker?.fours} | 6s: {nonStriker?.sixes}
            </span>
          </div>
        </div>

        {/* Current Bowler */}
        <div className={`${glass} rounded-2xl p-4 text-left`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-bold uppercase tracking-widest text-blue-600 flex items-center gap-1">
              Current Bowler
              {isUserBowling && (
                <button
                  onClick={() => setShowNextBowlerModal(true)}
                  className="text-[9px] text-blue-600 underline font-bold ml-1 hover:text-blue-800"
                >
                  Change
                </button>
              )}
            </span>
            <span className="text-[10px] font-bold text-gray-400">
              ★ {bowler?.player.rating || 80}
            </span>
          </div>
          <h3 className="text-[14px] font-bold text-gray-900 truncate">
            {bowler?.player.name}
          </h3>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/[0.06]">
            <span className="text-2xl font-black text-blue-600 tabular-nums">
              {bowler?.wickets}-{bowler?.runsConceded}
            </span>
            <span className="text-[10px] text-gray-500 font-medium tabular-nums">
              {bowler?.overs}.{bowler?.ballsInCurrentOver} ov (Max 4)
            </span>
          </div>
        </div>
      </div>

      {/* Over Timeline */}
      <div className={`${glass} rounded-2xl p-3.5 flex items-center justify-between`}>
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
          This Over:
        </span>
        <div className="flex items-center gap-1.5">
          {activeInnings.currentOverBalls.length > 0 ? (
            activeInnings.currentOverBalls.map((b, i) => {
              const isW = b === "W";
              const isSix = b === "6";
              const isFour = b === "4";
              const isDot = b === "•";
              return (
                <div
                  key={i}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black shadow-sm ${
                    isW
                      ? "bg-red-500 text-white animate-bounce"
                      : isSix
                      ? "bg-purple-600 text-white"
                      : isFour
                      ? "bg-emerald-500 text-white"
                      : isDot
                      ? "bg-gray-200 text-gray-600"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {b}
                </div>
              );
            })
          ) : (
            <span className="text-xs text-gray-400 italic">New over beginning...</span>
          )}
        </div>
      </div>

      {/* TACTICAL CONTROLS (Context-Aware: Batting vs Bowling) */}
      <div className={`${glass} rounded-3xl p-4 sm:p-5 space-y-3`}>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-600 flex items-center gap-1">
            {isUserBatting ? "Batting Intent (You Batting):" : "Bowling Delivery & Length (You Bowling):"}
          </span>
          <div className="flex items-center gap-2">
            {isUserBowling && (
              <button
                onClick={() => setShowNextBowlerModal(true)}
                className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1 rounded-full transition flex items-center gap-1"
              >
                Change Bowler
              </button>
            )}
            <button
              onClick={() => setShowImpactModal(true)}
              className={`text-[10px] font-bold px-3 py-1 rounded-full transition flex items-center gap-1 border ${
                impactPlayerUsed
                  ? "text-gray-400 bg-gray-100 border-gray-200 cursor-not-allowed"
                  : "text-purple-700 bg-purple-50 hover:bg-purple-100 border-purple-200"
              }`}
            >
              <Zap className="w-3 h-3 text-purple-600" />
              Impact Sub ({impactPlayerUsed ? "Used" : "Available"})
            </button>
            <button
              onClick={() => setShowTimeoutModal(true)}
              className="text-[10px] font-bold text-amber-600 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1 rounded-full transition"
            >
              Strategic Timeout
            </button>
          </div>
        </div>

        {/* Tactics Grid: Batting vs Bowling */}
        {isUserBatting ? (
          /* User is Batting */
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                { id: "defend", label: "Defend", icon: Shield, color: "text-emerald-500", desc: "Low Risk" },
                { id: "rotate", label: "Rotate Strike", icon: RotateCcw, color: "text-blue-500", desc: "Balanced" },
                { id: "attack", label: "Attack", icon: Zap, color: "text-amber-500", desc: "Boundaries" },
                { id: "sixes", label: "Smash 6s", icon: Flame, color: "text-red-500", desc: "Max Risk" },
              ] as const
            ).map(({ id, label, icon: Icon, color, desc }) => (
              <button
                key={id}
                onClick={() => {
                  soundEngine.playPopSound(500);
                  setAggression(id);
                }}
                className={`p-2.5 rounded-2xl border transition-all text-left ${
                  aggression === id
                    ? "bg-gray-900 text-white border-gray-900 shadow-md scale-[1.02]"
                    : "bg-black/[0.02] border-black/[0.06] text-gray-700 hover:bg-black/[0.05]"
                }`}
              >
                <div className="mb-1"><Icon className={`w-4 h-4 ${aggression === id ? "text-white" : color}`} /></div>
                <div className="text-[11px] font-bold truncate leading-tight">{label}</div>
                <div
                  className={`text-[9px] ${
                    aggression === id ? "text-gray-300" : "text-gray-400"
                  }`}
                >
                  {desc}
                </div>
              </button>
            ))}
          </div>
        ) : (
          /* User is Bowling */
          <div className="grid grid-cols-4 gap-2">
            {(
              [
                { id: "good_length", label: "Good Length", icon: Shield, color: "text-blue-400", desc: "Tight Line & Dots" },
                { id: "bouncer", label: "Bouncer", icon: Flame, color: "text-orange-400", desc: "Short / Top Edge" },
                { id: "yorker", label: "Yorker", icon: Zap, color: "text-red-400", desc: "Toe-Crusher" },
                { id: "slower_ball", label: "Slower Ball", icon: RotateCcw, color: "text-purple-400", desc: "Knuckle / Deception" },
              ] as const
            ).map(({ id, label, icon: Icon, color, desc }) => (
              <button
                key={id}
                onClick={() => {
                  soundEngine.playPopSound(500);
                  setBowlingTactic(id);
                }}
                className={`p-2.5 rounded-2xl border transition-all text-left ${
                  bowlingTactic === id
                    ? "bg-blue-600 text-white border-blue-600 shadow-md scale-[1.02]"
                    : "bg-black/[0.02] border-black/[0.06] text-gray-700 hover:bg-black/[0.05]"
                }`}
              >
                <div className="mb-1"><Icon className={`w-4 h-4 ${bowlingTactic === id ? "text-white" : color}`} /></div>
                <div className="text-[11px] font-bold truncate leading-tight">{label}</div>
                <div
                  className={`text-[9px] ${
                    bowlingTactic === id ? "text-blue-100" : "text-gray-400"
                  }`}
                >
                  {desc}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Simulation Speed Action Buttons */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={handleNextBall}
            className="flex-1 py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl font-bold text-sm transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5"
          >
            <Play className="w-4 h-4 fill-white" /> Next Ball
          </button>
          <button
            onClick={() => setAutoPlay(!autoPlay)}
            className={`px-5 py-3.5 rounded-2xl font-bold text-xs transition border flex items-center gap-1.5 ${
              autoPlay
                ? "bg-red-500 text-white border-red-500 animate-pulse"
                : "bg-black/[0.04] text-gray-700 hover:bg-black/[0.08] border-black/[0.06]"
            }`}
          >
            {autoPlay ? "⏸ Pause" : "▶ Auto Sim"}
          </button>
          <button
            onClick={handleSimOver}
            className="px-4 py-3.5 rounded-2xl font-bold text-xs bg-black/[0.04] hover:bg-black/[0.08] border border-black/[0.06] text-gray-700 transition"
          >
            Sim Over
          </button>
          <button
            onClick={handleSimInnings}
            className="px-4 py-3.5 rounded-2xl font-bold text-xs bg-gray-900 text-white hover:bg-gray-800 transition flex items-center gap-1"
          >
            <FastForward className="w-3.5 h-3.5" /> Fast Sim
          </button>
        </div>
      </div>

      {/* Live Commentary Feed */}
      <div className={`${glass} rounded-2xl p-4 text-left`}>
        <div className="flex items-center gap-1.5 mb-2">
          <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
          <span className="text-[9px] font-black uppercase tracking-widest text-gray-500">
            Live Commentary Feed
          </span>
        </div>
        <div className="space-y-1.5 max-h-24 overflow-y-auto">
          {activeInnings.recentCommentary.map((line, idx) => (
            <p
              key={idx}
              className={`text-xs leading-relaxed ${
                idx === 0 ? "font-bold text-gray-900" : "text-gray-500"
              }`}
            >
              {line}
            </p>
          ))}
        </div>
      </div>

      {/* INTERACTIVE NEXT BATSMAN SELECTOR MODAL */}
      {showNextBatterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md px-4">
          <div className={`${glass} p-6 rounded-3xl max-w-md w-full shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95`}>
            <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Wicket! Select Next Batsman
              </h3>
              <p className="text-xs text-gray-500">
                Choose which batsman from your XI takes the crease next.
              </p>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto text-left">
              {activeInnings.batters.map((b, idx) => {
                if (b.isOut || idx === activeInnings.nonStrikerIndex || b.balls > 0) return null;
                return (
                  <div
                    key={idx}
                    onClick={() => handleSelectNextBatsman(idx)}
                    className="flex items-center justify-between p-3 rounded-2xl border border-black/[0.06] bg-white hover:bg-amber-50 hover:border-amber-300 transition-all cursor-pointer shadow-sm hover:scale-[1.01]"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-gray-900">
                        {b.player.name}
                      </h4>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {b.player.role} • {b.player.style}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-600">
                        ★ {b.player.rating}
                      </span>
                      <span className="text-[10px] font-black uppercase text-gray-400 bg-gray-100 px-2 py-1 rounded-lg">
                        Select
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* INTERACTIVE BOWLER SELECTOR MODAL (End of Over) */}
      {showNextBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md px-4">
          <div className={`${glass} p-6 rounded-3xl max-w-md w-full shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95`}>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto">
              <Shield className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">
                Over {activeInnings.overs} Finished! Select Next Bowler
              </h3>
              <p className="text-xs text-gray-500">
                Choose who bowls over {activeInnings.overs + 1} (Max 4 overs per bowler, no back-to-back overs).
              </p>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto text-left">
              {activeInnings.bowlers.map((b, idx) => {
                const isPreviousBowler = idx === activeInnings.lastBowlerIndex;
                const isMaxedOut = b.overs >= 4;
                const isEligible = !isPreviousBowler && !isMaxedOut;

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (isEligible) handleSelectNextBowler(idx);
                    }}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all ${
                      isEligible
                        ? "bg-white hover:bg-blue-50 hover:border-blue-300 cursor-pointer shadow-sm hover:scale-[1.01]"
                        : "bg-black/[0.02] border-black/[0.04] opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-bold text-gray-900">
                          {b.player.name}
                        </h4>
                        {isPreviousBowler && (
                          <span className="text-[9px] bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded font-bold">
                            Just Bowled
                          </span>
                        )}
                        {isMaxedOut && (
                          <span className="text-[9px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-bold">
                            4 Ov Done
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {b.player.role} • {b.wickets}-{b.runsConceded} ({b.overs}.{b.ballsInCurrentOver} / 4 ov)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-blue-600">
                        ★ {b.player.rating}
                      </span>
                      {isEligible && (
                        <span className="text-[10px] font-black uppercase text-blue-600 bg-blue-100 px-2 py-1 rounded-lg">
                          Bowl
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* IMPACT PLAYER SUBSTITUTION MODAL */}
      {showImpactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md px-4">
          <div className={`${glass} p-6 rounded-3xl max-w-lg w-full shadow-2xl text-left space-y-4 animate-in fade-in zoom-in-95`}>
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-purple-600" />
                <h3 className="text-base font-bold text-gray-900">
                  Activate Tactical Impact Player Sub
                </h3>
              </div>
              <button
                onClick={() => setShowImpactModal(false)}
                className="w-7 h-7 rounded-full bg-black/[0.05] flex items-center justify-center text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-gray-500">
              Select one player to leave the field, and bring in one of your 4 designated Impact Substitutes.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Step 1: Outgoing player */}
              <div>
                <span className="text-[10px] font-bold uppercase text-gray-500 block mb-1">
                  1. Player to Replace (Outgoing):
                </span>
                <div className="space-y-1 max-h-52 overflow-y-auto">
                  {userActiveXI.map((p, idx) => (
                    <div
                      key={idx}
                      onClick={() => setSelectedOutgoingIndex(idx)}
                      className={`p-2 rounded-xl border text-xs cursor-pointer transition ${
                        selectedOutgoingIndex === idx
                          ? "bg-purple-100 border-purple-400 font-bold text-purple-900 shadow-sm"
                          : "bg-white border-black/[0.06] hover:bg-black/[0.02]"
                      }`}
                    >
                      <div className="truncate font-semibold">{p.name}</div>
                      <div className="text-[9px] text-gray-400 flex justify-between">
                        <span>{p.role}</span>
                        <span className="font-bold text-amber-600">★{p.rating}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Step 2: Incoming Impact Sub */}
              <div>
                <span className="text-[10px] font-bold uppercase text-purple-600 block mb-1">
                  2. Impact Player (Incoming):
                </span>
                <div className="space-y-1 max-h-52 overflow-y-auto">
                  {availableUserImpactSubs.map((sub, idx) => (
                    <div
                      key={idx}
                      onClick={() => setSelectedImpactPlayer(sub)}
                      className={`p-2 rounded-xl border text-xs cursor-pointer transition ${
                        selectedImpactPlayer?.name === sub.name
                          ? "bg-purple-600 text-white border-purple-600 font-bold shadow-sm"
                          : "bg-white border-black/[0.06] hover:bg-purple-50"
                      }`}
                    >
                      <div className="truncate font-bold">{sub.name}</div>
                      <div className="text-[9px] opacity-75 flex justify-between">
                        <span>{sub.role}</span>
                        <span>★{sub.rating}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              disabled={selectedOutgoingIndex === null || !selectedImpactPlayer || impactPlayerUsed}
              onClick={handleApplyImpactSub}
              className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                selectedOutgoingIndex !== null && selectedImpactPlayer && !impactPlayerUsed
                  ? "bg-purple-600 hover:bg-purple-700 text-white shadow-lg cursor-pointer"
                  : "bg-black/[0.05] text-gray-400 cursor-not-allowed"
              }`}
            >
              <Zap className="w-4 h-4" /> Confirm Impact Substitution
            </button>
          </div>
        </div>
      )}

      {/* Strategic Timeout Modal */}
      {showTimeoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md px-4">
          <div className={`${glass} p-6 rounded-3xl max-w-md w-full shadow-2xl text-center space-y-4`}>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6 text-amber-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">
              Strategic Timeout
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              2.5-minute timeout window. Review pitch strategy, adjust deliveries/aggression, or activate your Impact Player substitute.
            </p>
            <button
              onClick={() => {
                setShowTimeoutModal(false);
                soundEngine.playPopSound(600);
              }}
              className="w-full bg-gray-900 text-white py-3 rounded-xl font-bold text-sm hover:bg-gray-800 transition"
            >
              Resume Match
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
