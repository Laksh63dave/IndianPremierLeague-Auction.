"use client";
import React, { useState, useEffect, useMemo } from "react";
import {
  Zap,
  Play,
  Clock,
  Award,
  FastForward,
  Shield,
  Flame,
  RotateCcw,
  Sparkles,
  Coins,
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

  // Match Event Animation Badge State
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

  // Win Predictor Calculation
  const winProbability = useMemo(() => {
    if (!activeInnings) return { batWinPct: 50, bowlWinPct: 50 };
    if (activeInnings.isCompleted) {
      if (currentInningsNum === 2) {
        const chased = activeInnings.score >= (activeInnings.target || 0);
        return chased ? { batWinPct: 100, bowlWinPct: 0 } : { batWinPct: 0, bowlWinPct: 100 };
      }
    }
    if (activeInnings.target) {
      const needed = Math.max(0, activeInnings.target - activeInnings.score);
      const ballsLeft = Math.max(1, 120 - (activeInnings.overs * 6 + activeInnings.balls));
      const wicketsInHand = Math.max(0, 10 - activeInnings.wickets);
      const reqRunRate = (needed / (ballsLeft / 6));

      let prob = 50 + (wicketsInHand - 5) * 6 - (reqRunRate - 8.5) * 7;
      prob = Math.max(5, Math.min(95, prob));
      return { batWinPct: Math.round(prob), bowlWinPct: Math.round(100 - prob) };
    } else {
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

  const handleApplyImpactSub = () => {
    if (!selectedOutgoingPlayer || !selectedImpactPlayer || !activeInnings) return;
    soundEngine.playSoldFanfare(true);
    setShowImpactModal(false);
    setImpactPlayerUsed(true);

    const isUserHome = userTeam === homeTeam.name;
    const currentXI = isUserHome ? [...activeHomeXI] : [...activeAwayXI];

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
      const isBattingSide = innings1.battingTeam === userTeam;
      const updated = replaceWithImpactSub(
        innings1,
        selectedOutgoingPlayer,
        selectedImpactPlayer,
        isBattingSide
      );
      setInnings1(updated);
    } else if (innings2) {
      const isBattingSide = innings2.battingTeam === userTeam;
      const updated = replaceWithImpactSub(
        innings2,
        selectedOutgoingPlayer,
        selectedImpactPlayer,
        isBattingSide
      );
      setInnings2(updated);
    }
  };

  const finishMatch = (inn2: InningsState) => {
    if (!innings1) return;
    const target = inn2.target || innings1.score + 1;
    const isChased = inn2.score >= target;
    const isTie = inn2.score === target - 1 && inn2.isCompleted;

    const winner = isTie
      ? "Super Over (Tied)"
      : isChased
        ? inn2.battingTeam
        : inn2.bowlingTeam;

    const resultSummary = isTie
      ? "Match tied! (Scores level)"
      : isChased
        ? `${inn2.battingTeam} won by ${10 - inn2.wickets} wickets`
        : `${inn2.bowlingTeam} won by ${target - 1 - inn2.score} runs`;

    const allBatters = [...innings1.batters, ...inn2.batters];
    const allBowlers = [...innings1.bowlers, ...inn2.bowlers];

    const bestBatter = [...allBatters].sort((a, b) => b.runs - a.runs)[0];
    const bestBowler = [...allBowlers].sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)[0];

    const isBowlerPOTM = bestBowler && bestBowler.wickets >= 3;
    const potmName = isBowlerPOTM ? bestBowler.player.name : bestBatter?.player.name || "Top Performer";
    const potmSummary = isBowlerPOTM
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

  // -------------------------------------------------------------
  // RENDER 1: OFFICIAL COIN TOSS CEREMONY SCREEN
  // -------------------------------------------------------------
  if (!tossCompleted) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-5 text-center font-sans">
        <div className="nb-card p-6 sm:p-8 space-y-6 border-3 border-black shadow-[6px_6px_0px_#000] bg-white">
          {/* Header */}
          <div className="border-b-2 border-black pb-4">
            <div className="nb-badge nb-badge-yellow mb-2 inline-flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 stroke-[2.5]" />
              The Official Toss Ceremony
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight uppercase">
              {matchTitle} • Match Day
            </h1>
            <p className="text-xs text-zinc-600 font-bold mt-1">
              Venue: <span className="font-black text-black">{venue}</span>
            </p>
          </div>

          {/* Teams Face-Off */}
          <div className="flex items-center justify-around gap-4 py-2">
            <div className="flex flex-col items-center gap-2 max-w-[140px] text-center">
              <div className="w-18 h-18 rounded-xl bg-zinc-50 border-2 border-black p-2.5 shadow-[2px_2px_0px_#000] flex items-center justify-center">
                <img src={teamLogos[homeTeam.name]} className="w-full h-full object-contain" alt="" />
              </div>
              <span className="text-xs font-black text-black uppercase leading-tight">{homeTeam.name}</span>
              {homeTeam.name === userTeam && (
                <span className="nb-badge nb-badge-yellow">YOU</span>
              )}
            </div>

            <div className="text-2xl font-black bg-yellow-300 border-2 border-black px-3 py-1 rounded-lg shadow-[2px_2px_0px_#000] italic tracking-widest">
              VS
            </div>

            <div className="flex flex-col items-center gap-2 max-w-[140px] text-center">
              <div className="w-18 h-18 rounded-xl bg-zinc-50 border-2 border-black p-2.5 shadow-[2px_2px_0px_#000] flex items-center justify-center">
                <img src={teamLogos[awayTeam.name]} className="w-full h-full object-contain" alt="" />
              </div>
              <span className="text-xs font-black text-black uppercase leading-tight">{awayTeam.name}</span>
              {awayTeam.name === userTeam && (
                <span className="nb-badge nb-badge-yellow">YOU</span>
              )}
            </div>
          </div>

          {/* Coin Flip Interactive Stage */}
          <div className="p-6 rounded-xl bg-zinc-50 border-2 border-black shadow-[3px_3px_0px_#000] space-y-4">
            <div className="flex justify-center py-2">
              <div
                className={`w-24 h-24 rounded-full bg-yellow-300 border-3 border-black shadow-[4px_4px_0px_#000] flex items-center justify-center text-black font-black text-lg select-none transition-transform duration-700 ${
                  isFlippingCoin ? "animate-spin scale-110" : ""
                }`}
              >
                {coinResult ? (
                  <span className="uppercase tracking-widest text-sm font-black">
                    {coinResult}
                  </span>
                ) : (
                  <Coins className="w-10 h-10 text-black stroke-[2.5]" />
                )}
              </div>
            </div>

            {!coinResult && (
              <div className="space-y-4">
                <p className="text-xs font-black text-black uppercase tracking-wider">
                  Call the coin toss:
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    disabled={isFlippingCoin}
                    onClick={() => {
                      soundEngine.playPopSound(600);
                      setUserTossCall("heads");
                    }}
                    className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all border-2 border-black ${
                      userTossCall === "heads"
                        ? "bg-yellow-300 text-black shadow-[3px_3px_0px_#000]"
                        : "bg-white text-zinc-700 hover:bg-zinc-100 shadow-[1.5px_1.5px_0px_#000]"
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
                    className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all border-2 border-black ${
                      userTossCall === "tails"
                        ? "bg-yellow-300 text-black shadow-[3px_3px_0px_#000]"
                        : "bg-white text-zinc-700 hover:bg-zinc-100 shadow-[1.5px_1.5px_0px_#000]"
                    }`}
                  >
                    ⚡ TAILS
                  </button>
                </div>

                <button
                  disabled={!userTossCall || isFlippingCoin}
                  onClick={handleFlipCoin}
                  className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest border-2 border-black flex items-center justify-center gap-2 ${
                    userTossCall && !isFlippingCoin
                      ? "nb-btn nb-btn-primary shadow-[4px_4px_0px_#000]"
                      : "bg-zinc-200 text-zinc-400 cursor-not-allowed shadow-none"
                  }`}
                >
                  <Coins className="w-4 h-4 stroke-[2.5]" /> {isFlippingCoin ? "Flipping Coin..." : "Spin Coin Toss"}
                </button>
              </div>
            )}

            {/* Toss Outcome and Bat/Bowl Selection */}
            {coinResult && tossWinner && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-yellow-100 border-2 border-black text-black shadow-[2px_2px_0px_#000]">
                  <span className="text-[10px] font-black uppercase tracking-wider block">
                    Coin Outcome: {coinResult.toUpperCase()}
                  </span>
                  <h3 className="text-base font-black text-black mt-0.5">
                    {tossWinner === userTeam ? "🎉 You Won the Toss!" : `Opponent (${tossWinner}) Won the Toss`}
                  </h3>
                </div>

                {/* If user won, choose bat or bowl */}
                {tossWinner === userTeam && !tossDecision && (
                  <div className="space-y-2">
                    <p className="text-xs font-black text-black uppercase tracking-wider">
                      Choose Your Strategy:
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleUserChooseDecision("bat")}
                        className="py-4 nb-btn nb-btn-cyan text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-[3px_3px_0px_#000]"
                      >
                        🏏 Bat First (Set Target)
                      </button>
                      <button
                        onClick={() => handleUserChooseDecision("bowl")}
                        className="py-4 nb-btn nb-btn-primary text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-[3px_3px_0px_#000]"
                      >
                        ⚡ Bowl First (Chase)
                      </button>
                    </div>
                  </div>
                )}

                {/* Toss Result Finalized */}
                {tossDecision && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-emerald-200 border-2 border-black text-black font-black text-xs shadow-[2px_2px_0px_#000]">
                      {tossDescription}
                    </div>

                    <button
                      onClick={handleStartMatchAfterToss}
                      className="w-full py-4 nb-btn nb-btn-emerald text-xs uppercase tracking-widest shadow-[4px_4px_0px_#000] flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4 fill-black stroke-[2.5]" /> Take the Field (Start Match)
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
    <div className="w-full max-w-4xl mx-auto space-y-4 text-left font-sans">
      {/* Top TV Broadcast Match Score Bug */}
      <div className="nb-card p-5 sm:p-6 border-3 border-black shadow-[6px_6px_0px_#000] bg-white">
        <div className="flex items-center justify-between border-b-2 border-black pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="nb-badge nb-badge-yellow">
              ● LIVE • Innings {currentInningsNum} of 2
            </span>
            <span className="text-xs font-black text-zinc-700">{matchTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewScorecardModal(true)}
              className="px-3 py-1 nb-btn nb-btn-white text-[10px] uppercase tracking-wider"
            >
              Full Scorecard
            </button>
            <span className="text-xs font-bold text-zinc-500">{venue.split(",")[0]}</span>
          </div>
        </div>

        {/* Live Score Display */}
        <div className="flex items-center justify-between gap-4">
          {/* Batting Team */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-zinc-50 border-2 border-black flex items-center justify-center p-2 shadow-[2px_2px_0px_#000]">
              <img
                src={teamLogos[activeInnings.battingTeam]}
                className="w-full h-full object-contain"
                alt=""
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-black truncate leading-tight uppercase tracking-wider">
                {activeInnings.battingTeam}
              </h2>
              <p className="text-[10px] text-zinc-800 font-black uppercase tracking-wider">
                Batting {activeInnings.battingTeam === userTeam ? "(YOU)" : ""}
              </p>
            </div>
          </div>

          {/* Big Score Center */}
          <div className="text-center shrink-0">
            <div className="text-[44px] sm:text-[58px] font-black text-black tabular-nums leading-none tracking-tight">
              {activeInnings.score}/{activeInnings.wickets}
            </div>
            <div className="text-xs font-black text-zinc-600 mt-1 tabular-nums tracking-wider uppercase">
              ({activeInnings.overs}.{activeInnings.balls} / 20.0 ov)
            </div>
          </div>

          {/* Bowling Team */}
          <div className="flex items-center justify-end gap-3 min-w-0 text-right">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-black truncate leading-tight uppercase tracking-wider">
                {activeInnings.bowlingTeam}
              </h2>
              <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                Bowling {activeInnings.bowlingTeam === userTeam ? "(YOU)" : ""}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-zinc-50 border-2 border-black flex items-center justify-center p-2 shadow-[2px_2px_0px_#000]">
              <img
                src={teamLogos[activeInnings.bowlingTeam]}
                className="w-full h-full object-contain"
                alt=""
              />
            </div>
          </div>
        </div>

        {/* Rates & Target Bar */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t-2 border-black text-xs font-bold tracking-wider">
          <span className="text-zinc-700">
            CRR: <span className="text-black tabular-nums font-black">{currentRunRate}</span>
          </span>
          {activeInnings.target && (
            <span className="nb-badge nb-badge-yellow">
              Target: {activeInnings.target} (Need {Math.max(0, activeInnings.target - activeInnings.score)} off {Math.max(0, 120 - (activeInnings.overs * 6 + activeInnings.balls))} balls)
            </span>
          )}
          {requiredRate && (
            <span className="text-red-700">
              RRR: <span className="tabular-nums font-black">{requiredRate}</span>
            </span>
          )}
        </div>

        {/* Win Predictor TV Momentum Bar */}
        <div className="mt-3 pt-3 border-t-2 border-black space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
            <div className="flex items-center gap-1.5 text-black">
              <span className="w-2.5 h-2.5 rounded-full border border-black" style={{ backgroundColor: teamColors[activeInnings.battingTeam] || "#facc15" }} />
              <span className="truncate max-w-[110px] sm:max-w-none">{activeInnings.battingTeam}</span>
              <span className="font-black">{winProbability.batWinPct}%</span>
            </div>
            <span className="text-[9px] font-black text-zinc-500 tracking-widest uppercase">
              Win Predictor
            </span>
            <div className="flex items-center gap-1.5 text-black">
              <span className="font-black">{winProbability.bowlWinPct}%</span>
              <span className="truncate max-w-[110px] sm:max-w-none">{activeInnings.bowlingTeam}</span>
              <span className="w-2.5 h-2.5 rounded-full border border-black" style={{ backgroundColor: teamColors[activeInnings.bowlingTeam] || "#38bdf8" }} />
            </div>
          </div>
          <div className="w-full h-3 rounded-md bg-zinc-200 border-2 border-black overflow-hidden flex shadow-[1px_1px_0px_#000]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${winProbability.batWinPct}%`,
                backgroundColor: teamColors[activeInnings.battingTeam] || "#facc15",
              }}
            />
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${winProbability.bowlWinPct}%`,
                backgroundColor: teamColors[activeInnings.bowlingTeam] || "#38bdf8",
              }}
            />
          </div>
        </div>
      </div>

      {/* Broadcast Big Moment Alert Banner */}
      {lastBigEvent && (
        <div className="w-full">
          <div
            className={`p-3.5 rounded-xl border-2.5 border-black text-center shadow-[4px_4px_0px_#000] flex items-center justify-between px-6 ${
              lastBigEvent.type === "six"
                ? "bg-yellow-300 text-black font-black"
                : lastBigEvent.type === "four"
                  ? "bg-cyan-200 text-black font-black"
                  : "bg-red-400 text-white font-black"
            }`}
          >
            <span className="text-xs sm:text-sm font-black uppercase tracking-wider flex items-center gap-2">
              {lastBigEvent.type === "six" ? "💥" : lastBigEvent.type === "four" ? "⚡" : "🔴"} {lastBigEvent.text}
            </span>
            {lastBigEvent.subText && (
              <span className="text-[10px] sm:text-xs uppercase font-black opacity-90">
                {lastBigEvent.subText}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Center Stage: On-Field Batsmen & Bowler Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* On-Strike Batter */}
        <div className="nb-card nb-card-yellow p-4 text-left border-2.5 border-black shadow-[3.5px_3.5px_0px_#000]">
          <div className="flex items-center justify-between mb-1">
            <span className="nb-badge bg-black text-white text-[9px] border-white">
              Striker *
            </span>
            <span className="text-[10px] font-black text-black">
              ★ {striker?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-black text-black truncate">
              {striker?.player.name}
            </h3>
            {striker?.isImpactSub && (
              <span className="nb-badge nb-badge-purple text-[8px]">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t-2 border-black/20">
            <span className="text-2xl font-black text-black tabular-nums">
              {striker?.runs} <span className="text-xs text-zinc-700 font-bold">({striker?.balls})</span>
            </span>
            <span className="text-[10px] text-zinc-800 font-bold">
              4s: {striker?.fours} | 6s: {striker?.sixes}
            </span>
          </div>
        </div>

        {/* Non-Striker Batter */}
        <div className="nb-card p-4 text-left border-2.5 border-black shadow-[3.5px_3.5px_0px_#000] bg-white">
          <div className="flex items-center justify-between mb-1">
            <span className="nb-badge bg-zinc-200 text-black text-[9px]">
              Non-Striker
            </span>
            <span className="text-[10px] font-bold text-zinc-600">
              ★ {nonStriker?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-black text-black truncate">
              {nonStriker?.player.name}
            </h3>
            {nonStriker?.isImpactSub && (
              <span className="nb-badge nb-badge-purple text-[8px]">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t-2 border-zinc-200">
            <span className="text-2xl font-black text-black tabular-nums">
              {nonStriker?.runs} <span className="text-xs text-zinc-600 font-bold">({nonStriker?.balls})</span>
            </span>
            <span className="text-[10px] text-zinc-600 font-bold">
              4s: {nonStriker?.fours} | 6s: {nonStriker?.sixes}
            </span>
          </div>
        </div>

        {/* Current Bowler */}
        <div className="nb-card nb-card-cyan p-4 text-left border-2.5 border-black shadow-[3.5px_3.5px_0px_#000]">
          <div className="flex items-center justify-between mb-1">
            <span className="nb-badge bg-black text-white text-[9px] border-white">
              Current Bowler
            </span>
            <span className="text-[10px] font-black text-black">
              ★ {bowler?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-black text-black truncate">
              {bowler?.player.name}
            </h3>
            {bowler?.isImpactSub && (
              <span className="nb-badge nb-badge-purple text-[8px]">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t-2 border-black/20">
            <span className="text-2xl font-black text-black tabular-nums">
              {bowler?.wickets}-{bowler?.runsConceded}
            </span>
            <span className="text-[10px] text-black font-black tabular-nums">
              {bowler?.overs}.{bowler?.ballsInCurrentOver} ov (Max 4)
            </span>
          </div>
        </div>
      </div>

      {/* Over Timeline Balls */}
      <div className="nb-card p-3.5 flex items-center justify-between border-2 border-black shadow-[3px_3px_0px_#000] bg-white">
        <span className="text-[10px] font-black uppercase tracking-wider text-zinc-700">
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
                  className={`w-7 h-7 rounded-lg border-1.5 border-black flex items-center justify-center text-[11px] font-black shadow-[1.5px_1.5px_0px_#000] ${
                    isW
                      ? "bg-red-400 text-white"
                      : isSix
                        ? "bg-purple-300 text-black"
                        : isFour
                          ? "bg-blue-300 text-black"
                          : isDot
                            ? "bg-zinc-100 text-zinc-700"
                            : "bg-yellow-300 text-black font-black"
                  }`}
                >
                  {b}
                </div>
              );
            })
          ) : (
            <span className="text-xs text-zinc-500 font-bold italic">New over starting...</span>
          )}
        </div>
      </div>

      {/* TACTICAL CONTROLS & IMPACT PLAYER LAUNCHER */}
      <div className="nb-card p-4 sm:p-5 space-y-3 border-2.5 border-black shadow-[4px_4px_0px_#000] bg-white">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-black">
            {isUserBatting ? "Batting Intent (You Batting):" : "Bowling Tactic (You Bowling):"}
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {isUserBowling && (
              <button
                onClick={() => setShowNextBowlerModal(true)}
                className="px-2.5 py-1 nb-btn nb-btn-cyan text-[10px] uppercase"
              >
                Change Bowler
              </button>
            )}

            <button
              onClick={() => setShowImpactModal(true)}
              className={`px-2.5 py-1 nb-btn text-[10px] uppercase ${
                impactPlayerUsed
                  ? "bg-zinc-200 text-zinc-500 border-zinc-400 cursor-not-allowed"
                  : "nb-btn-purple bg-purple-200 text-black"
              }`}
            >
              <Zap className="w-3 h-3 stroke-[2.5]" />
              ⚡ Impact Player ({impactPlayerUsed ? "Used" : "Available"})
            </button>

            <button
              onClick={() => setShowTimeoutModal(true)}
              className="px-2.5 py-1 nb-btn nb-btn-yellow text-[10px] uppercase"
            >
              Strategic Timeout
            </button>
          </div>
        </div>

        {/* Tactics Grid */}
        {isUserBatting ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: "defend", label: "Defend", icon: Shield, desc: "Low Risk" },
                { id: "rotate", label: "Rotate Strike", icon: RotateCcw, desc: "Balanced" },
                { id: "attack", label: "Attack", icon: Zap, desc: "Boundaries" },
                { id: "sixes", label: "Smash 6s", icon: Flame, desc: "Max Risk" },
              ] as const
            ).map(({ id, label, icon: Icon, desc }) => (
              <button
                key={id}
                onClick={() => {
                  soundEngine.playPopSound(500);
                  setAggression(id);
                }}
                className={`p-2.5 rounded-lg border-2 border-black transition-all text-left ${
                  aggression === id
                    ? "bg-yellow-300 text-black shadow-[3px_3px_0px_#000] translate-x-[-1px] translate-y-[-1px]"
                    : "bg-white text-zinc-800 hover:bg-zinc-100 shadow-[1.5px_1.5px_0px_#000]"
                }`}
              >
                <div className="mb-1"><Icon className="w-4 h-4 stroke-[2.5]" /></div>
                <div className="text-[11px] font-black truncate leading-tight uppercase tracking-wider">{label}</div>
                <div className="text-[9px] font-bold text-zinc-700">{desc}</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: "good_length", label: "Good Length", icon: Shield, desc: "Tight Line & Dots" },
                { id: "bouncer", label: "Bouncer", icon: Flame, desc: "Short / Top Edge" },
                { id: "yorker", label: "Yorker", icon: Zap, desc: "Toe-Crusher" },
                { id: "slower_ball", label: "Slower Ball", icon: RotateCcw, desc: "Knuckle / Deception" },
              ] as const
            ).map(({ id, label, icon: Icon, desc }) => (
              <button
                key={id}
                onClick={() => {
                  soundEngine.playPopSound(500);
                  setBowlingTactic(id);
                }}
                className={`p-2.5 rounded-lg border-2 border-black transition-all text-left ${
                  bowlingTactic === id
                    ? "bg-cyan-200 text-black shadow-[3px_3px_0px_#000] translate-x-[-1px] translate-y-[-1px]"
                    : "bg-white text-zinc-800 hover:bg-zinc-100 shadow-[1.5px_1.5px_0px_#000]"
                }`}
              >
                <div className="mb-1"><Icon className="w-4 h-4 stroke-[2.5]" /></div>
                <div className="text-[11px] font-black truncate leading-tight uppercase tracking-wider">{label}</div>
                <div className="text-[9px] font-bold text-zinc-700">{desc}</div>
              </button>
            ))}
          </div>
        )}

        {/* Action Simulation Execution Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-2 border-t-2 border-black">
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleNextBall}
            className="py-3 px-3 nb-btn nb-btn-primary text-xs uppercase tracking-widest sm:flex-1 shadow-[3px_3px_0px_#000]"
          >
            <Play className="w-4 h-4 mr-1 fill-black stroke-[2.5]" /> Next Ball
          </button>
          <button
            onClick={() => setAutoPlay(!autoPlay)}
            className={`py-3 px-3 nb-btn text-xs uppercase tracking-wider ${
              autoPlay
                ? "nb-btn-danger shadow-[3px_3px_0px_#000]"
                : "nb-btn-white shadow-[2px_2px_0px_#000]"
            }`}
          >
            <FastForward className="w-4 h-4 mr-1 stroke-[2.5]" /> {autoPlay ? "Pause Auto" : "Auto-Play"}
          </button>
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleSimOver}
            className="py-3 px-3 nb-btn nb-btn-white text-xs uppercase tracking-wider shadow-[2px_2px_0px_#000]"
          >
            Sim Over
          </button>
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleOpenBowlingPlannerOrSim}
            className="py-3 px-3 nb-btn nb-btn-black text-xs uppercase tracking-wider shadow-[3px_3px_0px_#525252]"
          >
            Sim Innings
          </button>
        </div>
      </div>

      {/* Live Ball-by-Ball Commentary Stream */}
      <div className="nb-card p-5 text-left space-y-3 border-2.5 border-black shadow-[4px_4px_0px_#000] bg-white">
        <div className="flex items-center justify-between border-b-2 border-black pb-2">
          <span className="text-xs font-black text-black flex items-center gap-1.5 uppercase tracking-wider">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-black" />
            Live Commentary
          </span>
          <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">
            {matchTitle}
          </span>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {activeInnings.recentCommentary.map((c, i) => (
            <div
              key={i}
              className={`p-2.5 rounded-lg text-xs font-bold leading-relaxed border-2 border-black ${
                i === 0
                  ? "bg-yellow-200 text-black shadow-[2px_2px_0px_#000]"
                  : "bg-zinc-50 text-zinc-800"
              }`}
            >
              {c}
            </div>
          ))}
        </div>
      </div>

      {/* MODAL: TACTICAL BOWLING PLANNER */}
      {showBowlingPlannerModal && activeInnings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-3 sm:px-4 py-4 sm:py-8 overflow-y-auto font-sans">
          <div className="nb-card p-5 sm:p-6 max-w-3xl w-full text-left space-y-4 shadow-[8px_8px_0px_#000] border-3 border-black bg-[#faf9f5] max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <div>
                <span className="nb-badge nb-badge-cyan mb-1 inline-block">
                  Bowling Strategy
                </span>
                <h3 className="text-base sm:text-lg font-black text-black uppercase">
                  {activeInnings.bowlingTeam} Overs Plan
                </h3>
              </div>
              <button
                onClick={() => setShowBowlingPlannerModal(false)}
                className="w-8 h-8 rounded-lg bg-white border-2 border-black flex items-center justify-center text-black font-black text-xs hover:bg-red-200 transition shadow-[1.5px_1.5px_0px_#000]"
              >
                ✕
              </button>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black text-black mr-1">Presets:</span>
              <button
                type="button"
                onClick={() => handleApplyPreset("balanced")}
                className={`px-3 py-1.5 rounded-lg border-2 border-black text-xs font-black uppercase transition ${
                  bowlingPreset === "balanced"
                    ? "bg-yellow-300 text-black shadow-[2px_2px_0px_#000]"
                    : "bg-white text-black hover:bg-zinc-100"
                }`}
              >
                Balanced
              </button>

              <button
                type="button"
                onClick={() => handleApplyPreset("pace")}
                className={`px-3 py-1.5 rounded-lg border-2 border-black text-xs font-black uppercase transition ${
                  bowlingPreset === "pace"
                    ? "bg-cyan-200 text-black shadow-[2px_2px_0px_#000]"
                    : "bg-white text-black hover:bg-zinc-100"
                }`}
              >
                Pace Heavy
              </button>

              <button
                type="button"
                onClick={() => handleApplyPreset("spin")}
                className={`px-3 py-1.5 rounded-lg border-2 border-black text-xs font-black uppercase transition ${
                  bowlingPreset === "spin"
                    ? "bg-purple-200 text-black shadow-[2px_2px_0px_#000]"
                    : "bg-white text-black hover:bg-zinc-100"
                }`}
              >
                Spin Heavy
              </button>
            </div>

            {/* Live Quota Bar */}
            <div className="p-3 rounded-xl bg-white border-2 border-black shadow-[2px_2px_0px_#000] space-y-1.5">
              <div className="text-[10px] font-black text-zinc-600 uppercase tracking-wider">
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
                      className={`px-2.5 py-1 rounded-lg text-xs font-black border-1.5 border-black flex items-center gap-1.5 ${
                        isOver
                          ? "bg-red-200 text-black"
                          : isFull
                            ? "bg-emerald-200 text-black"
                            : "bg-zinc-100 text-black"
                      }`}
                    >
                      <span>{bw.player.name}</span>
                      <span className="font-mono text-[11px] font-black">{allocatedOvers}/4</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* 3 Match Phase Segments */}
            <div className="space-y-3">
              {/* Powerplay */}
              <div className="space-y-1.5">
                <div className="text-xs font-black text-black uppercase tracking-wider px-1">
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
                        className={`p-2 rounded-lg border-2 border-black flex items-center justify-between gap-2 shadow-[1.5px_1.5px_0px_#000] ${
                          isAlreadyBowled
                            ? "bg-zinc-200 opacity-60 text-zinc-600"
                            : isConsecutive
                              ? "bg-red-100 text-black"
                              : "bg-white text-black"
                        }`}
                      >
                        <span className="text-xs font-black text-black shrink-0 w-12">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-bold text-zinc-600 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-black bg-transparent text-black focus:outline-none cursor-pointer truncate"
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

              {/* Middle */}
              <div className="space-y-1.5">
                <div className="text-xs font-black text-black uppercase tracking-wider px-1">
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
                        className={`p-2 rounded-lg border-2 border-black flex items-center justify-between gap-2 shadow-[1.5px_1.5px_0px_#000] ${
                          isAlreadyBowled
                            ? "bg-zinc-200 opacity-60 text-zinc-600"
                            : isConsecutive
                              ? "bg-red-100 text-black"
                              : "bg-white text-black"
                        }`}
                      >
                        <span className="text-xs font-black text-black shrink-0 w-12">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-bold text-zinc-600 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-black bg-transparent text-black focus:outline-none cursor-pointer truncate"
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

              {/* Death */}
              <div className="space-y-1.5">
                <div className="text-xs font-black text-black uppercase tracking-wider px-1">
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
                        className={`p-2 rounded-lg border-2 border-black flex items-center justify-between gap-2 shadow-[1.5px_1.5px_0px_#000] ${
                          isAlreadyBowled
                            ? "bg-zinc-200 opacity-60 text-zinc-600"
                            : isConsecutive
                              ? "bg-red-100 text-black"
                              : "bg-white text-black"
                        }`}
                      >
                        <span className="text-xs font-black text-black shrink-0 w-12">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-bold text-zinc-600 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-black bg-transparent text-black focus:outline-none cursor-pointer truncate"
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

            {/* Modal Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t-2 border-black">
              <button
                type="button"
                onClick={() => setShowBowlingPlannerModal(false)}
                className="px-4 py-2.5 nb-btn nb-btn-white text-xs uppercase"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecutePlannedSimulation}
                className="px-6 py-2.5 nb-btn nb-btn-primary text-xs uppercase tracking-wider"
              >
                Simulate Innings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: IMPACT PLAYER ACTIVATION */}
      {showImpactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 overflow-y-auto font-sans">
          <div className="nb-card p-6 max-w-xl w-full text-left space-y-4 shadow-[8px_8px_0px_#000] border-3 border-black bg-[#faf9f5]">
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-purple-300 border-2 border-black flex items-center justify-center text-black font-black shadow-[1.5px_1.5px_0px_#000]">
                  ⚡
                </div>
                <div>
                  <h3 className="text-base font-black text-black uppercase">
                    BCCI Official Impact Player Substitution
                  </h3>
                  <p className="text-xs text-zinc-600 font-bold">
                    Replace 1 player in your active lineup with a nominated sub.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowImpactModal(false)}
                className="w-8 h-8 rounded-lg bg-white border-2 border-black flex items-center justify-center text-black font-black text-xs hover:bg-red-200 transition shadow-[1.5px_1.5px_0px_#000]"
              >
                ✕
              </button>
            </div>

            {/* Rule Banner */}
            <div className="p-3 rounded-xl bg-purple-100 border-2 border-black text-xs text-black space-y-1 shadow-[2px_2px_0px_#000]">
              <div className="font-black flex items-center gap-1 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
                Real IPL Impact Rule:
              </div>
              <p className="text-[11px] font-bold leading-tight">
                • 1 substitution per team per match. Replaced player cannot return.
                <br />
                • If Starting XI had 4 Overseas players, you can only bring in an Indian substitute.
                <br />
                • Incoming bowler gets full quota of 4 overs.
              </p>
            </div>

            {/* Step 1 */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-black mb-2">
                1. Select Incoming Impact Substitute:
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
                      className={`p-3 rounded-lg border-2 border-black text-left transition-all flex items-center justify-between ${
                        isSelected
                          ? "bg-purple-300 text-black shadow-[3px_3px_0px_#000]"
                          : check.allowed
                            ? "bg-white hover:bg-purple-50 text-black shadow-[2px_2px_0px_#000]"
                            : "bg-zinc-200 text-zinc-400 cursor-not-allowed opacity-50"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1">
                          <span className="font-black text-xs uppercase truncate">{sub.name}</span>
                          {sub.overseas && (
                            <span className="text-[8px] font-black bg-cyan-200 border border-black px-1 rounded">
                              OS
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-600 font-bold">
                          {sub.role}
                        </span>
                      </div>
                      <span className="text-sm font-black text-black">
                        ★{sub.rating}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2 */}
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-black mb-2">
                2. Select Active Player Being Replaced:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto pr-1">
                {userActiveXI.map((p) => {
                  const isSelected = selectedOutgoingPlayer === p.name;
                  return (
                    <button
                      key={p.name}
                      onClick={() => {
                        soundEngine.playPopSound(600);
                        setSelectedOutgoingPlayer(p.name);
                      }}
                      className={`p-2 rounded-lg border-2 border-black text-left text-xs transition ${
                        isSelected
                          ? "bg-yellow-300 text-black font-black shadow-[2px_2px_0px_#000]"
                          : "bg-white hover:bg-zinc-100 text-black shadow-[1px_1px_0px_#000]"
                      }`}
                    >
                      <div className="font-black truncate text-[11px]">{p.name}</div>
                      <span className="text-[9px] text-zinc-600 font-bold">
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
              className={`w-full py-3.5 rounded-xl font-black text-xs uppercase tracking-widest border-2 border-black flex items-center justify-center gap-1.5 ${
                selectedIncomingAndOutgoing(selectedImpactPlayer, selectedOutgoingPlayer) && !impactPlayerUsed
                  ? "nb-btn nb-btn-purple bg-purple-300 shadow-[4px_4px_0px_#000]"
                  : "bg-zinc-200 text-zinc-400 cursor-not-allowed shadow-none"
              }`}
            >
              <Zap className="w-4 h-4 stroke-[2.5]" /> Confirm Impact Player Substitution
            </button>
          </div>
        </div>
      )}

      {/* MODAL: NEXT BATTER SELECTION */}
      {showNextBatterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 font-sans">
          <div className="nb-card p-6 max-w-md w-full text-left space-y-4 shadow-[8px_8px_0px_#000] border-3 border-black bg-[#faf9f5]">
            <div>
              <span className="nb-badge nb-badge-red mb-1 inline-block">
                Wicket Fallen!
              </span>
              <h3 className="text-lg font-black text-black tracking-tight uppercase">
                Choose Next Batsman
              </h3>
              <p className="text-xs text-zinc-600 font-bold">
                Select your incoming batsman from available players in Playing XI.
              </p>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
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
                    className="w-full p-2.5 rounded-lg bg-white border-2 border-black hover:bg-yellow-200 flex items-center justify-between text-xs font-black transition shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px]"
                  >
                    <div className="text-left">
                      <div className="font-black text-black">{b.player.name}</div>
                      <span className="text-[10px] text-zinc-600">{b.player.role}</span>
                    </div>
                    <span className="text-sm font-black text-black bg-yellow-300 px-1.5 py-0.5 rounded border border-black">
                      ★{b.player.rating}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NEXT BOWLER SELECTION */}
      {showNextBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 font-sans">
          <div className="nb-card p-6 max-w-md w-full text-left space-y-4 shadow-[8px_8px_0px_#000] border-3 border-black bg-[#faf9f5]">
            <div>
              <span className="nb-badge nb-badge-cyan mb-1 inline-block">
                Over Completed
              </span>
              <h3 className="text-lg font-black text-black tracking-tight uppercase">
                Select Bowler for Over {activeInnings.overs + 1}
              </h3>
              <p className="text-xs text-zinc-600 font-bold">
                Pick an eligible bowler (max 4 overs, not consecutive overs).
              </p>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {activeInnings.bowlers.map((bw, idx) => {
                if (bw.subbedOut || bw.overs >= 4 || idx === activeInnings.lastBowlerIndex) return null;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectNextBowler(idx)}
                    className="w-full p-2.5 rounded-lg bg-white border-2 border-black hover:bg-cyan-200 flex items-center justify-between text-xs font-black transition shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px]"
                  >
                    <div className="text-left">
                      <div className="font-black text-black">{bw.player.name}</div>
                      <span className="text-[10px] text-zinc-600">
                        {bw.overs} ov bowled ({bw.wickets}-{bw.runsConceded})
                      </span>
                    </div>
                    <span className="text-sm font-black text-black bg-cyan-200 px-1.5 py-0.5 rounded border border-black">
                      ★{bw.player.rating}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: STRATEGIC TIMEOUT */}
      {showTimeoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 font-sans">
          <div className="nb-card p-6 max-w-sm w-full text-center space-y-4 shadow-[8px_8px_0px_#000] border-3 border-black bg-[#faf9f5]">
            <div className="w-12 h-12 rounded-xl bg-yellow-300 border-2 border-black flex items-center justify-center mx-auto text-black shadow-[2px_2px_0px_#000]">
              <Clock className="w-6 h-6 stroke-[2.5]" />
            </div>
            <h3 className="text-lg font-black text-black uppercase">
              CEAT Strategic Time-Out (2:30 Min)
            </h3>
            <p className="text-xs text-zinc-700 font-bold leading-relaxed">
              Captains and coaches regroup! Assess pitch conditions, target run-rates, and execute tactical impact subs.
            </p>
            <button
              onClick={() => setShowTimeoutModal(false)}
              className="w-full py-3.5 nb-btn nb-btn-primary text-xs uppercase"
            >
              Resume Match
            </button>
          </div>
        </div>
      )}

      {/* MODAL: FULL MATCH SCORECARD */}
      {viewScorecardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8 overflow-y-auto font-sans">
          <div className="nb-card p-6 max-w-2xl w-full text-left space-y-4 shadow-[8px_8px_0px_#000] border-3 border-black bg-[#faf9f5] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <div>
                <h3 className="text-base font-black text-black uppercase">
                  Full Match Scorecard
                </h3>
                <p className="text-xs text-zinc-600 font-bold">{matchTitle} • {venue}</p>
              </div>
              <button
                onClick={() => setViewScorecardModal(false)}
                className="w-8 h-8 rounded-lg bg-white border-2 border-black flex items-center justify-center text-black font-black text-xs hover:bg-red-200 transition shadow-[1.5px_1.5px_0px_#000]"
              >
                ✕
              </button>
            </div>

            {/* Innings 1 Scorecard */}
            {innings1 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between bg-yellow-300 p-2.5 rounded-lg text-xs font-black text-black border-2 border-black shadow-[2px_2px_0px_#000]">
                  <span>{innings1.battingTeam} (Innings 1)</span>
                  <span className="font-black text-sm">{innings1.score}/{innings1.wickets} ({innings1.overs}.{innings1.balls} ov)</span>
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                  {innings1.batters.map((b, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px] px-2.5 py-1.5 bg-white rounded-lg border border-black">
                      <div className="flex items-center gap-1 truncate max-w-[200px]">
                        <span className="font-black text-black">{b.player.name}</span>
                        {b.isImpactSub && <span className="text-[8px] bg-purple-200 text-black border border-black px-1 rounded font-black">IMPACT</span>}
                        {b.subbedOut && <span className="text-[8px] bg-zinc-200 text-zinc-700 px-1 rounded font-black">OUT</span>}
                      </div>
                      <span className="text-zinc-600 text-[10px] font-bold">{b.dismissal || (b.isOut ? "out" : "not out")}</span>
                      <span className="font-black text-black tabular-nums">{b.runs} ({b.balls}b, {b.fours}x4, {b.sixes}x6)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Innings 2 Scorecard */}
            {innings2 && (
              <div className="space-y-2 pt-2 border-t-2 border-black">
                <div className="flex items-center justify-between bg-cyan-200 p-2.5 rounded-lg text-xs font-black text-black border-2 border-black shadow-[2px_2px_0px_#000]">
                  <span>{innings2.battingTeam} (Innings 2)</span>
                  <span className="font-black text-sm">{innings2.score}/{innings2.wickets} ({innings2.overs}.{innings2.balls} ov)</span>
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                  {innings2.batters.map((b, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px] px-2.5 py-1.5 bg-white rounded-lg border border-black">
                      <div className="flex items-center gap-1 truncate max-w-[200px]">
                        <span className="font-black text-black">{b.player.name}</span>
                        {b.isImpactSub && <span className="text-[8px] bg-purple-200 text-black border border-black px-1 rounded font-black">IMPACT</span>}
                        {b.subbedOut && <span className="text-[8px] bg-zinc-200 text-zinc-700 px-1 rounded font-black">OUT</span>}
                      </div>
                      <span className="text-zinc-600 text-[10px] font-bold">{b.dismissal || (b.isOut ? "out" : "not out")}</span>
                      <span className="font-black text-black tabular-nums">{b.runs} ({b.balls}b, {b.fours}x4, {b.sixes}x6)</span>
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
