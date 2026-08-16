"use client";
import React, { useState, useEffect, useMemo } from "react";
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
  Sparkles,
  CheckCircle2,
  Coins,
  AlertTriangle,
} from "lucide-react";
import {
  InningsState,
  MatchPlayer,
  BattingAggression,
  BowlingTactic,
  simulateBall,
  simulateFullOver,
  simulateEntireInnings,
  simulateInningsWithBowlingPlan,
  initializeInnings,
  selectNextBatter,
  selectNextBowler,
  replaceWithImpactSub,
  canUseImpactPlayer,
  aiConsiderImpactSub,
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
  // -------------------------------------------------------------
  // TOSS CEREMONY STATE
  // -------------------------------------------------------------
  const [tossCompleted, setTossCompleted] = useState(false);
  const [userTossCall, setUserTossCall] = useState<"heads" | "tails" | null>(null);
  const [isFlippingCoin, setIsFlippingCoin] = useState(false);
  const [coinResult, setCoinResult] = useState<"heads" | "tails" | null>(null);
  const [tossWinner, setTossWinner] = useState<string | null>(null);
  const [tossDecision, setTossDecision] = useState<"bat" | "bowl" | null>(null);
  const [tossDescription, setTossDescription] = useState<string>("");

  // Starting Playing XIs
  const initialUserXI =
    userPlayingXI && userPlayingXI.length === 11
      ? userPlayingXI
      : (userTeam === homeTeam.name ? homeTeam.squad : awayTeam.squad).slice(0, 11);

  const initialOpponentXI = (
    userTeam === homeTeam.name ? awayTeam.squad : homeTeam.squad
  ).slice(0, 11);

  const [activeHomeXI, setActiveHomeXI] = useState<MatchPlayer[]>(() =>
    homeTeam.name === userTeam ? initialUserXI : initialOpponentXI
  );

  const [activeAwayXI, setActiveAwayXI] = useState<MatchPlayer[]>(() =>
    awayTeam.name === userTeam ? initialUserXI : initialOpponentXI
  );

  const userActiveXI = userTeam === homeTeam.name ? activeHomeXI : activeAwayXI;

  // Nominated 4 Impact Subs for both teams
  const userNominatedSubs =
    userImpactSubs && userImpactSubs.length === 4
      ? userImpactSubs
      : (userTeam === homeTeam.name ? homeTeam.squad : awayTeam.squad).slice(11, 15);

  const opponentNominatedSubs = (
    userTeam === homeTeam.name ? awayTeam.squad : homeTeam.squad
  ).slice(11, 15);

  // Match progression state
  const [isHomeBattingFirst, setIsHomeBattingFirst] = useState(true);
  const [currentInningsNum, setCurrentInningsNum] = useState<1 | 2>(1);
  const [aggression, setAggression] = useState<BattingAggression>("rotate");
  const [bowlingTactic, setBowlingTactic] = useState<BowlingTactic>("good_length");
  const [autoPlay, setAutoPlay] = useState(false);
  const [showTimeoutModal, setShowTimeoutModal] = useState(false);
  const [showNextBatterModal, setShowNextBatterModal] = useState(false);
  const [showNextBowlerModal, setShowNextBowlerModal] = useState(false);
  const [timeoutTaken, setTimeoutTaken] = useState(false);
  const [viewScorecardModal, setViewScorecardModal] = useState(false);

  // Impact Player UI State
  const [showImpactModal, setShowImpactModal] = useState(false);
  const [selectedOutgoingPlayer, setSelectedOutgoingPlayer] = useState<string | null>(null);
  const [selectedImpactPlayer, setSelectedImpactPlayer] = useState<MatchPlayer | null>(null);
  const [impactPlayerUsed, setImpactPlayerUsed] = useState(false);

  // Innings 1 & 2 states
  const [innings1, setInnings1] = useState<InningsState | null>(null);
  const [innings2, setInnings2] = useState<InningsState | null>(null);

  // Broadcast Match Event Animation Badge State
  const [lastBigEvent, setLastBigEvent] = useState<{
    type: "six" | "four" | "wicket";
    text: string;
    subText?: string;
  } | null>(null);

  // -------------------------------------------------------------
  // TOSS LOGIC
  // -------------------------------------------------------------
  const handleFlipCoin = () => {
    if (!userTossCall || isFlippingCoin) return;
    setIsFlippingCoin(true);
    soundEngine.playPopSound(800);

    setTimeout(() => {
      const outcome: "heads" | "tails" = Math.random() < 0.5 ? "heads" : "tails";
      setCoinResult(outcome);
      setIsFlippingCoin(false);

      const userWon = outcome === userTossCall;
      const winnerName = userWon
        ? userTeam
        : userTeam === homeTeam.name
          ? awayTeam.name
          : homeTeam.name;
      setTossWinner(winnerName);

      if (userWon) {
        soundEngine.playSoldFanfare(true);
      } else {
        // AI decides whether to bat or bowl based on stadium
        soundEngine.playBidSound(false);
        const stadiumPrefersChasing =
          venue.includes("Wankhede") ||
          venue.includes("Chinnaswamy") ||
          venue.includes("Eden") ||
          venue.includes("Narendra Modi");
        const aiDecision: "bat" | "bowl" =
          stadiumPrefersChasing || Math.random() < 0.6 ? "bowl" : "bat";
        setTossDecision(aiDecision);

        const desc = `${winnerName} won the toss and elected to ${aiDecision.toUpperCase()} first!`;
        setTossDescription(desc);
      }
    }, 1200);
  };

  const handleUserChooseDecision = (decision: "bat" | "bowl") => {
    soundEngine.playSoldFanfare(true);
    setTossDecision(decision);
    const desc = `${userTeam} won the toss and elected to ${decision.toUpperCase()} first!`;
    setTossDescription(desc);
  };

  const handleStartMatchAfterToss = () => {
    soundEngine.playBlockbusterChime();
    const isUserHome = userTeam === homeTeam.name;
    let homeBatsFirst = true;

    if (tossWinner === homeTeam.name) {
      homeBatsFirst = tossDecision === "bat";
    } else {
      homeBatsFirst = tossDecision === "bowl";
    }

    setIsHomeBattingFirst(homeBatsFirst);

    const battingFirstTeam = homeBatsFirst ? homeTeam : awayTeam;
    const bowlingFirstTeam = homeBatsFirst ? awayTeam : homeTeam;
    const battingFirstXI = homeBatsFirst ? activeHomeXI : activeAwayXI;
    const bowlingFirstXI = homeBatsFirst ? activeAwayXI : activeHomeXI;

    const initialInn1 = initializeInnings(
      battingFirstTeam.name,
      bowlingFirstTeam.name,
      battingFirstXI,
      bowlingFirstXI
    );

    setInnings1(initialInn1);
    setTossCompleted(true);
  };

  // Determine active states
  const battingFirstTeam = isHomeBattingFirst ? homeTeam : awayTeam;
  const bowlingFirstTeam = isHomeBattingFirst ? awayTeam : homeTeam;

  const isUserBatting =
    (currentInningsNum === 1 && battingFirstTeam.name === userTeam) ||
    (currentInningsNum === 2 && bowlingFirstTeam.name === userTeam);

  const isUserBowling = !isUserBatting;

  const activeInnings: InningsState | null =
    currentInningsNum === 1 ? innings1 : innings2 || innings1;

  // Live TV Broadcast Win Predictor Calculation
  const winProbability = useMemo(() => {
    if (!activeInnings) return { batWinPct: 50, bowlWinPct: 50 };
    if (activeInnings.isCompleted) {
      if (currentInningsNum === 2) {
        const chased = activeInnings.score >= (activeInnings.target || 0);
        return chased ? { batWinPct: 100, bowlWinPct: 0 } : { batWinPct: 0, bowlWinPct: 100 };
      }
    }
    if (activeInnings.target) {
      // 2nd Innings Chasing calculation
      const needed = Math.max(0, activeInnings.target - activeInnings.score);
      const ballsLeft = Math.max(1, 120 - (activeInnings.overs * 6 + activeInnings.balls));
      const wicketsInHand = Math.max(0, 10 - activeInnings.wickets);
      const reqRunRate = (needed / (ballsLeft / 6));

      let prob = 50 + (wicketsInHand - 5) * 6 - (reqRunRate - 8.5) * 7;
      prob = Math.max(5, Math.min(95, prob));
      return { batWinPct: Math.round(prob), bowlWinPct: Math.round(100 - prob) };
    } else {
      // 1st Innings Projected calculation vs par 180
      const curOvers = activeInnings.overs + activeInnings.balls / 6;
      const crr = activeInnings.score / Math.max(0.5, curOvers);
      const projScore = Math.round(crr * 20);
      const wicketsInHand = 10 - activeInnings.wickets;
      let prob = 50 + (projScore - 175) * 0.4 + (wicketsInHand - 6) * 3;
      prob = Math.max(15, Math.min(85, prob));
      return { batWinPct: Math.round(prob), bowlWinPct: Math.round(100 - prob) };
    }
  }, [activeInnings, currentInningsNum]);

  // Auto-play timer
  useEffect(() => {
    if (
      !tossCompleted ||
      !autoPlay ||
      !activeInnings ||
      activeInnings.waitingForNextBatter ||
      activeInnings.waitingForNextBowler ||
      showNextBatterModal ||
      showNextBowlerModal ||
      showImpactModal
    )
      return;

    const interval = setInterval(() => {
      handleNextBall();
    }, 450);
    return () => clearInterval(interval);
  }, [
    tossCompleted,
    autoPlay,
    currentInningsNum,
    innings1,
    innings2,
    aggression,
    bowlingTactic,
    showNextBatterModal,
    showNextBowlerModal,
    showImpactModal,
  ]);

  const triggerEventBadge = (type: "six" | "four" | "wicket", text: string, subText?: string) => {
    setLastBigEvent({ type, text, subText });
    setTimeout(() => {
      setLastBigEvent((prev) => (prev?.text === text ? null : prev));
    }, 2200);
  };

  const handleNextBall = () => {
    if (!innings1) return;

    if (currentInningsNum === 1) {
      if (innings1.isCompleted) {
        startInnings2();
        return;
      }

      // Check AI Impact sub
      const { updatedInnings: aiCheckedInn1 } = aiConsiderImpactSub(
        innings1,
        opponentNominatedSubs,
        isHomeBattingFirst ? activeAwayXI : activeHomeXI,
        !isUserBatting
      );

      const { nextInnings, outcome } = simulateBall(
        aiCheckedInn1,
        aggression,
        bowlingTactic,
        isUserBatting,
        isUserBowling
      );

      if (outcome.isWicket) {
        soundEngine.playHammerSound();
        triggerEventBadge("wicket", "🔴 WICKET FALLEN!", `${outcome.wicketType?.toUpperCase()} OUT`);
      } else if (outcome.runs === 6) {
        soundEngine.playPopSound(750);
        triggerEventBadge("six", "💥 MAXIMUM 6!", "INTO THE CROWD!");
      } else if (outcome.runs === 4) {
        soundEngine.playPopSound(700);
        triggerEventBadge("four", "⚡ BOUNDARY 4!", "CRACKED TO THE FENCE!");
      } else {
        soundEngine.playPopSound(450);
      }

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

      // Strategic Timeout at 9.0 overs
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

      // Check AI Impact sub for Innings 2
      const { updatedInnings: aiCheckedInn2 } = aiConsiderImpactSub(
        innings2,
        opponentNominatedSubs,
        isHomeBattingFirst ? activeHomeXI : activeAwayXI,
        !isUserBatting
      );

      const { nextInnings, outcome } = simulateBall(
        aiCheckedInn2,
        aggression,
        bowlingTactic,
        isUserBatting,
        isUserBowling
      );

      if (outcome.isWicket) {
        soundEngine.playHammerSound();
        triggerEventBadge("wicket", "🔴 WICKET FALLEN!", `${outcome.wicketType?.toUpperCase()} OUT`);
      } else if (outcome.runs === 6) {
        soundEngine.playPopSound(750);
        triggerEventBadge("six", "💥 MAXIMUM 6!", "INTO THE STANDS!");
      } else if (outcome.runs === 4) {
        soundEngine.playPopSound(700);
        triggerEventBadge("four", "⚡ BOUNDARY 4!", "RACED TO THE ROPES!");
      } else {
        soundEngine.playPopSound(450);
      }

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
    if (!innings1) return;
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

  // -------------------------------------------------------------
  // TACTICAL 20-OVER BOWLING BLUEPRINT & SIMULATION
  // -------------------------------------------------------------
  const [showBowlingPlannerModal, setShowBowlingPlannerModal] = useState(false);
  const [customBowlingPlan, setCustomBowlingPlan] = useState<number[]>([]);
  const [bowlingPreset, setBowlingPreset] = useState<"balanced" | "pace" | "spin">("balanced");

  const generateSmartPlan = (
    bowlers: { player: MatchPlayer; overs: number }[],
    startOver: number = 0,
    preset: "balanced" | "pace" | "spin" = "balanced"
  ): number[] => {
    const plan: number[] = new Array(20).fill(0);
    const quotaUsed = bowlers.map((b) => b.overs || 0);

    const pacers: number[] = [];
    const spinners: number[] = [];
    const others: number[] = [];

    bowlers.forEach((b, idx) => {
      const style = (b.player.style || "").toLowerCase();
      const role = (b.player.role || "").toLowerCase();
      if (style.includes("spin") || style.includes("leg") || style.includes("off") || style.includes("slow")) {
        spinners.push(idx);
      } else if (style.includes("fast") || style.includes("pace") || style.includes("medium") || role === "bowler") {
        pacers.push(idx);
      } else {
        others.push(idx);
      }
    });

    for (let o = startOver; o < 20; o++) {
      const isPowerplay = o < 6;
      const isDeath = o >= 15;
      const isMiddle = o >= 6 && o < 15;

      let priorityCandidates: number[] = [];
      if (preset === "pace") {
        priorityCandidates = isPowerplay || isDeath
          ? [...pacers, ...others, ...spinners]
          : [...spinners, ...pacers, ...others];
      } else if (preset === "spin") {
        priorityCandidates = isMiddle
          ? [...spinners, ...pacers, ...others]
          : [...pacers, ...spinners, ...others];
      } else {
        if (isPowerplay) priorityCandidates = [...pacers, ...others, ...spinners];
        else if (isMiddle) priorityCandidates = [...spinners, ...others, ...pacers];
        else priorityCandidates = [...pacers, ...others, ...spinners];
      }

      if (priorityCandidates.length === 0) priorityCandidates = bowlers.map((_, i) => i);

      const prevBowler = o > 0 ? plan[o - 1] : -1;
      let chosen = priorityCandidates.find(
        (idx) => (quotaUsed[idx] || 0) < 4 && idx !== prevBowler
      );

      if (chosen === undefined) {
        chosen = bowlers.findIndex(
          (_, idx) => (quotaUsed[idx] || 0) < 4 && idx !== prevBowler
        );
      }

      if (chosen === -1 || chosen === undefined) {
        chosen = bowlers.findIndex((_, idx) => (quotaUsed[idx] || 0) < 4);
      }
      if (chosen === -1) chosen = 0;

      plan[o] = chosen;
      quotaUsed[chosen] = (quotaUsed[chosen] || 0) + 1;
    }

    return plan;
  };

  const handleOpenBowlingPlannerOrSim = () => {
    if (!activeInnings || activeInnings.isCompleted) return;
    soundEngine.playPopSound(700);

    // If user is batting, directly simulate the batting innings based on selected intent!
    if (isUserBatting) {
      if (currentInningsNum === 1 && innings1) {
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
      return;
    }

    // Only if user is bowling, open the tactical bowling planner for captaincy
    const initialPlan = generateSmartPlan(
      activeInnings.bowlers,
      activeInnings.overs,
      "balanced"
    );
    setCustomBowlingPlan(initialPlan);
    setBowlingPreset("balanced");
    setShowBowlingPlannerModal(true);
  };

  const handleApplyPreset = (preset: "balanced" | "pace" | "spin") => {
    if (!activeInnings) return;
    soundEngine.playPopSound(600);
    setBowlingPreset(preset);
    const updated = generateSmartPlan(
      activeInnings.bowlers,
      activeInnings.overs,
      preset
    );
    setCustomBowlingPlan(updated);
  };

  const handleUpdateOverBowler = (overIdx: number, bowlerIdx: number) => {
    soundEngine.playPopSound(500);
    const updated = [...customBowlingPlan];
    updated[overIdx] = bowlerIdx;
    setCustomBowlingPlan(updated);
  };

  const handleExecutePlannedSimulation = () => {
    if (!activeInnings) return;
    soundEngine.playSoldFanfare(true);
    setShowBowlingPlannerModal(false);

    if (currentInningsNum === 1 && innings1) {
      const next = simulateInningsWithBowlingPlan(innings1, customBowlingPlan, aggression);
      setInnings1(next);
      setAutoPlay(false);
      startInnings2(next.score + 1);
    } else if (innings2) {
      const next = simulateInningsWithBowlingPlan(innings2, customBowlingPlan, aggression);
      setInnings2(next);
      setAutoPlay(false);
      finishMatch(next);
    }
  };

  const startInnings2 = (targetScore?: number) => {
    if (!innings1) return;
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
    if (currentInningsNum === 1 && innings1) {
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
    if (currentInningsNum === 1 && innings1) {
      const updated = selectNextBowler(innings1, chosenIndex);
      setInnings1(updated);
    } else if (innings2) {
      const updated = selectNextBowler(innings2, chosenIndex);
      setInnings2(updated);
    }
  };

  // Apply Impact Player with Real IPL Rules
  const handleApplyImpactSub = () => {
    if (!selectedOutgoingPlayer || !selectedImpactPlayer || !activeInnings) return;
    soundEngine.playSoldFanfare(true);
    setShowImpactModal(false);
    setImpactPlayerUsed(true);

    const isUserHome = userTeam === homeTeam.name;
    const currentXI = isUserHome ? [...activeHomeXI] : [...activeAwayXI];

    // Update active XI for match carry-over
    const replacedIdx = currentXI.findIndex(
      (p) => p.name.toLowerCase() === selectedOutgoingPlayer.toLowerCase()
    );
    if (replacedIdx !== -1) {
      currentXI[replacedIdx] = {
        ...selectedImpactPlayer,
        isImpactSub: true,
      };
      if (isUserHome) setActiveHomeXI(currentXI);
      else setActiveAwayXI(currentXI);
    }

    if (currentInningsNum === 1 && innings1) {
      const updated = replaceWithImpactSub(
        innings1,
        selectedOutgoingPlayer,
        selectedImpactPlayer,
        isUserBatting
      );
      setInnings1(updated);
    } else if (innings2) {
      const updated = replaceWithImpactSub(
        innings2,
        selectedOutgoingPlayer,
        selectedImpactPlayer,
        isUserBatting
      );
      setInnings2(updated);
    }
  };

  const finishMatch = (finalInn2?: InningsState) => {
    const inn2 = finalInn2 || innings2;
    if (!inn2 || !innings1) return;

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

  const glass =
    "liquid-glass rounded-3xl p-5 sm:p-6 shadow-xl text-gray-900 border border-white/80";

  // -------------------------------------------------------------
  // RENDER 1: OFFICIAL COIN TOSS CEREMONY SCREEN
  // -------------------------------------------------------------
  if (!tossCompleted) {
    const userStartingXI = userTeam === homeTeam.name ? activeHomeXI : activeAwayXI;
    const opponentTeam = userTeam === homeTeam.name ? awayTeam.name : homeTeam.name;

    return (
      <div className="w-full max-w-2xl mx-auto space-y-6 text-center animate-in fade-in zoom-in-95 font-sans">
        <div className={`${glass} rounded-3xl p-6 sm:p-8 shadow-xl space-y-6 relative overflow-hidden`}>
          {/* Header */}
          <div className="border-b border-black/[0.06] pb-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-100 border border-amber-300 text-[10px] font-bold uppercase tracking-wider text-amber-800 mb-2">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              The Official Toss Ceremony
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
              {matchTitle} • Match Day
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Venue: <span className="font-bold text-gray-800">{venue}</span>
            </p>
          </div>

          {/* Teams Face-Off */}
          <div className="flex items-center justify-around gap-4 py-2">
            <div className="flex flex-col items-center gap-2 max-w-[140px] text-center">
              <div className="w-18 h-18 rounded-2xl bg-white border border-black/[0.06] p-2.5 shadow-sm flex items-center justify-center hover:scale-105 transition-transform">
                <img src={teamLogos[homeTeam.name]} className="w-full h-full object-contain" alt="" />
              </div>
              <span className="text-xs font-bold text-gray-900 tracking-wider uppercase leading-tight">{homeTeam.name}</span>
              {homeTeam.name === userTeam && (
                <span className="text-[9px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                  YOU
                </span>
              )}
            </div>

            <div className="text-2xl font-black text-amber-500 italic tracking-widest">VS</div>

            <div className="flex flex-col items-center gap-2 max-w-[140px] text-center">
              <div className="w-18 h-18 rounded-2xl bg-white border border-black/[0.06] p-2.5 shadow-sm flex items-center justify-center hover:scale-105 transition-transform">
                <img src={teamLogos[awayTeam.name]} className="w-full h-full object-contain" alt="" />
              </div>
              <span className="text-xs font-bold text-gray-900 tracking-wider uppercase leading-tight">{awayTeam.name}</span>
              {awayTeam.name === userTeam && (
                <span className="text-[9px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                  YOU
                </span>
              )}
            </div>
          </div>

          {/* Coin Flip Interactive Stage */}
          <div className="p-6 rounded-3xl bg-black/[0.02] border border-black/[0.06] space-y-4">
            {/* Spinning Coin Visual */}
            <div className="flex justify-center py-2">
              <div
                className={`w-24 h-24 rounded-full bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 border-4 border-amber-300 shadow-[0_8px_30px_rgba(245,158,11,0.3)] flex items-center justify-center text-amber-950 font-black text-lg select-none transition-transform duration-700 ${isFlippingCoin ? "animate-spin scale-110" : ""
                  }`}
              >
                {coinResult ? (
                  <span className="uppercase tracking-widest text-sm font-extrabold">
                    {coinResult}
                  </span>
                ) : (
                  <Coins className="w-10 h-10 text-amber-900 opacity-90" />
                )}
              </div>
            </div>

            {!coinResult && (
              <div className="space-y-4">
                <p className="text-xs font-bold text-gray-600 uppercase tracking-wider">
                  Call the coin toss:
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    disabled={isFlippingCoin}
                    onClick={() => {
                      soundEngine.playPopSound(600);
                      setUserTossCall("heads");
                    }}
                    className={`px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border ${userTossCall === "heads"
                        ? "bg-amber-500 text-white border-amber-500 shadow-md scale-105"
                        : "bg-white text-gray-700 border-black/[0.06] hover:border-amber-400"
                      }`}
                  >
                    👑 HEADS
                  </button>
                  <button
                    disabled={isFlippingCoin}
                    onClick={() => {
                      soundEngine.playPopSound(600);
                      setUserTossCall("tails");
                    }}
                    className={`px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all border ${userTossCall === "tails"
                        ? "bg-amber-500 text-white border-amber-500 shadow-md scale-105"
                        : "bg-white text-gray-700 border-black/[0.06] hover:border-amber-400"
                      }`}
                  >
                    ⚡ TAILS
                  </button>
                </div>

                <button
                  disabled={!userTossCall || isFlippingCoin}
                  onClick={handleFlipCoin}
                  className={`w-full py-4 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${userTossCall && !isFlippingCoin
                      ? "bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white cursor-pointer shadow-md hover:scale-[1.01]"
                      : "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200 shadow-none"
                    }`}
                >
                  <Coins className="w-4 h-4" /> {isFlippingCoin ? "Flipping Coin..." : "Spin Coin Toss"}
                </button>
              </div>
            )}

            {/* Toss Outcome and Bat/Bowl Selection */}
            {coinResult && tossWinner && (
              <div className="space-y-4 animate-in fade-in">
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                  <span className="text-[10px] font-bold uppercase text-amber-700 tracking-wider block">
                    Coin Outcome: {coinResult.toUpperCase()}
                  </span>
                  <h3 className="text-base font-bold text-gray-900 mt-0.5">
                    {tossWinner === userTeam ? "🎉 You Won the Toss!" : `Opponent (${tossWinner}) Won the Toss`}
                  </h3>
                </div>

                {/* If user won, user selects Bat or Bowl */}
                {tossWinner === userTeam && !tossDecision && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-gray-600 uppercase tracking-wider">
                      Choose Your Strategy:
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleUserChooseDecision("bat")}
                        className="py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs uppercase tracking-widest shadow-md hover:scale-105 transition flex items-center justify-center gap-2"
                      >
                        🏏 Bat First (Set Target)
                      </button>
                      <button
                        onClick={() => handleUserChooseDecision("bowl")}
                        className="py-4 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white font-bold text-xs uppercase tracking-widest shadow-md hover:scale-105 transition flex items-center justify-center gap-2"
                      >
                        ⚡ Bowl First (Chase)
                      </button>
                    </div>
                  </div>
                )}

                {/* Toss Result Finalized */}
                {tossDecision && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs">
                      {tossDescription}
                    </div>

                    <button
                      onClick={handleStartMatchAfterToss}
                      className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-md hover:scale-[1.01] transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" /> Take the Field (Start Match)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!activeInnings) return null;

  const striker = activeInnings.batters[activeInnings.strikerIndex];
  const nonStriker = activeInnings.batters[activeInnings.nonStrikerIndex];
  const bowler = activeInnings.bowlers[activeInnings.currentBowlerIndex] || activeInnings.bowlers[0];

  const currentRunRate = +(
    activeInnings.score / Math.max(0.1, activeInnings.overs + activeInnings.balls / 6)
  ).toFixed(2);

  const requiredRate =
    activeInnings.target && !activeInnings.isCompleted
      ? +(
        Math.max(0, activeInnings.target - activeInnings.score) /
        Math.max(0.1, (120 - (activeInnings.overs * 6 + activeInnings.balls)) / 6)
      ).toFixed(2)
      : null;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4 animate-in fade-in text-left font-sans">
      {/* Top TV Broadcast Match Score Bug */}
      <div className={`${glass} rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden`}>
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
              ● LIVE • Innings {currentInningsNum} of 2
            </span>
            <span className="text-xs font-semibold text-gray-500">{matchTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewScorecardModal(true)}
              className="text-[10px] font-bold text-gray-700 bg-black/[0.04] hover:bg-black/[0.08] border border-black/[0.06] px-3 py-1 rounded-full shadow-xs transition uppercase tracking-wider"
            >
              Full Scorecard
            </button>
            <span className="text-xs font-semibold text-gray-400">{venue.split(",")[0]}</span>
          </div>
        </div>

        {/* Live Score Display */}
        <div className="flex items-center justify-between gap-4">
          {/* Batting Team */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-13 h-13 rounded-2xl bg-white border border-black/[0.06] flex items-center justify-center p-2 shadow-xs">
              <img
                src={teamLogos[activeInnings.battingTeam]}
                className="w-full h-full object-contain"
                alt=""
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-gray-900 truncate leading-tight uppercase tracking-wider">
                {activeInnings.battingTeam}
              </h2>
              <p className="text-[10px] text-amber-700 font-bold uppercase tracking-wider">
                Batting {activeInnings.battingTeam === userTeam ? "(YOU)" : ""}
              </p>
            </div>
          </div>

          {/* Big Score Center */}
          <div className="text-center shrink-0">
            <div className="text-[48px] sm:text-[62px] font-extrabold text-gray-900 tabular-nums leading-none tracking-tight">
              {activeInnings.score}/{activeInnings.wickets}
            </div>
            <div className="text-xs font-bold text-gray-400 mt-1 tabular-nums tracking-wider uppercase">
              ({activeInnings.overs}.{activeInnings.balls} / 20.0 ov)
            </div>
          </div>

          {/* Bowling Team / Target */}
          <div className="flex items-center justify-end gap-3 min-w-0 text-right">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-gray-900 truncate leading-tight uppercase tracking-wider">
                {activeInnings.bowlingTeam}
              </h2>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                Bowling {activeInnings.bowlingTeam === userTeam ? "(YOU)" : ""}
              </p>
            </div>
            <div className="w-13 h-13 rounded-2xl bg-white border border-black/[0.06] flex items-center justify-center p-2 shadow-xs">
              <img
                src={teamLogos[activeInnings.bowlingTeam]}
                className="w-full h-full object-contain"
                alt=""
              />
            </div>
          </div>
        </div>

        {/* Rates & Target Bar */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-black/[0.06] text-xs font-semibold tracking-wider">
          <span className="text-gray-500">
            CRR: <span className="text-gray-900 tabular-nums font-bold">{currentRunRate}</span>
          </span>
          {activeInnings.target && (
            <span className="text-amber-800 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full text-[11px] font-bold uppercase">
              Target: {activeInnings.target} (Need{" "}
              {Math.max(0, activeInnings.target - activeInnings.score)} off{" "}
              {Math.max(0, 120 - (activeInnings.overs * 6 + activeInnings.balls))} balls)
            </span>
          )}
          {requiredRate && (
            <span className="text-red-600">
              RRR: <span className="tabular-nums font-bold">{requiredRate}</span>
            </span>
          )}
        </div>

        {/* Win Predictor TV Momentum Bar */}
        <div className="mt-3 pt-3 border-t border-black/[0.06] space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
            <div className="flex items-center gap-1.5 text-gray-900">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: teamColors[activeInnings.battingTeam] || "#f59e0b" }} />
              <span className="truncate max-w-[110px] sm:max-w-none">{activeInnings.battingTeam}</span>
              <span className="text-amber-700 font-extrabold">{winProbability.batWinPct}%</span>
            </div>
            <span className="text-[9px] font-bold text-gray-400 tracking-widest uppercase">
              Win Predictor
            </span>
            <div className="flex items-center gap-1.5 text-gray-900">
              <span className="text-blue-700 font-extrabold">{winProbability.bowlWinPct}%</span>
              <span className="truncate max-w-[110px] sm:max-w-none">{activeInnings.bowlingTeam}</span>
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: teamColors[activeInnings.bowlingTeam] || "#6366f1" }} />
            </div>
          </div>
          <div className="w-full h-2.5 rounded-full bg-gray-200 overflow-hidden flex shadow-inner">
            <div
              className="h-full transition-all duration-500 rounded-l-full"
              style={{
                width: `${winProbability.batWinPct}%`,
                backgroundColor: teamColors[activeInnings.battingTeam] || "#f59e0b",
              }}
            />
            <div
              className="h-full transition-all duration-500 rounded-r-full"
              style={{
                width: `${winProbability.bowlWinPct}%`,
                backgroundColor: teamColors[activeInnings.bowlingTeam] || "#6366f1",
              }}
            />
          </div>
        </div>
      </div>

      {/* Broadcast Big Moment Alert Banner */}
      {lastBigEvent && (
        <div className="w-full animate-event-pop">
          <div
            className={`p-3.5 rounded-2xl border text-center shadow-md flex items-center justify-between px-6 ${lastBigEvent.type === "six"
                ? "bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-amber-950 border-amber-300 font-extrabold shadow-amber-500/20"
                : lastBigEvent.type === "four"
                  ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-blue-400 font-bold shadow-blue-500/20"
                  : "bg-gradient-to-r from-red-500 to-rose-600 text-white border-red-400 font-bold shadow-red-500/20"
              }`}
          >
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider flex items-center gap-2">
              {lastBigEvent.type === "six" ? "💥" : lastBigEvent.type === "four" ? "⚡" : "🔴"} {lastBigEvent.text}
            </span>
            {lastBigEvent.subText && (
              <span className="text-[10px] sm:text-xs uppercase font-bold opacity-90">
                {lastBigEvent.subText}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Center Stage: On-Field Batsmen & Bowler Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* On-Strike Batter */}
        <div className="liquid-glass-amber rounded-2xl p-4 text-left border border-amber-300 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Striker
            </span>
            <span className="text-[10px] font-bold text-amber-700">
              ★ {striker?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-bold text-gray-900 truncate">
              {striker?.player.name} *
            </h3>
            {striker?.isImpactSub && (
              <span className="text-[8px] font-bold text-purple-800 bg-purple-100 border border-purple-300 px-1.5 rounded">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-amber-200">
            <span className="text-2xl font-extrabold text-amber-900 tabular-nums">
              {striker?.runs} <span className="text-xs text-amber-700 font-normal">({striker?.balls})</span>
            </span>
            <span className="text-[10px] text-amber-800 font-medium">
              4s: {striker?.fours} | 6s: {striker?.sixes}
            </span>
          </div>
        </div>

        {/* Non-Striker Batter */}
        <div className={`${glass} rounded-2xl p-4 text-left`}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">
              Non-Striker
            </span>
            <span className="text-[10px] font-semibold text-gray-400">
              ★ {nonStriker?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-semibold text-gray-800 truncate">
              {nonStriker?.player.name}
            </h3>
            {nonStriker?.isImpactSub && (
              <span className="text-[8px] font-bold text-purple-800 bg-purple-100 border border-purple-300 px-1.5 rounded">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/[0.06]">
            <span className="text-2xl font-bold text-gray-800 tabular-nums">
              {nonStriker?.runs} <span className="text-xs text-gray-400 font-normal">({nonStriker?.balls})</span>
            </span>
            <span className="text-[10px] text-gray-400 font-medium">
              4s: {nonStriker?.fours} | 6s: {nonStriker?.sixes}
            </span>
          </div>
        </div>

        {/* Current Bowler */}
        <div className="liquid-glass-cyan rounded-2xl p-4 text-left border border-cyan-300 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-800 flex items-center gap-1">
              Current Bowler
              {isUserBowling && (
                <button
                  onClick={() => setShowNextBowlerModal(true)}
                  className="text-[9px] text-cyan-900 underline font-bold ml-1"
                >
                  Change
                </button>
              )}
            </span>
            <span className="text-[10px] font-bold text-cyan-700">
              ★ {bowler?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-bold text-gray-900 truncate">
              {bowler?.player.name}
            </h3>
            {bowler?.isImpactSub && (
              <span className="text-[8px] font-bold text-purple-800 bg-purple-100 border border-purple-300 px-1.5 rounded">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-cyan-200">
            <span className="text-2xl font-extrabold text-cyan-900 tabular-nums">
              {bowler?.wickets}-{bowler?.runsConceded}
            </span>
            <span className="text-[10px] text-cyan-800 tabular-nums font-medium">
              {bowler?.overs}.{bowler?.ballsInCurrentOver} ov (Max 4)
            </span>
          </div>
        </div>
      </div>

      {/* Over Timeline Balls */}
      <div className={`${glass} rounded-2xl p-3.5 flex items-center justify-between`}>
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
          This Over:
        </span>
        <div className="flex items-center gap-2">
          {activeInnings.currentOverBalls.length > 0 ? (
            activeInnings.currentOverBalls.map((b, i) => {
              const isW = b === "W";
              const isSix = b === "6";
              const isFour = b === "4";
              const isDot = b === "0" || b === ".";
              return (
                <div
                  key={i}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shadow-xs ${isW
                      ? "bg-red-500 text-white animate-bounce shadow-red-500/40"
                      : isSix
                        ? "bg-purple-600 text-white shadow-purple-500/40"
                        : isFour
                          ? "bg-blue-500 text-white shadow-blue-500/40"
                          : isDot
                            ? "bg-gray-100 text-gray-500 border border-gray-200"
                            : "bg-amber-400 text-amber-950 font-bold"
                    }`}
                >
                  {b}
                </div>
              );
            })
          ) : (
            <span className="text-xs text-gray-400 italic">New over starting...</span>
          )}
        </div>
      </div>

      {/* TACTICAL CONTROLS & IMPACT PLAYER LAUNCHER */}
      <div className={`${glass} rounded-3xl p-4 sm:p-5 space-y-3`}>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-600 flex items-center gap-1">
            {isUserBatting ? "Batting Intent (You Batting):" : "Bowling Delivery & Length (You Bowling):"}
          </span>
          <div className="flex items-center gap-2">
            {isUserBowling && (
              <button
                onClick={() => setShowNextBowlerModal(true)}
                className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1 rounded-full transition flex items-center gap-1 uppercase tracking-wider"
              >
                Change Bowler
              </button>
            )}

            {/* Impact Player Launcher Button */}
            <button
              onClick={() => setShowImpactModal(true)}
              className={`text-[10px] font-bold px-3 py-1 rounded-full transition flex items-center gap-1 border shadow-xs uppercase tracking-wider ${impactPlayerUsed
                  ? "text-gray-400 bg-gray-100 border-gray-200 cursor-not-allowed"
                  : "text-purple-800 bg-purple-100 hover:bg-purple-200 border-purple-300 ring-2 ring-purple-400/20 cursor-pointer"
                }`}
            >
              <Zap className="w-3 h-3 text-purple-600" />
              ⚡ Impact Player ({impactPlayerUsed ? "Activated" : "Available"})
            </button>

            <button
              onClick={() => setShowTimeoutModal(true)}
              className="text-[10px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-3 py-1 rounded-full transition uppercase tracking-wider"
            >
              Strategic Timeout
            </button>
          </div>
        </div>

        {/* Tactics Grid: Batting vs Bowling */}
        {isUserBatting ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: "defend", label: "Defend", icon: Shield, color: "text-emerald-600", desc: "Low Risk" },
                { id: "rotate", label: "Rotate Strike", icon: RotateCcw, color: "text-blue-600", desc: "Balanced" },
                { id: "attack", label: "Attack", icon: Zap, color: "text-amber-600", desc: "Boundaries" },
                { id: "sixes", label: "Smash 6s", icon: Flame, color: "text-red-600", desc: "Max Risk" },
              ] as const
            ).map(({ id, label, icon: Icon, color, desc }) => (
              <button
                key={id}
                onClick={() => {
                  soundEngine.playPopSound(500);
                  setAggression(id);
                }}
                className={`p-2.5 rounded-2xl border transition-all text-left active:scale-95 ${aggression === id
                    ? "bg-amber-50 text-gray-900 border-amber-400 shadow-sm scale-[1.01]"
                    : "bg-white border-black/[0.06] text-gray-700 hover:bg-black/[0.01]"
                  }`}
              >
                <div className="mb-1"><Icon className={`w-4 h-4 ${aggression === id ? "text-amber-600" : color}`} /></div>
                <div className="text-[11px] font-bold truncate leading-tight uppercase tracking-wider">{label}</div>
                <div className={`text-[9px] ${aggression === id ? "text-amber-800 font-semibold" : "text-gray-400"}`}>
                  {desc}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: "good_length", label: "Good Length", icon: Shield, color: "text-blue-600", desc: "Tight Line & Dots" },
                { id: "bouncer", label: "Bouncer", icon: Flame, color: "text-orange-600", desc: "Short / Top Edge" },
                { id: "yorker", label: "Yorker", icon: Zap, color: "text-red-600", desc: "Toe-Crusher" },
                { id: "slower_ball", label: "Slower Ball", icon: RotateCcw, color: "text-purple-600", desc: "Knuckle / Deception" },
              ] as const
            ).map(({ id, label, icon: Icon, color, desc }) => (
              <button
                key={id}
                onClick={() => {
                  soundEngine.playPopSound(500);
                  setBowlingTactic(id);
                }}
                className={`p-2.5 rounded-2xl border transition-all text-left active:scale-95 ${bowlingTactic === id
                    ? "bg-blue-50 text-gray-900 border-blue-400 shadow-sm scale-[1.01]"
                    : "bg-white border-black/[0.06] text-gray-700 hover:bg-black/[0.01]"
                  }`}
              >
                <div className="mb-1"><Icon className={`w-4 h-4 ${bowlingTactic === id ? "text-blue-600" : color}`} /></div>
                <div className="text-[11px] font-bold truncate leading-tight uppercase tracking-wider">{label}</div>
                <div className={`text-[9px] ${bowlingTactic === id ? "text-blue-800 font-semibold" : "text-gray-400"}`}>
                  {desc}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Action Simulation Execution Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-2 border-t border-black/[0.06]">
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleNextBall}
            className="py-3 sm:py-3.5 px-3 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest shadow-md flex items-center justify-center gap-1.5 transition active:scale-95 sm:flex-1"
          >
            <Play className="w-4 h-4 fill-current" /> Next Ball
          </button>
          <button
            onClick={() => setAutoPlay(!autoPlay)}
            className={`py-3 sm:py-3.5 px-3 rounded-2xl text-xs font-bold uppercase tracking-wider border transition flex items-center justify-center gap-1.5 active:scale-95 ${autoPlay
                ? "bg-red-600 text-white border-red-500 shadow-sm"
                : "bg-black/[0.04] text-gray-700 border-black/[0.06] hover:bg-black/[0.08]"
              }`}
          >
            <FastForward className="w-4 h-4" /> {autoPlay ? "Pause Auto" : "Auto-Play"}
          </button>
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleSimOver}
            className="py-3 sm:py-3.5 px-3 bg-black/[0.04] hover:bg-black/[0.08] border border-black/[0.06] text-gray-700 rounded-2xl text-xs font-bold uppercase tracking-wider transition active:scale-95"
          >
            Sim Over
          </button>
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleOpenBowlingPlannerOrSim}
            className="py-3 sm:py-3.5 px-3 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition active:scale-95 shadow-sm"
          >
            Sim Innings
          </button>
        </div>
      </div>

      {/* Live Ball-by-Ball Commentary Stream */}
      <div className={`${glass} rounded-3xl p-5 text-left space-y-3`}>
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-2">
          <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Live Commentary
          </span>
          <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">
            {matchTitle}
          </span>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {activeInnings.recentCommentary.map((c, i) => (
            <div
              key={i}
              className={`p-2.5 rounded-xl text-xs leading-relaxed ${i === 0
                  ? "bg-amber-50 border border-amber-200 text-amber-900 font-semibold shadow-xs"
                  : "bg-black/[0.02] text-gray-700 border border-black/[0.04]"
                }`}
            >
              {c}
            </div>
          ))}
        </div>
      </div>

      {/* -------------------------------------------------------------
          MODAL: TACTICAL BOWLING STRATEGY & OVER ASSIGNMENTS
         ------------------------------------------------------------- */}
      {showBowlingPlannerModal && activeInnings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md px-3 sm:px-4 py-4 sm:py-8 overflow-y-auto font-sans">
          <div className="liquid-glass rounded-3xl p-5 sm:p-6 max-w-3xl w-full text-left space-y-4 shadow-2xl border border-white/80 animate-in fade-in zoom-in-95 text-gray-900 max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 block">
                  Bowling Strategy
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-gray-900">
                  {activeInnings.bowlingTeam} Overs Plan
                </h3>
              </div>
              <button
                onClick={() => setShowBowlingPlannerModal(false)}
                className="w-8 h-8 rounded-full bg-black/[0.05] hover:bg-black/[0.1] flex items-center justify-center text-gray-500 hover:text-gray-900 transition text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-gray-500 mr-1">Presets:</span>
              <button
                type="button"
                onClick={() => handleApplyPreset("balanced")}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition active:scale-95 ${bowlingPreset === "balanced"
                    ? "bg-gray-900 text-white border-gray-900 shadow-xs"
                    : "bg-white border-black/[0.08] text-gray-700 hover:bg-gray-50"
                  }`}
              >
                Balanced
              </button>

              <button
                type="button"
                onClick={() => handleApplyPreset("pace")}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition active:scale-95 ${bowlingPreset === "pace"
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-white border-black/[0.08] text-gray-700 hover:bg-gray-50"
                  }`}
              >
                Pace Heavy
              </button>

              <button
                type="button"
                onClick={() => handleApplyPreset("spin")}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition active:scale-95 ${bowlingPreset === "spin"
                    ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                    : "bg-white border-black/[0.08] text-gray-700 hover:bg-gray-50"
                  }`}
              >
                Spin Heavy
              </button>
            </div>

            {/* Live Quota Bar */}
            <div className="p-3 rounded-2xl bg-gray-50/80 border border-black/[0.06] space-y-1.5">
              <div className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                Bowler Quota (Max 4 overs)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeInnings.bowlers.map((bw, bIdx) => {
                  const allocatedOvers = customBowlingPlan.filter((pIdx, oIdx) => oIdx >= activeInnings.overs && pIdx === bIdx).length + bw.overs;
                  const isFull = allocatedOvers === 4;
                  const isOver = allocatedOvers > 4;

                  return (
                    <span
                      key={bIdx}
                      className={`px-2.5 py-1 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${isOver
                          ? "bg-red-50 border-red-300 text-red-700"
                          : isFull
                            ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                            : "bg-white border-black/[0.06] text-gray-700"
                        }`}
                    >
                      <span className="font-bold">{bw.player.name}</span>
                      <span className="font-mono text-[11px] opacity-75">{allocatedOvers}/4</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* 3 Match Phase Segments */}
            <div className="space-y-3">
              {/* PHASE 1: POWERPLAY (OVERS 1-6) */}
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-gray-800 uppercase tracking-wider px-1">
                  Powerplay (Overs 1 – 6)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {[0, 1, 2, 3, 4, 5].map((overIdx) => {
                    const isAlreadyBowled = overIdx < activeInnings.overs;
                    const assignedBowlerIdx = customBowlingPlan[overIdx] ?? 0;
                    const isConsecutive = overIdx > 0 && assignedBowlerIdx === customBowlingPlan[overIdx - 1];

                    return (
                      <div
                        key={overIdx}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 shadow-xs ${isAlreadyBowled
                            ? "bg-gray-100 border-gray-200 opacity-60 text-gray-500"
                            : isConsecutive
                              ? "bg-red-50 border-red-300 text-red-900"
                              : "bg-white border-black/[0.06]"
                          }`}
                      >
                        <span className="text-xs font-bold text-gray-500 shrink-0 w-12">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-medium text-gray-500 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-semibold bg-transparent text-gray-900 focus:outline-none cursor-pointer truncate"
                          >
                            {activeInnings.bowlers.map((b, bIdx) => (
                              <option key={bIdx} value={bIdx}>
                                {b.player.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* PHASE 2: MIDDLE OVERS (OVERS 7-15) */}
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-gray-800 uppercase tracking-wider px-1">
                  Middle Overs (Overs 7 – 15)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {[6, 7, 8, 9, 10, 11, 12, 13, 14].map((overIdx) => {
                    const isAlreadyBowled = overIdx < activeInnings.overs;
                    const assignedBowlerIdx = customBowlingPlan[overIdx] ?? 0;
                    const isConsecutive = overIdx > 0 && assignedBowlerIdx === customBowlingPlan[overIdx - 1];

                    return (
                      <div
                        key={overIdx}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 shadow-xs ${isAlreadyBowled
                            ? "bg-gray-100 border-gray-200 opacity-60 text-gray-500"
                            : isConsecutive
                              ? "bg-red-50 border-red-300 text-red-900"
                              : "bg-white border-black/[0.06]"
                          }`}
                      >
                        <span className="text-xs font-bold text-gray-500 shrink-0 w-12">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-medium text-gray-500 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-semibold bg-transparent text-gray-900 focus:outline-none cursor-pointer truncate"
                          >
                            {activeInnings.bowlers.map((b, bIdx) => (
                              <option key={bIdx} value={bIdx}>
                                {b.player.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* PHASE 3: DEATH OVERS (OVERS 16-20) */}
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-gray-800 uppercase tracking-wider px-1">
                  Death Overs (Overs 16 – 20)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {[15, 16, 17, 18, 19].map((overIdx) => {
                    const isAlreadyBowled = overIdx < activeInnings.overs;
                    const assignedBowlerIdx = customBowlingPlan[overIdx] ?? 0;
                    const isConsecutive = overIdx > 0 && assignedBowlerIdx === customBowlingPlan[overIdx - 1];

                    return (
                      <div
                        key={overIdx}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 shadow-xs ${isAlreadyBowled
                            ? "bg-gray-100 border-gray-200 opacity-60 text-gray-500"
                            : isConsecutive
                              ? "bg-red-50 border-red-300 text-red-900"
                              : "bg-white border-black/[0.06]"
                          }`}
                      >
                        <span className="text-xs font-bold text-gray-500 shrink-0 w-12">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-medium text-gray-500 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-semibold bg-transparent text-gray-900 focus:outline-none cursor-pointer truncate"
                          >
                            {activeInnings.bowlers.map((b, bIdx) => (
                              <option key={bIdx} value={bIdx}>
                                {b.player.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Execution Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-black/[0.06]">
              <button
                type="button"
                onClick={() => setShowBowlingPlannerModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-500 hover:text-gray-800 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecutePlannedSimulation}
                className="px-6 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs uppercase tracking-wider shadow-sm active:scale-95 transition"
              >
                Simulate Innings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODAL: IMPACT PLAYER ACTIVATION (BCCI RULES)
         ------------------------------------------------------------- */}
      {showImpactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md px-4 py-8 overflow-y-auto font-sans">
          <div className="liquid-glass rounded-3xl p-6 max-w-xl w-full text-left space-y-4 shadow-2xl border border-white/80 animate-in fade-in zoom-in-95 text-gray-900">
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-purple-100 border border-purple-300 flex items-center justify-center text-purple-700 font-bold shadow-xs">
                  ⚡
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-gray-900 uppercase tracking-tight">
                    BCCI Official Impact Player Substitution
                  </h3>
                  <p className="text-xs text-gray-500">
                    Replace 1 player in your active lineup with a nominated substitute.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowImpactModal(false)}
                className="w-7 h-7 rounded-full bg-black/[0.05] hover:bg-black/[0.1] flex items-center justify-center text-gray-500 hover:text-gray-900 transition text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Rule Banner */}
            <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-900 space-y-1">
              <div className="font-bold flex items-center gap-1 text-purple-800 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                Real IPL Impact Rule:
              </div>
              <p className="text-[11px] text-purple-800/80 leading-tight">
                • 1 substitution per team per match. Replaced player cannot return.
                <br />
                • If Starting XI had 4 Overseas players, you can only bring in an Indian substitute.
                <br />
                • Replaced player stats stay permanently on scorecard. An incoming bowler gets full 4 overs.
              </p>
            </div>

            {/* Step 1: Select Incoming Substitute */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-purple-900 mb-2">
                1. Select Incoming Impact Substitute (from 4 Nominated):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {userNominatedSubs.map((sub) => {
                  const check = canUseImpactPlayer(userActiveXI, sub);
                  const isSelected = selectedImpactPlayer?.name === sub.name;
                  return (
                    <button
                      key={sub.name}
                      disabled={!check.allowed || impactPlayerUsed}
                      onClick={() => {
                        soundEngine.playPopSound(600);
                        setSelectedImpactPlayer(sub);
                      }}
                      className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between ${isSelected
                          ? "bg-purple-600 text-white border-purple-600 shadow-md scale-[1.02]"
                          : check.allowed
                            ? "bg-white border-purple-200 hover:border-purple-400 text-gray-900 shadow-xs"
                            : "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                        }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-xs uppercase truncate">{sub.name}</span>
                          {sub.overseas && (
                            <span className="text-[8px] font-bold bg-blue-100 text-blue-800 border border-blue-300 px-1 rounded">
                              OS
                            </span>
                          )}
                        </div>
                        <span className={`text-[10px] ${isSelected ? "text-purple-100" : "text-gray-400"}`}>
                          {sub.role}
                        </span>
                        {!check.allowed && (
                          <span className="text-[8px] text-red-600 block font-bold">
                            Ineligible (4 OS in XI)
                          </span>
                        )}
                      </div>
                      <span className={`text-sm font-extrabold ${isSelected ? "text-white" : "text-purple-700"}`}>
                        ★{sub.rating}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select Outgoing Player */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                2. Select Active Player Being Replaced:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {userActiveXI.map((p) => {
                  const isSelected = selectedOutgoingPlayer === p.name;
                  return (
                    <button
                      key={p.name}
                      onClick={() => {
                        soundEngine.playPopSound(600);
                        setSelectedOutgoingPlayer(p.name);
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs transition ${isSelected
                          ? "bg-amber-500 text-white border-amber-500 font-bold shadow-xs"
                          : "bg-white border-black/[0.06] hover:border-amber-400 text-gray-800"
                        }`}
                    >
                      <div className="font-bold truncate text-[11px]">{p.name}</div>
                      <span className={`text-[9px] ${isSelected ? "text-amber-100" : "text-gray-400"}`}>
                        {p.role} {p.overseas ? "(OS)" : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Confirmation */}
            <button
              disabled={!selectedIncomingAndOutgoing(selectedImpactPlayer, selectedOutgoingPlayer) || impactPlayerUsed}
              onClick={handleApplyImpactSub}
              className={`w-full py-4 rounded-2xl font-bold text-xs uppercase tracking-widest shadow-md transition flex items-center justify-center gap-1.5 ${selectedIncomingAndOutgoing(selectedImpactPlayer, selectedOutgoingPlayer) && !impactPlayerUsed
                  ? "bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white hover:scale-[1.01] cursor-pointer"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200 shadow-none"
                }`}
            >
              <Zap className="w-4 h-4 fill-current" /> Confirm Impact Player Substitution
            </button>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODAL: NEXT BATTER SELECTION (UPON WICKET)
         ------------------------------------------------------------- */}
      {showNextBatterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md px-4 font-sans">
          <div className="liquid-glass rounded-3xl p-6 max-w-md w-full text-left space-y-4 shadow-2xl border border-white/80 animate-in fade-in zoom-in-95 text-gray-900">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 block">
                Wicket Fallen!
              </span>
              <h3 className="text-lg font-extrabold text-gray-900 tracking-tight">
                Choose Next Batsman to take Crease
              </h3>
              <p className="text-xs text-gray-500">
                Select your incoming batsman from the available players in your Playing XI.
              </p>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {activeInnings.batters.map((b, idx) => {
                const currentStrikerName = activeInnings.batters[activeInnings.strikerIndex]?.player.name;
                const currentNonStrikerName = activeInnings.batters[activeInnings.nonStrikerIndex]?.player.name;
                const isCurrentlyBatting =
                  idx === activeInnings.strikerIndex ||
                  idx === activeInnings.nonStrikerIndex ||
                  b.player.name === currentStrikerName ||
                  b.player.name === currentNonStrikerName;

                if (
                  b.isOut ||
                  Boolean(b.dismissal) ||
                  b.subbedOut ||
                  isCurrentlyBatting ||
                  (b.balls > 0 && !isCurrentlyBatting)
                )
                  return null;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectNextBatsman(idx)}
                    className="w-full p-3 rounded-2xl bg-white border border-black/[0.06] hover:border-amber-400 flex items-center justify-between text-xs transition shadow-xs hover:scale-[1.01]"
                  >
                    <div className="text-left">
                      <div className="font-bold text-gray-900">{b.player.name}</div>
                      <span className="text-[10px] text-gray-400">{b.player.role}</span>
                    </div>
                    <span className="text-sm font-extrabold text-amber-700">
                      ★{b.player.rating}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODAL: NEXT BOWLER SELECTION (BETWEEN OVERS)
         ------------------------------------------------------------- */}
      {showNextBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md px-4 font-sans">
          <div className="liquid-glass rounded-3xl p-6 max-w-md w-full text-left space-y-4 shadow-2xl border border-white/80 animate-in fade-in zoom-in-95 text-gray-900">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">
                Over Completed
              </span>
              <h3 className="text-lg font-extrabold text-gray-900 tracking-tight">
                Select Bowler for Over {activeInnings.overs + 1}
              </h3>
              <p className="text-xs text-gray-500">
                Pick an eligible bowler (max 4 overs, not consecutive overs).
              </p>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {activeInnings.bowlers.map((bw, idx) => {
                if (bw.subbedOut || bw.overs >= 4 || idx === activeInnings.lastBowlerIndex) return null;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectNextBowler(idx)}
                    className="w-full p-3 rounded-2xl bg-white border border-black/[0.06] hover:border-blue-400 flex items-center justify-between text-xs transition shadow-xs hover:scale-[1.01]"
                  >
                    <div className="text-left">
                      <div className="font-bold text-gray-900">{bw.player.name}</div>
                      <span className="text-[10px] text-gray-400">
                        {bw.overs} ov bowled ({bw.wickets}-{bw.runsConceded})
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-blue-700">
                      ★{bw.player.rating}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODAL: STRATEGIC TIMEOUT
         ------------------------------------------------------------- */}
      {showTimeoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md px-4 font-sans">
          <div className="liquid-glass rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl border border-white/80 animate-in fade-in zoom-in-95 text-gray-900">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center mx-auto text-amber-700 shadow-xs">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-extrabold text-gray-900">
              CEAT Strategic Time-Out (2:30 Min)
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Captains and coaches regroup! Assess pitch conditions, target run-rates, and execute tactical impact subs.
            </p>
            <button
              onClick={() => setShowTimeoutModal(false)}
              className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl text-xs font-bold uppercase tracking-wider transition shadow-sm"
            >
              Resume Match
            </button>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODAL: FULL MATCH SCORECARD
         ------------------------------------------------------------- */}
      {viewScorecardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md px-4 py-8 overflow-y-auto font-sans">
          <div className="liquid-glass rounded-3xl p-6 max-w-2xl w-full text-left space-y-4 shadow-2xl border border-white/80 animate-in fade-in zoom-in-95 text-gray-900">
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-gray-900">
                  Full Match Scorecard
                </h3>
                <p className="text-xs text-gray-500">{matchTitle} • {venue}</p>
              </div>
              <button
                onClick={() => setViewScorecardModal(false)}
                className="w-7 h-7 rounded-full bg-black/[0.05] hover:bg-black/[0.1] flex items-center justify-center text-gray-500 hover:text-gray-900 transition text-xs font-bold"
              >
                ✕
              </button>
            </div>

            {/* Innings 1 Scorecard */}
            {innings1 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between bg-amber-50/80 p-2.5 rounded-xl text-xs font-bold text-amber-900 border border-amber-200">
                  <span>{innings1.battingTeam} (Innings 1)</span>
                  <span className="font-extrabold text-sm">{innings1.score}/{innings1.wickets} ({innings1.overs}.{innings1.balls} ov)</span>
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {innings1.batters.map((b, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px] px-2.5 py-1.5 bg-white rounded-lg border border-black/[0.04]">
                      <div className="flex items-center gap-1 truncate max-w-[200px]">
                        <span className="font-bold text-gray-900">{b.player.name}</span>
                        {b.isImpactSub && <span className="text-[8px] bg-purple-100 text-purple-800 border border-purple-300 px-1 rounded font-bold uppercase">IMPACT</span>}
                        {b.subbedOut && <span className="text-[8px] bg-gray-100 text-gray-500 px-1 rounded font-bold uppercase">SUBBED OUT</span>}
                      </div>
                      <span className="text-gray-400 text-[10px]">{b.dismissal || (b.isOut ? "out" : "not out")}</span>
                      <span className="font-bold text-emerald-700 tabular-nums">{b.runs} ({b.balls}b, {b.fours}x4, {b.sixes}x6)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Innings 2 Scorecard */}
            {innings2 && (
              <div className="space-y-2 pt-2 border-t border-black/[0.06]">
                <div className="flex items-center justify-between bg-blue-50/80 p-2.5 rounded-xl text-xs font-bold text-blue-900 border border-blue-200">
                  <span>{innings2.battingTeam} (Innings 2)</span>
                  <span className="font-extrabold text-sm">{innings2.score}/{innings2.wickets} ({innings2.overs}.{innings2.balls} ov)</span>
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {innings2.batters.map((b, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px] px-2.5 py-1.5 bg-white rounded-lg border border-black/[0.04]">
                      <div className="flex items-center gap-1 truncate max-w-[200px]">
                        <span className="font-bold text-gray-900">{b.player.name}</span>
                        {b.isImpactSub && <span className="text-[8px] bg-purple-100 text-purple-800 border border-purple-300 px-1 rounded font-bold uppercase">IMPACT</span>}
                        {b.subbedOut && <span className="text-[8px] bg-gray-100 text-gray-500 px-1 rounded font-bold uppercase">SUBBED OUT</span>}
                      </div>
                      <span className="text-gray-400 text-[10px]">{b.dismissal || (b.isOut ? "out" : "not out")}</span>
                      <span className="font-bold text-emerald-700 tabular-nums">{b.runs} ({b.balls}b, {b.fours}x4, {b.sixes}x6)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function selectedIncomingAndOutgoing(sub: MatchPlayer | null, out: string | null): boolean {
  return sub !== null && out !== null && out.trim().length > 0;
}
