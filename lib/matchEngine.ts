// T20 Match Simulation Engine with Authentic IPL Impact Subs, Interactive Batsman & Bowler Selection

export type BattingAggression = "defend" | "rotate" | "attack" | "sixes";
export type BowlingTactic = "good_length" | "yorker" | "bouncer" | "slower_ball";

export interface MatchPlayer {
  name: string;
  role: string;
  rating: number;
  style?: string;
  overseas?: boolean;
  country?: string;
  price?: number | string;
  isImpactSub?: boolean;
  subbedOut?: boolean;
}

export interface BatterStats {
  player: MatchPlayer;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissal?: string;
  isImpactSub?: boolean;
  subbedOut?: boolean;
}

export interface BowlerStats {
  player: MatchPlayer;
  overs: number;
  ballsInCurrentOver: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  dots: number;
  isImpactSub?: boolean;
  subbedOut?: boolean;
}

export interface BallOutcome {
  runs: number;
  isWicket: boolean;
  wicketType?: "bowled" | "caught" | "lbw" | "run-out" | "stumped";
  isExtra: boolean;
  extraType?: "wide" | "no-ball";
  commentary: string;
  strikerRuns: number;
  strikerBalls: number;
  bowlerWickets: number;
  bowlerRuns: number;
  requiresNextBatterSelection?: boolean;
  requiresNextBowlerSelection?: boolean;
}

export interface InningsState {
  battingTeam: string;
  bowlingTeam: string;
  score: number;
  wickets: number;
  overs: number;
  balls: number; // 0 to 5
  target?: number;
  isCompleted: boolean;
  strikerIndex: number;
  nonStrikerIndex: number;
  currentBowlerIndex: number;
  lastBowlerIndex?: number;
  batters: BatterStats[];
  bowlers: BowlerStats[];
  currentOverBalls: string[];
  recentCommentary: string[];
  waitingForNextBatter?: boolean;
  waitingForNextBowler?: boolean;
  impactSubUsed?: boolean;
  activeImpactPlayer?: MatchPlayer;
  subbedOutPlayer?: MatchPlayer;
  aiImpactSubUsed?: boolean;
  aiActiveImpactPlayer?: MatchPlayer;
}

// Check Real IPL Overseas Rule for Impact Player
export function canUseImpactPlayer(
  startingXI: MatchPlayer[],
  chosenSub: MatchPlayer
): { allowed: boolean; reason?: string } {
  const overseasCountInXI = startingXI.filter((p) => p.overseas).length;
  if (overseasCountInXI >= 4 && chosenSub.overseas) {
    return {
      allowed: false,
      reason: "BCCI IPL Rule: Starting XI already has 4 Overseas players. The Impact Player must be an Indian player.",
    };
  }
  return { allowed: true };
}

export function initializeInnings(
  battingTeam: string,
  bowlingTeam: string,
  battingXI: MatchPlayer[],
  bowlingXI: MatchPlayer[],
  target?: number
): InningsState {
  const batters: BatterStats[] = battingXI.map((p) => ({
    player: p,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    isOut: false,
    isImpactSub: p.isImpactSub || false,
    subbedOut: p.subbedOut || false,
  }));

  // STRICTLY filter genuine Bowlers and All-rounders
  let candidateBowlers = bowlingXI.filter(
    (p) => (p.role === "Bowler" || p.role === "All-rounder") && !p.subbedOut
  );

  if (candidateBowlers.length < 5) {
    const nonKeepers = bowlingXI.filter((p) => p.role !== "Wicketkeeper" && !p.subbedOut);
    candidateBowlers = nonKeepers.length >= 5 ? nonKeepers : bowlingXI;
  }

  // Sort bowlers so opening fast bowlers & specialists take the new ball
  const openingSpecialists = candidateBowlers.filter(
    (p) =>
      p.role === "Bowler" &&
      (p.style?.toLowerCase().includes("fast") ||
        p.style?.toLowerCase().includes("seam") ||
        p.style?.toLowerCase().includes("swing") ||
        p.style?.toLowerCase().includes("pace") ||
        p.style?.toLowerCase().includes("yorker") ||
        p.style?.toLowerCase().includes("express") ||
        p.style?.toLowerCase().includes("bounce"))
  );
  const remainingBowlers = candidateBowlers.filter((p) => !openingSpecialists.includes(p));
  const sortedBowlers = [...openingSpecialists, ...remainingBowlers];

  const bowlers: BowlerStats[] = sortedBowlers.map((p) => ({
    player: p,
    overs: 0,
    ballsInCurrentOver: 0,
    maidens: 0,
    runsConceded: 0,
    wickets: 0,
    dots: 0,
    isImpactSub: p.isImpactSub || false,
    subbedOut: false,
  }));

  return {
    battingTeam,
    bowlingTeam,
    score: 0,
    wickets: 0,
    overs: 0,
    balls: 0,
    target,
    isCompleted: false,
    strikerIndex: 0,
    nonStrikerIndex: 1,
    currentBowlerIndex: 0,
    batters,
    bowlers,
    currentOverBalls: [],
    waitingForNextBatter: false,
    waitingForNextBowler: false,
    impactSubUsed: false,
    aiImpactSubUsed: false,
    recentCommentary: [
      `${battingTeam} walk out to bat! Openers ${batters[0]?.player.name} & ${batters[1]?.player.name} take their crease.`,
    ],
  };
}

export function simulateBall(
  innings: InningsState,
  battingAggression: BattingAggression = "rotate",
  bowlingTactic: BowlingTactic = "good_length",
  isUserBattingTeam: boolean = false,
  isUserBowlingTeam: boolean = false
): { nextInnings: InningsState; outcome: BallOutcome } {
  if (innings.isCompleted || innings.waitingForNextBatter || innings.waitingForNextBowler) {
    return {
      nextInnings: innings,
      outcome: {
        runs: 0,
        isWicket: false,
        isExtra: false,
        commentary: innings.waitingForNextBatter
          ? "Waiting for captain to select next batsman."
          : innings.waitingForNextBowler
            ? "Waiting for captain to select next bowler."
            : "Innings already concluded.",
        strikerRuns: 0,
        strikerBalls: 0,
        bowlerWickets: 0,
        bowlerRuns: 0,
      },
    };
  }

  const striker = innings.batters[innings.strikerIndex];
  const bowler = innings.bowlers[innings.currentBowlerIndex] || innings.bowlers[0];

  const overNum = innings.overs;
  const isPowerplay = overNum < 6;
  const isDeath = overNum >= 15;

  const batterRating = striker?.player.rating || 80;
  const bowlerRating = bowler?.player.rating || 80;

  // Base Probability
  let dotProb = 0.36;
  let singleProb = 0.34;
  let twoProb = 0.08;
  let fourProb = 0.12;
  let sixProb = 0.05;
  let wicketProb = 0.05;

  // Batting Aggression Effects
  if (battingAggression === "defend") {
    dotProb += 0.35;
    singleProb -= 0.15;
    fourProb -= 0.08;
    sixProb -= 0.04;
    wicketProb -= 0.03;
  } else if (battingAggression === "attack") {
    dotProb -= 0.1;
    singleProb -= 0.1;
    fourProb += 0.12;
    sixProb += 0.08;
    wicketProb += 0.04;
  } else if (battingAggression === "sixes") {
    dotProb -= 0.15;
    singleProb -= 0.18;
    fourProb += 0.08;
    sixProb += 0.18;
    wicketProb += 0.09;
  }

  // Bowling Tactic Effects
  if (bowlingTactic === "yorker") {
    dotProb += 0.12;
    fourProb -= 0.05;
    sixProb -= 0.04;
    wicketProb += 0.06;
  } else if (bowlingTactic === "bouncer") {
    dotProb += 0.06;
    twoProb += 0.04;
    fourProb += 0.02;
    wicketProb += 0.05;
  } else if (bowlingTactic === "slower_ball") {
    dotProb += 0.1;
    sixProb -= 0.06;
    fourProb -= 0.04;
    wicketProb += 0.06;
  } else if (bowlingTactic === "good_length") {
    dotProb += 0.08;
    singleProb += 0.04;
    fourProb -= 0.04;
    sixProb -= 0.04;
  }

  if (isPowerplay) {
    fourProb += 0.05;
    dotProb += 0.02;
  } else if (isDeath) {
    sixProb += 0.08;
    wicketProb += 0.04;
    dotProb -= 0.05;
  }

  const diff = (batterRating - bowlerRating) / 100;
  fourProb += diff * 0.1;
  sixProb += diff * 0.08;
  wicketProb -= diff * 0.05;

  const rand = Math.random();
  let runs = 0;
  let isWicket = false;
  let wicketType: "bowled" | "caught" | "lbw" | "run-out" | "stumped" = "caught";
  let displayChar = "0";

  const cumWicket = Math.max(0.02, wicketProb);
  const cumSix = cumWicket + Math.max(0.02, sixProb);
  const cumFour = cumSix + Math.max(0.05, fourProb);
  const cumTwo = cumFour + Math.max(0.04, twoProb);
  const cumSingle = cumTwo + Math.max(0.15, singleProb);

  let commentaryText = "";

  if (rand < cumWicket) {
    isWicket = true;
    displayChar = "W";
    const wTypeRand = Math.random();
    if (bowlingTactic === "yorker" && wTypeRand < 0.6) {
      wicketType = "bowled";
      commentaryText = `WHAT A YORKER! ${bowler.player.name} fires in a searing yorker that shatters the base of middle stump! ${striker.player.name} is clean bowled!`;
    } else if (bowlingTactic === "yorker" && wTypeRand < 0.85) {
      wicketType = "lbw";
      commentaryText = `PIN-POINT YORKER! Trapped right on the boot in front of leg stump! Loud shout and the umpire signals OUT!`;
    } else if (bowlingTactic === "bouncer") {
      wicketType = "caught";
      commentaryText = `NASTY BOUNCER! ${striker.player.name} tries to pull, gets a top-edge swirling high in the air, taken cleanly!`;
    } else if (bowlingTactic === "slower_ball") {
      wicketType = "caught";
      commentaryText = `DECEIVED BY THE SLOWER BALL! ${striker.player.name} swings early, leading edge lobbed straight to mid-off!`;
    } else if (wTypeRand < 0.5) {
      wicketType = "caught";
      commentaryText = `OUT! Caught! ${striker.player.name} mistimes it high in the air and the catch is taken off ${bowler.player.name}!`;
    } else if (wTypeRand < 0.75) {
      wicketType = "bowled";
      commentaryText = `OUT! Bowled him! Clean through the gate! ${bowler.player.name} shatters the stumps!`;
    } else if (wTypeRand < 0.9) {
      wicketType = "lbw";
      commentaryText = `OUT! LBW! Trapped in front of middle stump! Umpire raises the finger.`;
    } else {
      wicketType = "run-out";
      commentaryText = `OUT! Run Out! Sharp direct hit from the inner ring catches ${striker.player.name} short!`;
    }
  } else if (rand < cumSix) {
    runs = 6;
    displayChar = "6";
    const sixComments = [
      `SIX! High, handsome and into the stands! Clean hit by ${striker.player.name}!`,
      `MAXIMUM! Dispatched over long-on!`,
      `Clean strike into the upper tier off ${bowler.player.name}!`,
    ];
    commentaryText = sixComments[Math.floor(Math.random() * sixComments.length)];
  } else if (rand < cumFour) {
    runs = 4;
    displayChar = "4";
    const fourComments = [
      `FOUR! Glorious cover drive piercing the infield from ${striker.player.name}!`,
      `FOUR! Cut away sharply past backward point to the boundary fence!`,
      `FOUR! Pulled with authority through deep mid-wicket!`,
    ];
    commentaryText = fourComments[Math.floor(Math.random() * fourComments.length)];
  } else if (rand < cumTwo) {
    runs = 2;
    displayChar = "2";
    commentaryText = `Pushed into the deep pocket, aggressive running for two.`;
  } else if (rand < cumSingle) {
    runs = 1;
    displayChar = "1";
    commentaryText = `Tapped into the gap for a quick single, rotates the strike.`;
  } else {
    runs = 0;
    displayChar = ".";
    const dotComments =
      bowlingTactic === "yorker"
        ? [
          `Targeted toe-crushing yorker! Dug out back to ${bowler.player.name}. No run.`,
          `Deadly yorker right in the blockhole! Defended just in time.`,
        ]
        : bowlingTactic === "bouncer"
          ? [
            `Fiery bouncer whizzing past the helmet grill! ${striker.player.name} ducks under it.`,
            `Short and sharp bumper! Batsman swayed out of the way.`,
          ]
          : bowlingTactic === "slower_ball"
            ? [
              `Clever slower ball cutter! Batsman completely beaten for pace outside off.`,
              `Deceptive knuckle ball dips on the batsman, defended softly.`,
            ]
            : [
              `Dot ball. Good tight line and length by ${bowler.player.name}.`,
              `No run. Defended solidly back down the pitch.`,
              `Beaten outside off! Sharp bounce past the edge.`,
            ];
    commentaryText = dotComments[Math.floor(Math.random() * dotComments.length)];
  }

  const nextBatters = [...innings.batters];
  const nextBowlers = [...innings.bowlers];
  const nextOverBalls = [...innings.currentOverBalls, displayChar];

  const curStriker = { ...nextBatters[innings.strikerIndex] };
  curStriker.balls += 1;
  curStriker.runs += runs;
  if (runs === 4) curStriker.fours += 1;
  if (runs === 6) curStriker.sixes += 1;
  if (isWicket) {
    curStriker.isOut = true;
    curStriker.dismissal = `${wicketType} b ${bowler.player.name}`;
  }
  nextBatters[innings.strikerIndex] = curStriker;

  const curBowler = { ...bowler };
  curBowler.ballsInCurrentOver += 1;
  curBowler.runsConceded += runs;
  if (isWicket) curBowler.wickets += 1;
  if (runs === 0 && !isWicket) curBowler.dots += 1;
  nextBowlers[innings.currentBowlerIndex] = curBowler;

  const nextScore = innings.score + runs;
  const nextWickets = innings.wickets + (isWicket ? 1 : 0);
  let nextBalls = innings.balls + 1;
  let nextOvers = innings.overs;
  let nextStrikerIdx = innings.strikerIndex;
  let nextNonStrikerIdx = innings.nonStrikerIndex;
  let nextBowlerIdx = innings.currentBowlerIndex;
  let lastBowlerIdx = innings.lastBowlerIndex;
  let requiresNextBatterSelection = false;
  let requiresNextBowlerSelection = false;

  if (isWicket) {
    if (nextWickets < 10) {
      if (isUserBattingTeam) {
        requiresNextBatterSelection = true;
      } else {
        const nextBatIndex = nextBatters.findIndex(
          (b, idx) => !b.isOut && !b.subbedOut && idx !== nextStrikerIdx && idx !== nextNonStrikerIdx && b.balls === 0 && b.runs === 0
        );
        if (nextBatIndex !== -1) {
          nextStrikerIdx = nextBatIndex;
        }
      }
    }
  } else if (runs % 2 === 1) {
    const temp = nextStrikerIdx;
    nextStrikerIdx = nextNonStrikerIdx;
    nextNonStrikerIdx = temp;
  }

  let isCompleted = false;

  // Target chased
  if (innings.target && nextScore >= innings.target) {
    isCompleted = true;
    commentaryText += ` Target achieved in grand fashion!`;
  }

  // All out (10 wickets)
  if (nextWickets >= 10) {
    isCompleted = true;
    commentaryText += ` All out! The batting side has been dismissed.`;
  }

  // Over complete (6 balls)
  if (nextBalls === 6) {
    nextOvers += 1;
    nextBalls = 0;
    curBowler.overs += 1;
    curBowler.ballsInCurrentOver = 0;
    lastBowlerIdx = innings.currentBowlerIndex;

    // Only swap strike between active non-dismissed partners if NO wicket fell on this ball
    if (!isWicket) {
      const temp = nextStrikerIdx;
      nextStrikerIdx = nextNonStrikerIdx;
      nextNonStrikerIdx = temp;
    }

    if (nextOvers >= 20) {
      isCompleted = true;
      commentaryText += ` 20 Overs Completed! End of the innings.`;
    } else if (isUserBowlingTeam) {
      requiresNextBowlerSelection = true;
    } else {
      // Auto pick eligible bowler for AI (max 4 overs, not the same as last over, not subbed out)
      const eligibleIndices = nextBowlers
        .map((b, idx) => ({ idx, overs: b.overs, subbedOut: b.subbedOut }))
        .filter((b) => !b.subbedOut && b.overs < 4 && b.idx !== lastBowlerIdx);

      if (eligibleIndices.length > 0) {
        nextBowlerIdx = eligibleIndices[Math.floor(Math.random() * eligibleIndices.length)].idx;
      } else {
        nextBowlerIdx = (innings.currentBowlerIndex + 1) % nextBowlers.length;
      }
    }
  }

  const nextInnings: InningsState = {
    ...innings,
    score: nextScore,
    wickets: nextWickets,
    overs: nextOvers,
    balls: nextBalls,
    isCompleted,
    strikerIndex: nextStrikerIdx,
    nonStrikerIndex: nextNonStrikerIdx,
    currentBowlerIndex: nextBowlerIdx,
    lastBowlerIndex: lastBowlerIdx,
    batters: nextBatters,
    bowlers: nextBowlers,
    currentOverBalls: nextBalls === 0 ? [] : nextOverBalls,
    waitingForNextBatter: requiresNextBatterSelection,
    waitingForNextBowler: requiresNextBowlerSelection,
    recentCommentary: [commentaryText, ...innings.recentCommentary].slice(0, 8),
  };

  const outcome: BallOutcome = {
    runs,
    isWicket,
    wicketType,
    isExtra: false,
    commentary: commentaryText,
    strikerRuns: curStriker.runs,
    strikerBalls: curStriker.balls,
    bowlerWickets: curBowler.wickets,
    bowlerRuns: curBowler.runsConceded,
    requiresNextBatterSelection,
    requiresNextBowlerSelection,
  };

  return { nextInnings, outcome };
}

// User selects next batsman from remaining available players in the XI
export function selectNextBatter(
  innings: InningsState,
  chosenBatterIndex: number
): InningsState {
  const chosenBatter = innings.batters[chosenBatterIndex];
  const commentary = `${chosenBatter?.player.name} walks out to the crease as the new batsman!`;

  let newStrikerIdx = innings.strikerIndex;
  let newNonStrikerIdx = innings.nonStrikerIndex;

  // Replace whichever slot has the dismissed/out batter
  if (innings.batters[innings.strikerIndex]?.isOut) {
    newStrikerIdx = chosenBatterIndex;
  } else if (innings.batters[innings.nonStrikerIndex]?.isOut) {
    newNonStrikerIdx = chosenBatterIndex;
  } else {
    newStrikerIdx = chosenBatterIndex;
  }

  return {
    ...innings,
    strikerIndex: newStrikerIdx,
    nonStrikerIndex: newNonStrikerIdx,
    waitingForNextBatter: false,
    recentCommentary: [commentary, ...innings.recentCommentary].slice(0, 8),
  };
}

// User selects next bowler for the upcoming over
export function selectNextBowler(
  innings: InningsState,
  chosenBowlerIndex: number
): InningsState {
  const chosenBowler = innings.bowlers[chosenBowlerIndex];
  const commentary = `${chosenBowler?.player.name} is handed the ball to bowl over ${innings.overs + 1}!`;

  return {
    ...innings,
    currentBowlerIndex: chosenBowlerIndex,
    waitingForNextBowler: false,
    recentCommentary: [commentary, ...innings.recentCommentary].slice(0, 8),
  };
}

// Real IPL Impact Player Substitution Logic
export function replaceWithImpactSub(
  innings: InningsState,
  outgoingPlayerName: string,
  impactPlayer: MatchPlayer,
  isBattingSide: boolean
): InningsState {
  const commentary = `⚡ BCCI IMPACT PLAYER ACTIVATED: ${impactPlayer.name} replaces ${outgoingPlayerName}!`;
  const taggedImpactPlayer: MatchPlayer = {
    ...impactPlayer,
    isImpactSub: true,
  };

  if (isBattingSide) {
    const nextBatters = [...innings.batters];
    let outgoingPlayerObj: MatchPlayer | undefined;

    // Find outgoing player and mark subbed out (preserve their runs and balls on the card!)
    const outgoingIdx = nextBatters.findIndex(
      (b) => b.player.name.toLowerCase() === outgoingPlayerName.toLowerCase()
    );

    if (outgoingIdx !== -1) {
      outgoingPlayerObj = nextBatters[outgoingIdx].player;
      nextBatters[outgoingIdx] = {
        ...nextBatters[outgoingIdx],
        subbedOut: true,
      };
    }

    // Append the impact player into batters array with a clean slate
    const newBatterEntry: BatterStats = {
      player: taggedImpactPlayer,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      isImpactSub: true,
    };
    nextBatters.push(newBatterEntry);
    const newBatterIndex = nextBatters.length - 1;

    let nextStrikerIdx = innings.strikerIndex;
    let nextNonStrikerIdx = innings.nonStrikerIndex;

    // If outgoing player was currently at the crease, substitute directly
    if (outgoingIdx === innings.strikerIndex) {
      nextStrikerIdx = newBatterIndex;
    } else if (outgoingIdx === innings.nonStrikerIndex) {
      nextNonStrikerIdx = newBatterIndex;
    }

    return {
      ...innings,
      batters: nextBatters,
      strikerIndex: nextStrikerIdx,
      nonStrikerIndex: nextNonStrikerIdx,
      impactSubUsed: true,
      activeImpactPlayer: taggedImpactPlayer,
      subbedOutPlayer: outgoingPlayerObj,
      recentCommentary: [commentary, ...innings.recentCommentary].slice(0, 8),
    };
  } else {
    // Bowling side substitution: add fresh bowler with 4 overs quota
    const nextBowlers = [...innings.bowlers];
    let outgoingPlayerObj: MatchPlayer | undefined;

    const outgoingIdx = nextBowlers.findIndex(
      (b) => b.player.name.toLowerCase() === outgoingPlayerName.toLowerCase()
    );

    if (outgoingIdx !== -1) {
      outgoingPlayerObj = nextBowlers[outgoingIdx].player;
      nextBowlers[outgoingIdx] = {
        ...nextBowlers[outgoingIdx],
        subbedOut: true,
      };
    }

    const newBowlerEntry: BowlerStats = {
      player: taggedImpactPlayer,
      overs: 0,
      ballsInCurrentOver: 0,
      maidens: 0,
      runsConceded: 0,
      wickets: 0,
      dots: 0,
      isImpactSub: true,
    };
    nextBowlers.push(newBowlerEntry);
    const newBowlerIndex = nextBowlers.length - 1;

    let nextBowlerIdx = innings.currentBowlerIndex;
    if (outgoingIdx === innings.currentBowlerIndex) {
      nextBowlerIdx = newBowlerIndex;
    }

    return {
      ...innings,
      bowlers: nextBowlers,
      currentBowlerIndex: nextBowlerIdx,
      impactSubUsed: true,
      activeImpactPlayer: taggedImpactPlayer,
      subbedOutPlayer: outgoingPlayerObj,
      recentCommentary: [commentary, ...innings.recentCommentary].slice(0, 8),
    };
  }
}

// AI Team Tactical Impact Player Engine
export function aiConsiderImpactSub(
  innings: InningsState,
  aiNominatedSubs: MatchPlayer[],
  aiStartingXI: MatchPlayer[],
  isAIBatting: boolean
): { updatedInnings: InningsState; subActivated: boolean; subPlayer?: MatchPlayer; outgoingPlayer?: MatchPlayer } {
  if (innings.aiImpactSubUsed || !aiNominatedSubs || aiNominatedSubs.length === 0) {
    return { updatedInnings: innings, subActivated: false };
  }

  // Filter subs allowed by BCCI 4-overseas rule
  const eligibleSubs = aiNominatedSubs.filter(
    (sub) => canUseImpactPlayer(aiStartingXI, sub).allowed
  );
  if (eligibleSubs.length === 0) {
    return { updatedInnings: innings, subActivated: false };
  }

  // Conditions for AI to activate sub:
  // 1. If AI is bowling and over >= 7: bring in an extra strike bowler
  // 2. If AI is batting and wickets >= 3: bring in a power batsman/finisher
  let shouldSub = false;
  let targetSub: MatchPlayer | undefined;
  let outgoingName = "";

  if (!isAIBatting && innings.overs >= 7 && Math.random() < 0.6) {
    // Pick best bowler from eligible subs
    const bowlerSubs = eligibleSubs.filter((p) => p.role === "Bowler" || p.role === "All-rounder");
    if (bowlerSubs.length > 0) {
      targetSub = [...bowlerSubs].sort((a, b) => b.rating - a.rating)[0];
      // Pick a batsman or bowler who has completed 4 overs to replace
      const replaceable = innings.bowlers.find((b) => b.overs >= 4 || b.player.role === "Batsman");
      outgoingName = replaceable?.player.name || innings.bowlers[innings.bowlers.length - 1]?.player.name;
      shouldSub = true;
    }
  } else if (isAIBatting && innings.wickets >= 3 && Math.random() < 0.65) {
    // Pick best batsman from eligible subs
    const batterSubs = eligibleSubs.filter((p) => p.role === "Batsman" || p.role === "All-rounder" || p.role === "Wicketkeeper");
    if (batterSubs.length > 0) {
      targetSub = [...batterSubs].sort((a, b) => b.rating - a.rating)[0];
      // Find a bowler who is already dismissed or at bottom of lineup
      const outBatters = innings.batters.filter((b) => b.isOut);
      outgoingName = outBatters[0]?.player.name || innings.batters[innings.batters.length - 1]?.player.name;
      shouldSub = true;
    }
  }

  if (shouldSub && targetSub && outgoingName) {
    const commentary = `⚡ TACTICAL MOVE: ${innings.bowlingTeam === targetSub.country ? innings.battingTeam : innings.bowlingTeam} activates Impact Sub ${targetSub.name} replacing ${outgoingName}!`;
    const taggedSub = { ...targetSub, isImpactSub: true };

    let updated = replaceWithImpactSub(innings, outgoingName, taggedSub, isAIBatting);
    updated = {
      ...updated,
      aiImpactSubUsed: true,
      aiActiveImpactPlayer: taggedSub,
      recentCommentary: [commentary, ...updated.recentCommentary].slice(0, 8),
    };

    return {
      updatedInnings: updated,
      subActivated: true,
      subPlayer: taggedSub,
      outgoingPlayer: { name: outgoingName, role: "Player", rating: 80 },
    };
  }

  return { updatedInnings: innings, subActivated: false };
}

export function simulateFullOver(
  innings: InningsState,
  battingAggression: BattingAggression = "rotate",
  bowlingTactic: BowlingTactic = "good_length",
  isUserBattingTeam: boolean = false,
  isUserBowlingTeam: boolean = false
): InningsState {
  let state = innings;
  while (!state.isCompleted && state.balls < 6 && !state.waitingForNextBatter && !state.waitingForNextBowler) {
    const res = simulateBall(state, battingAggression, bowlingTactic, isUserBattingTeam, isUserBowlingTeam);
    state = res.nextInnings;
    if (state.balls === 0 || state.waitingForNextBatter || state.waitingForNextBowler) break;
  }
  return state;
}

export function simulateEntireInnings(
  innings: InningsState,
  battingAggression: BattingAggression = "attack"
): InningsState {
  let state = innings;
  while (!state.isCompleted) {
    if (state.waitingForNextBatter) {
      const nextAvailableIdx = state.batters.findIndex(
        (b, i) => !b.isOut && i !== state.strikerIndex && i !== state.nonStrikerIndex
      );
      if (nextAvailableIdx !== -1) {
        state = selectNextBatter(state, nextAvailableIdx);
      } else {
        state = { ...state, isCompleted: true };
        break;
      }
    }
    const res = simulateBall(state, battingAggression, "good_length", false, false);
    state = res.nextInnings;
  }
  return state;
}

// Tactical 20-Over Planned Innings Simulation
export function simulateInningsWithBowlingPlan(
  innings: InningsState,
  bowlingPlan: number[], // Array of 20 bowler indices
  battingAggression: BattingAggression = "attack"
): InningsState {
  let state = innings;

  while (!state.isCompleted) {
    // 1. Handle auto batsman arrival if a wicket just fell
    if (state.waitingForNextBatter) {
      const nextAvailableIdx = state.batters.findIndex(
        (b, i) => !b.isOut && i !== state.strikerIndex && i !== state.nonStrikerIndex
      );
      if (nextAvailableIdx !== -1) {
        state = selectNextBatter(state, nextAvailableIdx);
      } else {
        state = { ...state, isCompleted: true };
        break;
      }
    }

    // 2. Assign the planned bowler for the current over
    const currentOverIdx = state.overs;
    if (
      bowlingPlan &&
      bowlingPlan[currentOverIdx] !== undefined &&
      bowlingPlan[currentOverIdx] >= 0 &&
      bowlingPlan[currentOverIdx] < state.bowlers.length
    ) {
      const plannedBowler = bowlingPlan[currentOverIdx];
      // Only switch if this is the start of the over or waiting for next bowler
      if (state.waitingForNextBowler || state.balls === 0) {
        state = {
          ...state,
          currentBowlerIndex: plannedBowler,
          waitingForNextBowler: false,
        };
      }
    }

    // 3. Simulate ball
    const res = simulateBall(state, battingAggression, "good_length", false, false);
    state = res.nextInnings;
  }

  return state;
}

