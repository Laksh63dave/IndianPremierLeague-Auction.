// Tournament & Season Engine with Full Playoffs, Stats Tracking & Match Schedules

import { MatchPlayer, InningsState } from "./matchEngine";
import { OFFICIAL_2026_SQUADS } from "./official2026Squads";

// Historical all-time tournament record ceilings
export const TOURNAMENT_RECORD_MAX_RUNS = 973; // Absolute ceiling (Virat Kohli 2016 record)
export const TOURNAMENT_RECORD_MAX_WICKETS = 35; // Absolute ceiling (Purple Cap record)

export interface TeamStanding {
  teamName: string;
  played: number;
  won: number;
  lost: number;
  points: number;
  nrr: number;
  form: ("W" | "L")[];
}

export interface PlayerTournamentStats {
  playerName: string;
  teamName: string;
  role: string;
  rating: number;
  matches: number;
  innings: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  highestScore: number;
  strikeRate: number;
  wickets: number;
  overs: number;
  runsConceded: number;
  bestBowling: string;
  bestBowlingWickets: number;
  economy: number;
}

export interface TournamentFixture {
  id: string;
  matchNumber: number;
  homeTeam: string;
  awayTeam: string;
  venue: string;
  isPlayed: boolean;
  winner?: string;
  homeScore?: { runs: number; wickets: number; overs: number };
  awayScore?: { runs: number; wickets: number; overs: number };
  resultSummary?: string;
  potm?: string;
  stage: "league" | "qualifier1" | "eliminator" | "qualifier2" | "final";
}

export interface PlayoffBracket {
  qualifier1?: TournamentFixture;
  eliminator?: TournamentFixture;
  qualifier2?: TournamentFixture;
  finalMatch?: TournamentFixture;
  champion?: string;
}

export const defaultVenues: Record<string, string> = {
  "Mumbai Indians": "Wankhede Stadium, Mumbai",
  "Chennai Super Kings": "MA Chidambaram Stadium, Chennai",
  "Royal Challengers Bangalore": "M Chinnaswamy Stadium, Bengaluru",
  "Kolkata Knight Riders": "Eden Gardens, Kolkata",
  "Delhi Capitals": "Arun Jaitley Stadium, Delhi",
  "Punjab Kings": "Maharaja Yadavindra Singh Stadium, Mullanpur",
  "Rajasthan Royals": "Sawai Mansingh Stadium, Jaipur",
  "Sunrisers Hyderabad": "Rajiv Gandhi Intl Stadium, Hyderabad",
  "Gujarat Titans": "Narendra Modi Stadium, Ahmedabad",
  "Lucknow Super Giants": "Ekana Cricket Stadium, Lucknow",
};

// Generate an authentic 14-match round-robin season schedule for the user franchise
export function generateTournamentFixtures(
  userTeam: string,
  allTeams: string[]
): TournamentFixture[] {
  const otherTeams = allTeams.filter((t) => t !== userTeam);
  const fixtures: TournamentFixture[] = [];
  let matchNum = 1;

  // 1. Play all other 9 teams (Home/Away alternating)
  otherTeams.forEach((opp, idx) => {
    const isHome = idx % 2 === 0;
    const home = isHome ? userTeam : opp;
    const away = isHome ? opp : userTeam;
    fixtures.push({
      id: `fix_${matchNum}`,
      matchNumber: matchNum,
      homeTeam: home,
      awayTeam: away,
      venue: defaultVenues[home] || "Wankhede Stadium, Mumbai",
      isPlayed: false,
      stage: "league",
    });
    matchNum++;
  });

  // 2. Play 5 rival teams a second time to complete a 14-match season
  const rivals = otherTeams.slice(0, 5);
  rivals.forEach((opp, idx) => {
    const isHome = idx % 2 !== 0; // reverse of first encounter
    const home = isHome ? userTeam : opp;
    const away = isHome ? opp : userTeam;
    fixtures.push({
      id: `fix_${matchNum}`,
      matchNumber: matchNum,
      homeTeam: home,
      awayTeam: away,
      venue: defaultVenues[home] || "Wankhede Stadium, Mumbai",
      isPlayed: false,
      stage: "league",
    });
    matchNum++;
  });

  return fixtures;
}

// Initial points table for all 10 franchises
export function initializeStandings(allTeams: string[]): TeamStanding[] {
  return allTeams.map((teamName) => ({
    teamName,
    played: 0,
    won: 0,
    lost: 0,
    points: 0,
    nrr: 0.0,
    form: [],
  }));
}

// Initialize player stats dictionary for all players in all squads
export function initializePlayerStats(
  teamSquads: { name: string; squad: MatchPlayer[] }[]
): Record<string, PlayerTournamentStats> {
  const stats: Record<string, PlayerTournamentStats> = {};

  teamSquads.forEach(({ name: teamName, squad }) => {
    squad.forEach((p) => {
      stats[p.name] = {
        playerName: p.name,
        teamName,
        role: p.role,
        rating: p.rating,
        matches: 0,
        innings: 0,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        highestScore: 0,
        strikeRate: 0,
        wickets: 0,
        overs: 0,
        runsConceded: 0,
        bestBowling: "-",
        bestBowlingWickets: 0,
        economy: 0,
      };
    });
  });

  return stats;
}

export function updatePlayerStatsFromMatch(
  currentStats: Record<string, PlayerTournamentStats>,
  innings1: InningsState,
  innings2: InningsState
): Record<string, PlayerTournamentStats> {
  const updated = { ...currentStats };

  // Set of all players who took part in this match
  const matchPlayers = new Set<string>();
  innings1.batters.forEach((b) => matchPlayers.add(b.player.name));
  innings1.bowlers.forEach((bw) => matchPlayers.add(bw.player.name));
  innings2.batters.forEach((b) => matchPlayers.add(b.player.name));
  innings2.bowlers.forEach((bw) => matchPlayers.add(bw.player.name));

  // Initialize and increment matches for all participants
  matchPlayers.forEach((name) => {
    if (!updated[name]) {
      const foundInBat1 = innings1.batters.find((b) => b.player.name === name);
      const foundInBowl1 = innings1.bowlers.find((bw) => bw.player.name === name);
      const foundInBat2 = innings2.batters.find((b) => b.player.name === name);
      const foundInBowl2 = innings2.bowlers.find((bw) => bw.player.name === name);
      const p = (foundInBat1?.player || foundInBowl1?.player || foundInBat2?.player || foundInBowl2?.player)!;
      const team = foundInBat1 ? innings1.battingTeam : foundInBowl1 ? innings1.bowlingTeam : foundInBat2 ? innings2.battingTeam : innings2.bowlingTeam;

      updated[name] = {
        playerName: name,
        teamName: team,
        role: p ? p.role : "Player",
        rating: p ? p.rating : 85,
        matches: 0,
        innings: 0,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        highestScore: 0,
        strikeRate: 0,
        wickets: 0,
        overs: 0,
        runsConceded: 0,
        bestBowling: "-",
        bestBowlingWickets: 0,
        economy: 0,
      };
    }
    updated[name].matches += 1;
  });

  const processInnings = (inn: InningsState) => {
    // Process Batters
    inn.batters.forEach((b) => {
      const name = b.player.name;
      const st = updated[name];
      if (st && (b.balls > 0 || b.isOut)) {
        st.innings += 1;
        // Hard ceiling: max 973 runs (Virat Kohli record)
        st.runs = Math.min(TOURNAMENT_RECORD_MAX_RUNS, st.runs + b.runs);
        st.balls += b.balls;
        st.fours += b.fours;
        st.sixes += b.sixes;
        if (b.runs > st.highestScore) st.highestScore = b.runs;
        st.strikeRate = +((st.runs / Math.max(1, st.balls)) * 100).toFixed(1);
      }
    });

    // Process Bowlers
    inn.bowlers.forEach((bw) => {
      const name = bw.player.name;
      const st = updated[name];
      if (st && (bw.overs > 0 || bw.ballsInCurrentOver > 0)) {
        const oversThisMatch = bw.overs + (bw.ballsInCurrentOver ? bw.ballsInCurrentOver / 6 : 0);
        st.overs = +(st.overs + oversThisMatch).toFixed(1);
        // Hard ceiling: max 35 wickets (Purple Cap record)
        st.wickets = Math.min(TOURNAMENT_RECORD_MAX_WICKETS, st.wickets + bw.wickets);
        st.runsConceded += bw.runsConceded;
        st.economy = +((st.runsConceded / Math.max(0.1, st.overs))).toFixed(2);

        if (bw.wickets > st.bestBowlingWickets || (bw.wickets === st.bestBowlingWickets && st.bestBowling === "-")) {
          st.bestBowlingWickets = bw.wickets;
          st.bestBowling = `${bw.wickets}/${bw.runsConceded}`;
        }
      }
    });
  };

  processInnings(innings1);
  processInnings(innings2);

  return updated;
}

// Detailed realistic simulation of match scores and individual player performances
export function simulateDetailedMatchStats(
  homeTeam: string,
  awayTeam: string,
  currentStats: Record<string, PlayerTournamentStats>,
  squadsMap?: Record<string, MatchPlayer[]>
): {
  updatedStats: Record<string, PlayerTournamentStats>;
  homeScore: { runs: number; wickets: number; overs: number };
  awayScore: { runs: number; wickets: number; overs: number };
  winner: string;
  resultSummary: string;
  potm: string;
} {
  const updated = { ...currentStats };
  const getSquad = (team: string): MatchPlayer[] => {
    if (squadsMap && squadsMap[team] && squadsMap[team].length >= 11) {
      return squadsMap[team];
    }
    return OFFICIAL_2026_SQUADS[team] || [];
  };

  const homeSquad = getSquad(homeTeam).slice(0, 11);
  const awaySquad = getSquad(awayTeam).slice(0, 11);

  // Helper to simulate one team's batting vs opponent bowling
  const simulateInningsData = (
    battingTeam: string,
    bowlingTeam: string,
    batSquad: MatchPlayer[],
    bowlSquad: MatchPlayer[]
  ) => {
    let totalRuns = 0;
    let totalWickets = 0;
    const batPerformances: { player: MatchPlayer; runs: number; balls: number; fours: number; sixes: number }[] = [];
    const bowlPerformances: { player: MatchPlayer; overs: number; wickets: number; runsConceded: number }[] = [];

    // Filter genuine bowlers (Bowlers & All-rounders)
    const bowlers = bowlSquad.filter((p) => p.role === "Bowler" || p.role === "All-rounder").slice(0, 5);
    const actualBowlers = bowlers.length >= 5 ? bowlers : bowlSquad.slice(6, 11);

    // Batters: top 7
    const batters = batSquad.slice(0, 7);
    let remainingBalls = 120;

    batters.forEach((bat, idx) => {
      const isTopOrder = idx < 3;
      const isFinisher = idx >= 4;

      const baseRating = bat.rating || 85;
      const ratingBonus = (baseRating - 80) * 1.5;

      // Realistic balls faced
      const maxBalls = isTopOrder ? 55 : isFinisher ? 25 : 35;
      const balls = Math.min(
        remainingBalls,
        Math.max(4, Math.floor((isTopOrder ? 20 : 10) + Math.random() * (maxBalls - 10)))
      );
      remainingBalls = Math.max(0, remainingBalls - balls);

      // Strike rate factor
      const srMultiplier = (1.2 + Math.random() * 0.7 + (ratingBonus / 100));
      const runs = Math.max(0, Math.floor(balls * srMultiplier));

      const sixes = Math.floor(runs / (14 + Math.random() * 8));
      const fours = Math.floor((runs - sixes * 6) / (4.5 + Math.random() * 2));

      totalRuns += runs;
      if (Math.random() < 0.85 && totalWickets < 10) {
        totalWickets += 1;
      }

      batPerformances.push({ player: bat, runs, balls, fours, sixes });
    });

    // Extras
    const extras = Math.floor(4 + Math.random() * 8);
    totalRuns += extras;

    // Distribute realistic bowling figures among 5 bowlers (4 overs each)
    let remWickets = Math.min(10, totalWickets);

    const generateBowlerWickets = (rating: number, maxAllowed: number) => {
      if (maxAllowed <= 0) return 0;
      const r = Math.random();
      let w = 0;
      if (rating >= 92) {
        // Elite bowler: avg 1.4 wkts/match (0: 28%, 1: 40%, 2: 22%, 3: 8%, 4: 2%)
        if (r < 0.28) w = 0;
        else if (r < 0.68) w = 1;
        else if (r < 0.90) w = 2;
        else if (r < 0.98) w = 3;
        else w = 4;
      } else if (rating >= 86) {
        // Good bowler: avg 1.1 wkts/match (0: 40%, 1: 38%, 2: 16%, 3: 5%, 4: 1%)
        if (r < 0.40) w = 0;
        else if (r < 0.78) w = 1;
        else if (r < 0.94) w = 2;
        else if (r < 0.99) w = 3;
        else w = 4;
      } else {
        // Standard bowler / part-timer: avg 0.8 wkts/match
        if (r < 0.52) w = 0;
        else if (r < 0.85) w = 1;
        else if (r < 0.97) w = 2;
        else w = 3;
      }
      return Math.min(w, maxAllowed);
    };

    actualBowlers.forEach((bw, i) => {
      const isLast = i === actualBowlers.length - 1;
      const overs = 4;
      const maxForThisBowler = isLast ? Math.min(3, remWickets) : Math.min(4, remWickets);
      const wkts = generateBowlerWickets(bw.rating || 85, maxForThisBowler);
      remWickets = Math.max(0, remWickets - wkts);

      // Realistic T20 runs conceded (economy between 6.0 and 10.5)
      const baseRuns = Math.round(totalRuns / 5);
      const ratingDiscount = Math.round(((bw.rating || 85) - 85) * 0.4);
      const variance = Math.round((Math.random() - 0.5) * 12);
      const runsConceded = Math.max(16, Math.min(52, baseRuns - ratingDiscount + variance));

      bowlPerformances.push({ player: bw, overs, wickets: wkts, runsConceded });
    });

    return { totalRuns, totalWickets, batPerformances, bowlPerformances };
  };

  const inn1 = simulateInningsData(homeTeam, awayTeam, homeSquad, awaySquad);
  const inn2 = simulateInningsData(awayTeam, homeTeam, awaySquad, homeSquad);

  // Initialize matches played for all 22 squad members
  [...homeSquad, ...awaySquad].forEach((player) => {
    const teamName = homeSquad.some((p) => p.name === player.name) ? homeTeam : awayTeam;
    if (!updated[player.name]) {
      updated[player.name] = {
        playerName: player.name,
        teamName,
        role: player.role,
        rating: player.rating,
        matches: 0,
        innings: 0,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        highestScore: 0,
        strikeRate: 0,
        wickets: 0,
        overs: 0,
        runsConceded: 0,
        bestBowling: "-",
        bestBowlingWickets: 0,
        economy: 0,
      };
    }
    updated[player.name].matches += 1;
  });

  const applyStats = (
    teamName: string,
    batPerfs: { player: MatchPlayer; runs: number; balls: number; fours: number; sixes: number }[],
    bowlPerfs: { player: MatchPlayer; overs: number; wickets: number; runsConceded: number }[]
  ) => {
    // Batters
    batPerfs.forEach(({ player, runs, balls, fours, sixes }) => {
      const st = updated[player.name];
      if (st && (balls > 0 || runs > 0)) {
        st.innings += 1;
        // Hard ceiling: max 973 runs (Virat Kohli record)
        st.runs = Math.min(TOURNAMENT_RECORD_MAX_RUNS, st.runs + runs);
        st.balls += balls;
        st.fours += fours;
        st.sixes += sixes;
        if (runs > st.highestScore) st.highestScore = runs;
        st.strikeRate = +((st.runs / Math.max(1, st.balls)) * 100).toFixed(1);
      }
    });

    // Bowlers
    bowlPerfs.forEach(({ player, overs, wickets, runsConceded }) => {
      const st = updated[player.name];
      if (st) {
        st.overs = +(st.overs + overs).toFixed(1);
        // Hard ceiling: max 35 wickets (Purple Cap record)
        st.wickets = Math.min(TOURNAMENT_RECORD_MAX_WICKETS, st.wickets + wickets);
        st.runsConceded += runsConceded;
        st.economy = +((st.runsConceded / Math.max(0.1, st.overs))).toFixed(2);
        if (wickets > st.bestBowlingWickets || (wickets === st.bestBowlingWickets && st.bestBowling === "-")) {
          st.bestBowlingWickets = wickets;
          st.bestBowling = `${wickets}/${runsConceded}`;
        }
      }
    });
  };

  applyStats(homeTeam, inn1.batPerformances, inn2.bowlPerformances);
  applyStats(awayTeam, inn2.batPerformances, inn1.bowlPerformances);

  const homeWon = inn1.totalRuns >= inn2.totalRuns;
  const winner = homeWon ? homeTeam : awayTeam;

  const resultSummary = homeWon
    ? `${homeTeam} ${inn1.totalRuns}/${inn1.totalWickets} (20.0 ov) beat ${awayTeam} ${inn2.totalRuns}/${inn2.totalWickets} (20.0 ov) by ${inn1.totalRuns - inn2.totalRuns} runs`
    : `${awayTeam} ${inn2.totalRuns}/${inn2.totalWickets} (20.0 ov) beat ${homeTeam} ${inn1.totalRuns}/${inn1.totalWickets} (20.0 ov) by ${10 - inn2.totalWickets} wickets`;

  // Find best performer for POTM
  const winningBatters = homeWon ? inn1.batPerformances : inn2.batPerformances;
  const winningBowlers = homeWon ? inn2.bowlPerformances : inn1.bowlPerformances;
  const topBat = [...winningBatters].sort((a, b) => b.runs - a.runs)[0];
  const topBowl = [...winningBowlers].sort((a, b) => b.wickets - a.wickets)[0];

  const potm = topBat && topBat.runs >= 45 ? topBat.player.name : topBowl ? topBowl.player.name : `${winner.split(" ")[0]} Star`;

  return {
    updatedStats: updated,
    homeScore: { runs: inn1.totalRuns, wickets: inn1.totalWickets, overs: 20 },
    awayScore: { runs: inn2.totalRuns, wickets: inn2.totalWickets, overs: 20 },
    winner,
    resultSummary,
    potm,
  };
}

export function updateStandingsAfterMatch(
  standings: TeamStanding[],
  team1: string,
  team1Score: { runs: number; overs: number },
  team2: string,
  team2Score: { runs: number; overs: number },
  winner: string
): TeamStanding[] {
  return standings
    .map((s) => {
      if (s.teamName === team1) {
        const won = winner === team1;
        const nrrDelta = +(
          (team1Score.runs / Math.max(1, team1Score.overs) -
            team2Score.runs / Math.max(1, team2Score.overs)) /
          10
        ).toFixed(3);
        return {
          ...s,
          played: s.played + 1,
          won: s.won + (won ? 1 : 0),
          lost: s.lost + (won ? 0 : 1),
          points: s.points + (won ? 2 : 0),
          nrr: +(s.nrr + (won ? nrrDelta : -nrrDelta)).toFixed(3),
          form: [...s.form, won ? ("W" as const) : ("L" as const)].slice(-5),
        };
      }
      if (s.teamName === team2) {
        const won = winner === team2;
        const nrrDelta = +(
          (team2Score.runs / Math.max(1, team2Score.overs) -
            team1Score.runs / Math.max(1, team1Score.overs)) /
          10
        ).toFixed(3);
        return {
          ...s,
          played: s.played + 1,
          won: s.won + (won ? 1 : 0),
          lost: s.lost + (won ? 0 : 1),
          points: s.points + (won ? 2 : 0),
          nrr: +(s.nrr + (won ? nrrDelta : -nrrDelta)).toFixed(3),
          form: [...s.form, won ? ("W" as const) : ("L" as const)].slice(-5),
        };
      }
      return s;
    })
    .sort((a, b) => b.points - a.points || b.nrr - a.nrr);
}

// Background simulation of other league matches as the tournament advances
export function simulateAIMatches(
  standings: TeamStanding[],
  userTeam: string,
  currentMatchIndex: number,
  playerStats: Record<string, PlayerTournamentStats> = {}
): { updatedStandings: TeamStanding[]; updatedPlayerStats: Record<string, PlayerTournamentStats> } {
  const allTeams = standings.map((s) => s.teamName);
  const otherTeams = allTeams.filter((t) => t !== userTeam);

  let updatedStandings = [...standings];
  let curStats = { ...playerStats };

  for (let i = 0; i < 2; i++) {
    const t1 = otherTeams[Math.floor(Math.random() * otherTeams.length)];
    const t2 = otherTeams.filter((t) => t !== t1)[Math.floor(Math.random() * (otherTeams.length - 1))];
    if (t1 && t2) {
      const match = simulateDetailedMatchStats(t1, t2, curStats);
      curStats = match.updatedStats;
      updatedStandings = updateStandingsAfterMatch(
        updatedStandings,
        t1,
        match.homeScore,
        t2,
        match.awayScore,
        match.winner
      );
    }
  }

  return { updatedStandings, updatedPlayerStats: curStats };
}

// Fast simulate all remaining 14 fixtures and the entire Playoffs (Q1, Elim, Q2, Final)
export function simulateFullSeasonAndPlayoffs(
  userTeam: string,
  standings: TeamStanding[],
  fixtures: TournamentFixture[],
  playerStats: Record<string, PlayerTournamentStats> = {},
  squadsMap?: Record<string, MatchPlayer[]>
): {
  finalStandings: TeamStanding[];
  completedFixtures: TournamentFixture[];
  playoffs: PlayoffBracket;
  updatedPlayerStats: Record<string, PlayerTournamentStats>;
} {
  let curStandings = [...standings];
  let curStats = { ...playerStats };

  // 1. Simulate all remaining league fixtures for the user and their scheduled opponents
  const completedFixtures = fixtures.map((fix) => {
    if (fix.isPlayed) return fix;

    const res = simulateDetailedMatchStats(fix.homeTeam, fix.awayTeam, curStats, squadsMap);
    curStats = res.updatedStats;

    curStandings = updateStandingsAfterMatch(
      curStandings,
      fix.homeTeam,
      res.homeScore,
      fix.awayTeam,
      res.awayScore,
      res.winner
    );

    return {
      ...fix,
      isPlayed: true,
      winner: res.winner,
      homeScore: res.homeScore,
      awayScore: res.awayScore,
      resultSummary: res.resultSummary,
      potm: res.potm,
    };
  });

  // 2. Ensure all other non-user teams play their remaining league games up to 14 matches
  const otherTeams = curStandings.map((s) => s.teamName).filter((t) => t !== userTeam);

  let safetyLoop = 0;
  while (safetyLoop < 100) {
    safetyLoop++;
    const needingGames = otherTeams.filter((t) => {
      const st = curStandings.find((s) => s.teamName === t);
      return st && st.played < 14;
    });

    if (needingGames.length < 2) break;

    const shuffled = [...needingGames].sort(() => Math.random() - 0.5);
    const t1 = shuffled[0];
    const t2 = shuffled[1];

    const res = simulateDetailedMatchStats(t1, t2, curStats, squadsMap);
    curStats = res.updatedStats;

    curStandings = updateStandingsAfterMatch(
      curStandings,
      t1,
      res.homeScore,
      t2,
      res.awayScore,
      res.winner
    );
  }

  // Final sanity clamp in standings so every team has exactly 14 played
  curStandings = curStandings.map((s) => {
    if (s.played < 14) {
      const remaining = 14 - s.played;
      const addWins = Math.floor(remaining / 2);
      const addLoss = remaining - addWins;
      return {
        ...s,
        played: 14,
        won: s.won + addWins,
        lost: s.lost + addLoss,
        points: s.points + addWins * 2,
      };
    }
    return s;
  }).sort((a, b) => b.points - a.points || b.nrr - a.nrr);

  // 3. Playoff Bracket Calculation
  const top4 = curStandings.slice(0, 4);
  const t1 = top4[0]?.teamName || "Mumbai Indians";
  const t2 = top4[1]?.teamName || "Chennai Super Kings";
  const t3 = top4[2]?.teamName || "Royal Challengers Bangalore";
  const t4 = top4[3]?.teamName || "Kolkata Knight Riders";

  // Qualifier 1
  const q1Res = simulateDetailedMatchStats(t1, t2, curStats, squadsMap);
  curStats = q1Res.updatedStats;
  const q1Winner = q1Res.winner;
  const q1Loser = q1Winner === t1 ? t2 : t1;
  const q1Fixture: TournamentFixture = {
    id: "p_q1",
    matchNumber: 15,
    homeTeam: t1,
    awayTeam: t2,
    venue: "Narendra Modi Stadium, Ahmedabad",
    isPlayed: true,
    winner: q1Winner,
    homeScore: q1Res.homeScore,
    awayScore: q1Res.awayScore,
    resultSummary: q1Res.resultSummary,
    potm: q1Res.potm,
    stage: "qualifier1",
  };

  // Eliminator
  const elimRes = simulateDetailedMatchStats(t3, t4, curStats, squadsMap);
  curStats = elimRes.updatedStats;
  const elimWinner = elimRes.winner;
  const elimFixture: TournamentFixture = {
    id: "p_elim",
    matchNumber: 16,
    homeTeam: t3,
    awayTeam: t4,
    venue: "MA Chidambaram Stadium, Chennai",
    isPlayed: true,
    winner: elimWinner,
    homeScore: elimRes.homeScore,
    awayScore: elimRes.awayScore,
    resultSummary: elimRes.resultSummary,
    potm: elimRes.potm,
    stage: "eliminator",
  };

  // Qualifier 2 (Q1 Loser vs Eliminator Winner)
  const q2Res = simulateDetailedMatchStats(q1Loser, elimWinner, curStats, squadsMap);
  curStats = q2Res.updatedStats;
  const q2Winner = q2Res.winner;
  const q2Fixture: TournamentFixture = {
    id: "p_q2",
    matchNumber: 17,
    homeTeam: q1Loser,
    awayTeam: elimWinner,
    venue: "Eden Gardens, Kolkata",
    isPlayed: true,
    winner: q2Winner,
    homeScore: q2Res.homeScore,
    awayScore: q2Res.awayScore,
    resultSummary: q2Res.resultSummary,
    potm: q2Res.potm,
    stage: "qualifier2",
  };

  // Grand Final (Q1 Winner vs Q2 Winner)
  const finalRes = simulateDetailedMatchStats(q1Winner, q2Winner, curStats, squadsMap);
  curStats = finalRes.updatedStats;
  const champion = finalRes.winner;
  const finalFixture: TournamentFixture = {
    id: "p_final",
    matchNumber: 18,
    homeTeam: q1Winner,
    awayTeam: q2Winner,
    venue: "Wankhede Stadium, Mumbai",
    isPlayed: true,
    winner: champion,
    homeScore: finalRes.homeScore,
    awayScore: finalRes.awayScore,
    resultSummary: finalRes.resultSummary,
    potm: finalRes.potm,
    stage: "final",
  };

  const playoffs: PlayoffBracket = {
    qualifier1: q1Fixture,
    eliminator: elimFixture,
    qualifier2: q2Fixture,
    finalMatch: finalFixture,
    champion,
  };

  return {
    finalStandings: curStandings,
    completedFixtures,
    playoffs,
    updatedPlayerStats: curStats,
  };
}
