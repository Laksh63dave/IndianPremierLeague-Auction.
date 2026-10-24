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
      <div className="w-full max-w-2xl mx-auto space-y-5 text-center font-sans text-zinc-100">
        <div className="liquid-glass-card liquid-shimmer p-6 sm:p-8 space-y-6 border border-white/15 rounded-3xl shadow-2xl relative overflow-hidden backdrop-blur-2xl">
          {/* Header */}
          <div className="border-b border-white/10 pb-4">
            <div className="bg-amber-400/15 border border-amber-400/30 text-amber-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 inline-flex items-center gap-1.5 shadow-[0_0_12px_rgba(251,191,36,0.2)]">
              <Coins className="w-3.5 h-3.5" />
              The Official Toss Ceremony
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight uppercase">
              {matchTitle} • Match Day
            </h1>
            <p className="text-xs text-zinc-400 font-medium mt-1">
              Venue: <span className="font-bold text-amber-300">{venue}</span>
            </p>
          </div>

          {/* Teams Face-Off */}
          <div className="flex items-center justify-around gap-4 py-2">
            <div className="flex flex-col items-center gap-2 max-w-[140px] text-center">
              <div className="w-18 h-18 rounded-2xl bg-black/40 border border-white/15 p-2.5 shadow-xl flex items-center justify-center">
                <img src={teamLogos[homeTeam.name]} className="w-full h-full object-contain" alt="" />
              </div>
              <span className="text-xs font-bold text-white uppercase leading-tight">{homeTeam.name}</span>
              {homeTeam.name === userTeam && (
                <span className="text-[9px] bg-amber-400 text-black px-1.5 py-0.2 rounded font-black tracking-wider">YOU</span>
              )}
            </div>

            <div className="text-2xl font-black bg-amber-400/20 border border-amber-400/40 text-amber-300 px-4 py-1.5 rounded-xl shadow-[0_0_20px_rgba(251,191,36,0.2)] italic tracking-widest">
              VS
            </div>

            <div className="flex flex-col items-center gap-2 max-w-[140px] text-center">
              <div className="w-18 h-18 rounded-2xl bg-black/40 border border-white/15 p-2.5 shadow-xl flex items-center justify-center">
                <img src={teamLogos[awayTeam.name]} className="w-full h-full object-contain" alt="" />
              </div>
              <span className="text-xs font-bold text-white uppercase leading-tight">{awayTeam.name}</span>
              {awayTeam.name === userTeam && (
                <span className="text-[9px] bg-amber-400 text-black px-1.5 py-0.2 rounded font-black tracking-wider">YOU</span>
              )}
            </div>
          </div>

          {/* Coin Flip Interactive Stage */}
          <div className="p-6 rounded-2xl liquid-glass-card border border-white/10 space-y-4 bg-white/[0.02]">
            <div className="flex justify-center py-2">
              <div
                className={`w-24 h-24 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 text-black border-2 border-amber-200/50 shadow-[0_0_35px_rgba(251,191,36,0.5)] flex items-center justify-center font-black text-lg select-none transition-transform duration-700 ${
                  isFlippingCoin ? "animate-spin scale-110" : ""
                }`}
              >
                {coinResult ? (
                  <span className="uppercase tracking-widest text-sm font-black">
                    {coinResult}
                  </span>
                ) : (
                  <Coins className="w-10 h-10 text-black" />
                )}
              </div>
            </div>

            {!coinResult && (
              <div className="space-y-4">
                <p className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                  Call the coin toss:
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    disabled={isFlippingCoin}
                    onClick={() => {
                      soundEngine.playPopSound(600);
                      setUserTossCall("heads");
                    }}
                    className={`px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border cursor-pointer ${
                      userTossCall === "heads"
                        ? "bg-amber-400 text-black border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.4)]"
                        : "liquid-glass-interactive text-zinc-300 hover:text-white border-white/10"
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
                    className={`px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all border cursor-pointer ${
                      userTossCall === "tails"
                        ? "bg-amber-400 text-black border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.4)]"
                        : "liquid-glass-interactive text-zinc-300 hover:text-white border-white/10"
                    }`}
                  >
                    ⚡ TAILS
                  </button>
                </div>

                <button
                  disabled={!userTossCall || isFlippingCoin}
                  onClick={handleFlipCoin}
                  className={`w-full py-4 rounded-xl font-black text-xs uppercase tracking-widest border flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    userTossCall && !isFlippingCoin
                      ? "btn-primary text-black shadow-[0_0_25px_rgba(251,191,36,0.45)]"
                      : "bg-white/5 border-white/10 text-zinc-500 cursor-not-allowed shadow-none"
                  }`}
                >
                  <Coins className="w-4 h-4" /> {isFlippingCoin ? "Flipping Coin..." : "Spin Coin Toss"}
                </button>
              </div>
            )}

            {/* Toss Outcome and Bat/Bowl Selection */}
            {coinResult && tossWinner && (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.15)]">
                  <span className="text-[10px] font-bold uppercase tracking-wider block text-zinc-400">
                    Coin Outcome: {coinResult.toUpperCase()}
                  </span>
                  <h3 className="text-base font-black mt-0.5">
                    {tossWinner === userTeam ? "🎉 You Won the Toss!" : `Opponent (${tossWinner}) Won the Toss`}
                  </h3>
                </div>

                {/* If user won, choose bat or bowl */}
                {tossWinner === userTeam && !tossDecision && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                      Choose Your Strategy:
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleUserChooseDecision("bat")}
                        className="py-4 liquid-glass-interactive text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 border border-sky-400/30 bg-sky-500/10 text-sky-300 cursor-pointer transition-colors"
                      >
                        🏏 Bat First (Set Target)
                      </button>
                      <button
                        onClick={() => handleUserChooseDecision("bowl")}
                        className="py-4 btn-primary text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 text-black cursor-pointer shadow-[0_0_20px_rgba(251,191,36,0.35)]"
                      >
                        ⚡ Bowl First (Chase)
                      </button>
                    </div>
                  </div>
                )}

                {/* Toss Result Finalized */}
                {tossDecision && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold text-xs shadow-[0_0_15px_rgba(52,211,153,0.15)]">
                      {tossDescription}
                    </div>

                    <button
                      onClick={handleStartMatchAfterToss}
                      className="btn-primary w-full py-4 text-xs font-black uppercase tracking-widest shadow-[0_0_25px_rgba(251,191,36,0.45)] flex items-center justify-center gap-2 rounded-xl text-black cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-black" /> Take the Field (Start Match)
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
    <div className="w-full max-w-4xl mx-auto space-y-4 text-left font-sans text-zinc-100">
      {/* Top TV Broadcast Match Score Bug */}
      <div className="liquid-glass-card liquid-shimmer p-5 sm:p-6 border border-white/15 rounded-3xl shadow-2xl relative overflow-hidden backdrop-blur-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_12px_rgba(52,211,153,0.2)]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              LIVE • Innings {currentInningsNum} of 2
            </span>
            <span className="text-xs font-bold text-zinc-300">{matchTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewScorecardModal(true)}
              className="px-3 py-1 liquid-glass-interactive rounded-lg text-[10px] font-bold uppercase tracking-wider text-zinc-300 hover:text-white cursor-pointer transition-colors"
            >
              Full Scorecard
            </button>
            <span className="text-xs font-medium text-zinc-500">{venue.split(",")[0]}</span>
          </div>
        </div>

        {/* Live Score Display */}
        <div className="flex items-center justify-between gap-4">
          {/* Batting Team */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/15 flex items-center justify-center p-2 shadow-xl">
              <img
                src={teamLogos[activeInnings.battingTeam]}
                className="w-full h-full object-contain"
                alt=""
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate leading-tight uppercase tracking-wider">
                {activeInnings.battingTeam}
              </h2>
              <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider">
                Batting {activeInnings.battingTeam === userTeam ? "(YOU)" : ""}
              </p>
            </div>
          </div>

          {/* Big Score Center */}
          <div className="text-center shrink-0">
            <div className="text-[44px] sm:text-[58px] font-black font-mono text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-white to-amber-200 tabular-nums leading-none tracking-tight drop-shadow-[0_0_25px_rgba(251,191,36,0.4)]">
              {activeInnings.score}/{activeInnings.wickets}
            </div>
            <div className="text-xs font-mono font-bold text-zinc-400 mt-1 tabular-nums tracking-wider uppercase">
              ({activeInnings.overs}.{activeInnings.balls} / 20.0 ov)
            </div>
          </div>

          {/* Bowling Team */}
          <div className="flex items-center justify-end gap-3 min-w-0 text-right">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate leading-tight uppercase tracking-wider">
                {activeInnings.bowlingTeam}
              </h2>
              <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">
                Bowling {activeInnings.bowlingTeam === userTeam ? "(YOU)" : ""}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/15 flex items-center justify-center p-2 shadow-xl">
              <img
                src={teamLogos[activeInnings.bowlingTeam]}
                className="w-full h-full object-contain"
                alt=""
              />
            </div>
          </div>
        </div>

        {/* Rates & Target Bar */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/10 text-xs font-medium tracking-wider">
          <span className="text-zinc-400">
            CRR: <span className="text-white tabular-nums font-bold font-mono">{currentRunRate}</span>
          </span>
          {activeInnings.target && (
            <span className="bg-amber-400/15 border border-amber-400/30 text-amber-300 px-3 py-1 rounded-full text-xs font-bold uppercase shadow-[0_0_12px_rgba(251,191,36,0.15)]">
              Target: {activeInnings.target} (Need {Math.max(0, activeInnings.target - activeInnings.score)} off {Math.max(0, 120 - (activeInnings.overs * 6 + activeInnings.balls))} balls)
            </span>
          )}
          {requiredRate && (
            <span className="text-rose-400 font-medium">
              RRR: <span className="tabular-nums font-bold font-mono">{requiredRate}</span>
            </span>
          )}
        </div>

        {/* Win Predictor TV Momentum Bar */}
        <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
            <div className="flex items-center gap-1.5 text-zinc-200">
              <span className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_currentColor]" style={{ backgroundColor: teamColors[activeInnings.battingTeam] || "#facc15", color: teamColors[activeInnings.battingTeam] || "#facc15" }} />
              <span className="truncate max-w-[110px] sm:max-w-none">{activeInnings.battingTeam}</span>
              <span className="font-bold text-amber-300">{winProbability.batWinPct}%</span>
            </div>
            <span className="text-[9px] font-bold text-zinc-500 tracking-widest uppercase">
              Win Predictor
            </span>
            <div className="flex items-center gap-1.5 text-zinc-200">
              <span className="font-bold text-sky-300">{winProbability.bowlWinPct}%</span>
              <span className="truncate max-w-[110px] sm:max-w-none">{activeInnings.bowlingTeam}</span>
              <span className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_currentColor]" style={{ backgroundColor: teamColors[activeInnings.bowlingTeam] || "#38bdf8", color: teamColors[activeInnings.bowlingTeam] || "#38bdf8" }} />
            </div>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/5 border border-white/10 overflow-hidden flex">
            <div
              className="h-full transition-all duration-300 shadow-[0_0_10px_currentColor]"
              style={{
                width: `${winProbability.batWinPct}%`,
                backgroundColor: teamColors[activeInnings.battingTeam] || "#facc15",
                color: teamColors[activeInnings.battingTeam] || "#facc15",
              }}
            />
            <div
              className="h-full transition-all duration-300 shadow-[0_0_10px_currentColor]"
              style={{
                width: `${winProbability.bowlWinPct}%`,
                backgroundColor: teamColors[activeInnings.bowlingTeam] || "#38bdf8",
                color: teamColors[activeInnings.bowlingTeam] || "#38bdf8",
              }}
            />
          </div>
        </div>
      </div>

      {/* Broadcast Big Moment Alert Banner */}
      {lastBigEvent && (
        <div className="w-full">
          <div
            className={`p-3.5 rounded-2xl border text-center shadow-lg flex items-center justify-between px-6 backdrop-blur-xl ${
              lastBigEvent.type === "six"
                ? "bg-gradient-to-r from-purple-500/20 via-amber-500/20 to-purple-500/20 border-purple-500/40 text-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.3)]"
                : lastBigEvent.type === "four"
                  ? "bg-gradient-to-r from-sky-500/20 via-cyan-500/20 to-sky-500/20 border-sky-400/40 text-sky-200 shadow-[0_0_20px_rgba(56,189,248,0.3)]"
                  : "bg-gradient-to-r from-rose-500/20 via-red-500/20 to-rose-500/20 border-rose-500/40 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.3)]"
            }`}
          >
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center gap-2">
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
        <div className="liquid-glass-card p-4 text-left border border-amber-400/40 bg-amber-400/10 rounded-2xl shadow-[0_0_20px_rgba(251,191,36,0.15)]">
          <div className="flex items-center justify-between mb-1">
            <span className="bg-amber-400 text-black px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">
              Striker *
            </span>
            <span className="text-[10px] font-bold text-amber-300">
              ★ {striker?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-black text-white truncate">
              {striker?.player.name}
            </h3>
            {striker?.isImpactSub && (
              <span className="bg-purple-500/20 border border-purple-400/40 text-purple-300 text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10">
            <span className="text-2xl font-black font-mono text-white tabular-nums">
              {striker?.runs} <span className="text-xs text-zinc-400 font-medium">({striker?.balls})</span>
            </span>
            <span className="text-[10px] text-zinc-400 font-medium">
              4s: {striker?.fours} | 6s: {striker?.sixes}
            </span>
          </div>
        </div>

        {/* Non-Striker Batter */}
        <div className="liquid-glass-card p-4 text-left border border-white/10 rounded-2xl">
          <div className="flex items-center justify-between mb-1">
            <span className="bg-white/10 text-zinc-300 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
              Non-Striker
            </span>
            <span className="text-[10px] font-bold text-zinc-400">
              ★ {nonStriker?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-black text-white truncate">
              {nonStriker?.player.name}
            </h3>
            {nonStriker?.isImpactSub && (
              <span className="bg-purple-500/20 border border-purple-400/40 text-purple-300 text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10">
            <span className="text-2xl font-black font-mono text-white tabular-nums">
              {nonStriker?.runs} <span className="text-xs text-zinc-400 font-medium">({nonStriker?.balls})</span>
            </span>
            <span className="text-[10px] text-zinc-400 font-medium">
              4s: {nonStriker?.fours} | 6s: {nonStriker?.sixes}
            </span>
          </div>
        </div>

        {/* Current Bowler */}
        <div className="liquid-glass-card p-4 text-left border border-sky-400/40 bg-sky-500/10 rounded-2xl shadow-[0_0_20px_rgba(56,189,248,0.15)]">
          <div className="flex items-center justify-between mb-1">
            <span className="bg-sky-400 text-black px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">
              Current Bowler
            </span>
            <span className="text-[10px] font-bold text-sky-300">
              ★ {bowler?.player.rating || 80}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-black text-white truncate">
              {bowler?.player.name}
            </h3>
            {bowler?.isImpactSub && (
              <span className="bg-purple-500/20 border border-purple-400/40 text-purple-300 text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                ⚡ IMPACT
              </span>
            )}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10">
            <span className="text-2xl font-black font-mono text-white tabular-nums">
              {bowler?.wickets}-{bowler?.runsConceded}
            </span>
            <span className="text-[10px] text-zinc-300 font-mono font-bold tabular-nums">
              {bowler?.overs}.{bowler?.ballsInCurrentOver} ov (Max 4)
            </span>
          </div>
        </div>
      </div>

      {/* Over Timeline Balls */}
      <div className="liquid-glass-card p-3.5 flex items-center justify-between border border-white/10 rounded-2xl">
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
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
                  className={`w-7 h-7 rounded-xl border flex items-center justify-center text-[11px] font-bold shadow-md ${
                    isW
                      ? "bg-rose-500/20 border-rose-500/50 text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.3)]"
                      : isSix
                        ? "bg-purple-500/20 border-purple-400/50 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.3)]"
                        : isFour
                          ? "bg-sky-500/20 border-sky-400/50 text-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.3)]"
                          : isDot
                            ? "bg-white/5 border-white/10 text-zinc-500"
                            : "bg-amber-400/20 border-amber-400/50 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.3)] font-mono"
                  }`}
                >
                  {b}
                </div>
              );
            })
          ) : (
            <span className="text-xs text-zinc-500 font-medium italic">New over starting...</span>
          )}
        </div>
      </div>

      {/* TACTICAL CONTROLS & IMPACT PLAYER LAUNCHER */}
      <div className="liquid-glass-card p-4 sm:p-5 space-y-3 border border-white/10 rounded-2xl">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300">
            {isUserBatting ? "Batting Intent (You Batting):" : "Bowling Tactic (You Bowling):"}
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {isUserBowling && (
              <button
                onClick={() => setShowNextBowlerModal(true)}
                className="px-2.5 py-1 liquid-glass-interactive rounded-lg text-[10px] uppercase font-bold text-sky-300 border border-sky-400/30 bg-sky-500/10 cursor-pointer"
              >
                Change Bowler
              </button>
            )}

            <button
              onClick={() => setShowImpactModal(true)}
              className={`px-2.5 py-1 rounded-lg text-[10px] uppercase font-bold border transition-all cursor-pointer ${
                impactPlayerUsed
                  ? "bg-white/5 text-zinc-500 border-white/10 cursor-not-allowed"
                  : "bg-purple-500/20 text-purple-300 border-purple-400/40 shadow-[0_0_12px_rgba(168,85,247,0.2)]"
              }`}
            >
              <Zap className="w-3 h-3 inline mr-1" />
              ⚡ Impact Player ({impactPlayerUsed ? "Used" : "Available"})
            </button>

            <button
              onClick={() => setShowTimeoutModal(true)}
              className="px-2.5 py-1 liquid-glass-interactive rounded-lg text-[10px] uppercase font-bold text-amber-300 border border-amber-400/30 bg-amber-400/10 cursor-pointer"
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
                className={`p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  aggression === id
                    ? "bg-amber-400 text-black border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.35)]"
                    : "liquid-glass-interactive text-zinc-300 border-white/10"
                }`}
              >
                <div className="mb-1"><Icon className="w-4 h-4" /></div>
                <div className="text-[11px] font-bold truncate leading-tight uppercase tracking-wider">{label}</div>
                <div className="text-[9px] font-medium opacity-80">{desc}</div>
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
                className={`p-2.5 rounded-xl border transition-all text-left cursor-pointer ${
                  bowlingTactic === id
                    ? "bg-sky-400 text-black border-sky-300 shadow-[0_0_15px_rgba(56,189,248,0.35)]"
                    : "liquid-glass-interactive text-zinc-300 border-white/10"
                }`}
              >
                <div className="mb-1"><Icon className="w-4 h-4" /></div>
                <div className="text-[11px] font-bold truncate leading-tight uppercase tracking-wider">{label}</div>
                <div className="text-[9px] font-medium opacity-80">{desc}</div>
              </button>
            ))}
          </div>
        )}

        {/* Action Simulation Execution Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 pt-2 border-t border-white/10">
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleNextBall}
            className="py-3 px-3 btn-primary text-xs font-black uppercase tracking-widest sm:flex-1 shadow-[0_0_20px_rgba(251,191,36,0.35)] text-black rounded-xl cursor-pointer"
          >
            <Play className="w-4 h-4 mr-1 fill-black inline" /> Next Ball
          </button>
          <button
            onClick={() => setAutoPlay(!autoPlay)}
            className={`py-3 px-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
              autoPlay
                ? "bg-rose-500 text-white border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.4)]"
                : "liquid-glass-interactive text-zinc-200 border-white/10"
            }`}
          >
            <FastForward className="w-4 h-4 mr-1 inline" /> {autoPlay ? "Pause Auto" : "Auto-Play"}
          </button>
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleSimOver}
            className="py-3 px-3 liquid-glass-interactive rounded-xl text-xs font-bold uppercase tracking-wider border border-white/10 text-zinc-200 cursor-pointer"
          >
            Sim Over
          </button>
          <button
            disabled={activeInnings.isCompleted}
            onClick={handleOpenBowlingPlannerOrSim}
            className="py-3 px-3 liquid-glass-interactive rounded-xl text-xs font-bold uppercase tracking-wider border border-amber-400/30 text-amber-300 bg-amber-400/10 cursor-pointer"
          >
            Sim Innings
          </button>
        </div>
      </div>

      {/* Live Ball-by-Ball Commentary Stream */}
      <div className="liquid-glass-card p-5 text-left space-y-3 border border-white/10 rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <span className="text-xs font-bold text-white flex items-center gap-2 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
            Live Commentary
          </span>
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
            {matchTitle}
          </span>
        </div>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {activeInnings.recentCommentary.map((c, i) => (
            <div
              key={i}
              className={`p-2.5 rounded-xl text-xs font-medium leading-relaxed border transition-colors ${
                i === 0
                  ? "bg-amber-400/15 border-amber-400/30 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.15)]"
                  : "bg-white/[0.02] border-white/5 text-zinc-400"
              }`}
            >
              {c}
            </div>
          ))}
        </div>
      </div>
      {/* MODAL: TACTICAL BOWLING PLANNER */}
      {showBowlingPlannerModal && activeInnings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-3 sm:px-4 py-4 sm:py-8 overflow-y-auto font-sans">
          <div className="liquid-glass-card liquid-shimmer p-5 sm:p-7 max-w-3xl w-full text-left space-y-5 border border-white/20 bg-[#0d111a]/95 backdrop-blur-2xl rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="badge-cyan mb-1.5 inline-block text-[10px] font-bold uppercase tracking-wider">
                  Bowling Strategy
                </span>
                <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-wider">
                  {activeInnings.bowlingTeam} Overs Plan
                </h3>
              </div>
              <button
                onClick={() => setShowBowlingPlannerModal(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white font-bold text-xs transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-zinc-400 mr-1 uppercase tracking-wider">Presets:</span>
              <button
                type="button"
                onClick={() => handleApplyPreset("balanced")}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  bowlingPreset === "balanced"
                    ? "bg-amber-400/20 border-amber-400 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.3)]"
                    : "bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10"
                }`}
              >
                Balanced
              </button>

              <button
                type="button"
                onClick={() => handleApplyPreset("pace")}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  bowlingPreset === "pace"
                    ? "bg-cyan-400/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.3)]"
                    : "bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10"
                }`}
              >
                Pace Heavy
              </button>

              <button
                type="button"
                onClick={() => handleApplyPreset("spin")}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  bowlingPreset === "spin"
                    ? "bg-purple-400/20 border-purple-400 text-purple-300 shadow-[0_0_12px_rgba(192,132,252,0.3)]"
                    : "bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10"
                }`}
              >
                Spin Heavy
              </button>
            </div>

            {/* Live Quota Bar */}
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                Bowler Quota (Max 4 overs)
              </div>
              <div className="flex flex-wrap gap-2">
                {activeInnings.bowlers.map((bw, bIdx) => {
                  const allocatedOvers = customBowlingPlan.filter((pIdx, oIdx) => oIdx >= activeInnings.overs && pIdx === bIdx).length + bw.overs;
                  const isFull = allocatedOvers === 4;
                  const isOver = allocatedOvers > 4;

                  return (
                    <span
                      key={bIdx}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                        isOver
                          ? "bg-rose-500/20 border-rose-500/40 text-rose-300"
                          : isFull
                            ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.2)]"
                            : "bg-white/5 border-white/10 text-zinc-300"
                      }`}
                    >
                      <span>{bw.player.name}</span>
                      <span className="font-mono text-[11px] font-bold opacity-80">{allocatedOvers}/4</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* 3 Match Phase Segments */}
            <div className="space-y-4">
              {/* Powerplay */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-300 uppercase tracking-widest px-1">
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
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                          isAlreadyBowled
                            ? "bg-white/[0.02] border-white/5 opacity-50 text-zinc-500"
                            : isConsecutive
                              ? "bg-rose-500/10 border-rose-500/40 text-white"
                              : "bg-white/[0.04] border-white/10 text-white"
                        }`}
                      >
                        <span className="text-xs font-bold text-zinc-400 shrink-0 w-14">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-medium text-zinc-500 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-bold bg-[#141824] text-white rounded-lg px-2 py-1 border border-white/10 focus:outline-none focus:border-amber-400 cursor-pointer truncate"
                          >
                            {activeInnings.bowlers.map((b, bIdx) => (
                              <option key={bIdx} value={bIdx} className="bg-[#141824] text-white">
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
              <div className="space-y-2">
                <div className="text-xs font-bold text-cyan-300 uppercase tracking-widest px-1">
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
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                          isAlreadyBowled
                            ? "bg-white/[0.02] border-white/5 opacity-50 text-zinc-500"
                            : isConsecutive
                              ? "bg-rose-500/10 border-rose-500/40 text-white"
                              : "bg-white/[0.04] border-white/10 text-white"
                        }`}
                      >
                        <span className="text-xs font-bold text-zinc-400 shrink-0 w-14">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-medium text-zinc-500 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-bold bg-[#141824] text-white rounded-lg px-2 py-1 border border-white/10 focus:outline-none focus:border-cyan-400 cursor-pointer truncate"
                          >
                            {activeInnings.bowlers.map((b, bIdx) => (
                              <option key={bIdx} value={bIdx} className="bg-[#141824] text-white">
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
              <div className="space-y-2">
                <div className="text-xs font-bold text-rose-300 uppercase tracking-widest px-1">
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
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                          isAlreadyBowled
                            ? "bg-white/[0.02] border-white/5 opacity-50 text-zinc-500"
                            : isConsecutive
                              ? "bg-rose-500/10 border-rose-500/40 text-white"
                              : "bg-white/[0.04] border-white/10 text-white"
                        }`}
                      >
                        <span className="text-xs font-bold text-zinc-400 shrink-0 w-14">
                          Over {overIdx + 1}
                        </span>

                        {isAlreadyBowled ? (
                          <span className="text-xs font-medium text-zinc-500 truncate">
                            {activeInnings.bowlers[assignedBowlerIdx]?.player.name || "Completed"}
                          </span>
                        ) : (
                          <select
                            value={assignedBowlerIdx}
                            onChange={(e) => handleUpdateOverBowler(overIdx, Number(e.target.value))}
                            className="flex-1 text-xs font-bold bg-[#141824] text-white rounded-lg px-2 py-1 border border-white/10 focus:outline-none focus:border-rose-400 cursor-pointer truncate"
                          >
                            {activeInnings.bowlers.map((b, bIdx) => (
                              <option key={bIdx} value={bIdx} className="bg-[#141824] text-white">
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
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowBowlingPlannerModal(false)}
                className="px-5 py-2.5 liquid-glass-interactive rounded-xl border border-white/10 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecutePlannedSimulation}
                className="px-6 py-2.5 btn-primary text-xs uppercase tracking-wider cursor-pointer"
              >
                Simulate Innings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: IMPACT PLAYER ACTIVATION */}
      {showImpactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4 py-8 overflow-y-auto font-sans">
          <div className="liquid-glass-card liquid-shimmer p-6 sm:p-7 max-w-xl w-full text-left space-y-5 border border-purple-500/30 bg-[#0d111a]/95 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-purple-500/10">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 font-bold shadow-[0_0_15px_rgba(168,85,247,0.3)]">
                  ⚡
                </div>
                <div>
                  <h3 className="text-base font-black text-white uppercase tracking-wider">
                    BCCI Official Impact Player
                  </h3>
                  <p className="text-xs text-zinc-400 font-medium">
                    Replace 1 player in your active lineup with a nominated sub.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowImpactModal(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white font-bold text-xs transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Rule Banner */}
            <div className="p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/25 text-xs text-purple-200 space-y-1.5 shadow-[0_0_15px_rgba(168,85,247,0.1)]">
              <div className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-purple-300">
                <Sparkles className="w-4 h-4 stroke-[2.5]" />
                IPL Impact Player Regulations:
              </div>
              <p className="text-[11px] font-medium leading-relaxed text-zinc-300">
                • 1 substitution per team per match. Replaced player cannot return.
                <br />
                • If Starting XI had 4 Overseas players, you can only bring in an Indian substitute.
                <br />
                • Incoming bowler gets full quota of 4 overs.
              </p>
            </div>

            {/* Step 1 */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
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
                      className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? "bg-purple-500/20 border-purple-400 text-white shadow-[0_0_15px_rgba(168,85,247,0.3)]"
                          : check.allowed
                            ? "bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-white"
                            : "bg-white/[0.01] border-white/5 text-zinc-600 cursor-not-allowed opacity-40"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs uppercase truncate text-white">{sub.name}</span>
                          {sub.overseas && (
                            <span className="text-[8px] font-bold bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 px-1 rounded">
                              OS
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-400 font-medium">
                          {sub.role}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-amber-300">
                        ★ {sub.rating}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2 */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
                2. Select Active Player Being Replaced:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                {userActiveXI.map((p) => {
                  const isSelected = selectedOutgoingPlayer === p.name;
                  return (
                    <button
                      key={p.name}
                      onClick={() => {
                        soundEngine.playPopSound(600);
                        setSelectedOutgoingPlayer(p.name);
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs transition cursor-pointer ${
                        isSelected
                          ? "bg-amber-400/20 border-amber-400 text-amber-200 font-bold shadow-[0_0_12px_rgba(251,191,36,0.25)]"
                          : "bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-300"
                      }`}
                    >
                      <div className="font-bold truncate text-[11px] text-white">{p.name}</div>
                      <span className="text-[9px] text-zinc-400">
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
              className={`w-full py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest border flex items-center justify-center gap-2 transition cursor-pointer ${
                selectedIncomingAndOutgoing(selectedImpactPlayer, selectedOutgoingPlayer) && !impactPlayerUsed
                  ? "bg-gradient-to-r from-purple-500 to-indigo-600 text-white border-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:brightness-110"
                  : "bg-white/5 border-white/10 text-zinc-600 cursor-not-allowed shadow-none"
              }`}
            >
              <Zap className="w-4 h-4 stroke-[2.5]" /> Confirm Impact Player Substitution
            </button>
          </div>
        </div>
      )}

      {/* MODAL: NEXT BATTER SELECTION */}
      {showNextBatterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4 font-sans">
          <div className="liquid-glass-card liquid-shimmer p-6 max-w-md w-full text-left space-y-4 border border-rose-500/30 bg-[#0d111a]/95 backdrop-blur-2xl rounded-3xl shadow-2xl">
            <div>
              <span className="badge-red mb-1.5 inline-block text-[10px] font-bold uppercase tracking-wider">
                Wicket Fallen!
              </span>
              <h3 className="text-lg font-black text-white tracking-tight uppercase">
                Choose Next Batsman
              </h3>
              <p className="text-xs text-zinc-400 font-medium">
                Select your incoming batsman from available players in Playing XI.
              </p>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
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
                    className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 hover:border-amber-400/50 hover:bg-amber-400/10 flex items-center justify-between text-xs font-bold transition cursor-pointer"
                  >
                    <div className="text-left">
                      <div className="font-bold text-white">{b.player.name}</div>
                      <span className="text-[10px] text-zinc-400">{b.player.role}</span>
                    </div>
                    <span className="text-xs font-bold text-amber-300 bg-amber-400/20 border border-amber-400/30 px-2 py-0.5 rounded-lg">
                      ★ {b.player.rating}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4 font-sans">
          <div className="liquid-glass-card liquid-shimmer p-6 max-w-md w-full text-left space-y-4 border border-cyan-500/30 bg-[#0d111a]/95 backdrop-blur-2xl rounded-3xl shadow-2xl">
            <div>
              <span className="badge-cyan mb-1.5 inline-block text-[10px] font-bold uppercase tracking-wider">
                Over Completed
              </span>
              <h3 className="text-lg font-black text-white tracking-tight uppercase">
                Select Bowler for Over {activeInnings.overs + 1}
              </h3>
              <p className="text-xs text-zinc-400 font-medium">
                Pick an eligible bowler (max 4 overs, not consecutive overs).
              </p>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {activeInnings.bowlers.map((bw, idx) => {
                if (bw.subbedOut || bw.overs >= 4 || idx === activeInnings.lastBowlerIndex) return null;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectNextBowler(idx)}
                    className="w-full p-3 rounded-xl bg-white/[0.04] border border-white/10 hover:border-cyan-400/50 hover:bg-cyan-400/10 flex items-center justify-between text-xs font-bold transition cursor-pointer"
                  >
                    <div className="text-left">
                      <div className="font-bold text-white">{bw.player.name}</div>
                      <span className="text-[10px] text-zinc-400">
                        {bw.overs} ov bowled ({bw.wickets}-{bw.runsConceded})
                      </span>
                    </div>
                    <span className="text-xs font-bold text-cyan-300 bg-cyan-400/20 border border-cyan-400/30 px-2 py-0.5 rounded-lg">
                      ★ {bw.player.rating}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4 font-sans">
          <div className="liquid-glass-card liquid-shimmer p-7 max-w-sm w-full text-center space-y-4 border border-amber-400/30 bg-[#0d111a]/95 backdrop-blur-2xl rounded-3xl shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center mx-auto text-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.2)]">
              <Clock className="w-7 h-7 stroke-[2.5]" />
            </div>
            <h3 className="text-lg font-black text-white uppercase tracking-wider">
              CEAT Strategic Time-Out (2:30 Min)
            </h3>
            <p className="text-xs text-zinc-400 font-medium leading-relaxed">
              Captains and coaches regroup! Assess pitch conditions, target run-rates, and execute tactical impact subs.
            </p>
            <button
              onClick={() => setShowTimeoutModal(false)}
              className="w-full py-3 btn-primary text-xs uppercase tracking-wider cursor-pointer"
            >
              Resume Match
            </button>
          </div>
        </div>
      )}

      {/* MODAL: FULL MATCH SCORECARD */}
      {viewScorecardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4 py-8 overflow-y-auto font-sans">
          <div className="liquid-glass-card liquid-shimmer p-6 max-w-2xl w-full text-left space-y-5 border border-white/20 bg-[#0d111a]/95 backdrop-blur-2xl rounded-3xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wider">
                  Full Match Scorecard
                </h3>
                <p className="text-xs text-zinc-400 font-medium">{matchTitle} • {venue}</p>
              </div>
              <button
                onClick={() => setViewScorecardModal(false)}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white font-bold text-xs transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Innings 1 Scorecard */}
            {innings1 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between bg-amber-400/15 border border-amber-400/30 p-3 rounded-xl text-xs font-bold text-amber-300">
                  <span className="uppercase tracking-wider">{innings1.battingTeam} (Innings 1)</span>
                  <span className="font-mono text-sm font-bold">{innings1.score}/{innings1.wickets} ({innings1.overs}.{innings1.balls} ov)</span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {innings1.batters.map((b, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px] px-3 py-2 bg-white/[0.03] rounded-xl border border-white/10">
                      <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                        <span className="font-bold text-white">{b.player.name}</span>
                        {b.isImpactSub && <span className="text-[8px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1 rounded font-bold">IMPACT</span>}
                        {b.subbedOut && <span className="text-[8px] bg-zinc-700/40 text-zinc-400 px-1 rounded font-medium">OUT</span>}
                      </div>
                      <span className="text-zinc-400 text-[10px]">{b.dismissal || (b.isOut ? "out" : "not out")}</span>
                      <span className="font-mono font-bold text-zinc-200 tabular-nums">{b.runs} ({b.balls}b, {b.fours}x4, {b.sixes}x6)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Innings 2 Scorecard */}
            {innings2 && (
              <div className="space-y-3 pt-3 border-t border-white/10">
                <div className="flex items-center justify-between bg-cyan-400/15 border border-cyan-400/30 p-3 rounded-xl text-xs font-bold text-cyan-300">
                  <span className="uppercase tracking-wider">{innings2.battingTeam} (Innings 2)</span>
                  <span className="font-mono text-sm font-bold">{innings2.score}/{innings2.wickets} ({innings2.overs}.{innings2.balls} ov)</span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {innings2.batters.map((b, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px] px-3 py-2 bg-white/[0.03] rounded-xl border border-white/10">
                      <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                        <span className="font-bold text-white">{b.player.name}</span>
                        {b.isImpactSub && <span className="text-[8px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1 rounded font-bold">IMPACT</span>}
                        {b.subbedOut && <span className="text-[8px] bg-zinc-700/40 text-zinc-400 px-1 rounded font-medium">OUT</span>}
                      </div>
                      <span className="text-zinc-400 text-[10px]">{b.dismissal || (b.isOut ? "out" : "not out")}</span>
                      <span className="font-mono font-bold text-zinc-200 tabular-nums">{b.runs} ({b.balls}b, {b.fours}x4, {b.sixes}x6)</span>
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
