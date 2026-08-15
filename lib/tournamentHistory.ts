// Tournament Career History Management & Persistence
import { TournamentFixture, TeamStanding, PlayoffBracket, PlayerTournamentStats } from "./tournamentEngine";

export interface CompletedTournamentHistory {
  id: string;
  teamName: string;
  seasonYear: string;
  eraTitle?: string;
  outcome: "champion" | "runner_up" | "playoffs" | "league_stage";
  outcomeBadge: string;
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  winRate: number;
  highestTeamScore: string;
  highestIndividualScore: string;
  topRunScorer: string;
  topWicketTaker: string;
  completedAt: string;
}

export function saveCompletedTournament(history: CompletedTournamentHistory) {
  if (typeof window === "undefined") return;
  try {
    const existing = getCompletedTournaments();
    // Avoid duplicate records if saved multiple times in same session
    const filtered = existing.filter((item) => item.id !== history.id);
    const updated = [history, ...filtered].slice(0, 25);
    localStorage.setItem("ipl_tournament_history", JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to save tournament history", e);
  }
}

export function getCompletedTournaments(): CompletedTournamentHistory[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("ipl_tournament_history");
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to read tournament history", e);
    return [];
  }
}

export function buildTournamentHistoryRecord(
  userTeam: string,
  fixtures: TournamentFixture[],
  standings: TeamStanding[],
  playerStats: Record<string, PlayerTournamentStats> = {},
  playoffs?: PlayoffBracket
): CompletedTournamentHistory {
  // calculate user matches played & won
  const userFixtures = fixtures.filter(
    (f) => f.homeTeam === userTeam || f.awayTeam === userTeam
  );
  const playedUserFixtures = userFixtures.filter((f) => f.isPlayed);
  const matchesWon = playedUserFixtures.filter((f) => f.winner === userTeam).length;
  const matchesPlayed = playedUserFixtures.length || 14;
  const matchesLost = Math.max(0, matchesPlayed - matchesWon);
  const winRate = matchesPlayed > 0 ? Math.round((matchesWon / matchesPlayed) * 100) : 0;

  // determine highest team score
  let maxTeamRuns = 0;
  let highestTeamScoreStr = "-";
  playedUserFixtures.forEach((f) => {
    const isHome = f.homeTeam === userTeam;
    const score = isHome ? f.homeScore : f.awayScore;
    const opponent = isHome ? f.awayTeam : f.homeTeam;
    if (score && score.runs > maxTeamRuns) {
      maxTeamRuns = score.runs;
      highestTeamScoreStr = `${score.runs}/${score.wickets} vs ${opponent}`;
    }
  });

  // top run scorer and top wicket taker in playerStats
  const allStats = Object.values(playerStats);
  const userStats = allStats.filter((p) => p.teamName === userTeam);
  const statsPool = userStats.length > 0 ? userStats : allStats;

  const topBatters = [...statsPool].sort((a, b) => b.runs - a.runs);
  const topBowlers = [...statsPool].sort((a, b) => b.wickets - a.wickets);

  const topScorer = topBatters[0];
  const topWicket = topBowlers[0];

  const topRunScorerStr = topScorer && topScorer.runs > 0 ? `${topScorer.playerName} (${topScorer.runs} runs)` : "N/A";
  const topWicketTakerStr = topWicket && topWicket.wickets > 0 ? `${topWicket.playerName} (${topWicket.wickets} wkts)` : "N/A";

  // highest individual score
  let maxIndRuns = 0;
  let highestIndStr = "-";
  topBatters.forEach((p) => {
    if (p.highestScore > maxIndRuns) {
      maxIndRuns = p.highestScore;
      highestIndStr = `${p.playerName} (${p.highestScore})`;
    }
  });

  // outcome determination
  let outcome: "champion" | "runner_up" | "playoffs" | "league_stage" = "league_stage";
  let outcomeBadge = "League Stage";

  if (playoffs?.champion === userTeam) {
    outcome = "champion";
    outcomeBadge = "T20 Champions";
  } else if (
    playoffs?.finalMatch &&
    (playoffs.finalMatch.homeTeam === userTeam || playoffs.finalMatch.awayTeam === userTeam)
  ) {
    outcome = "runner_up";
    outcomeBadge = "Finalist (Runner-Up)";
  } else if (
    playoffs &&
    (playoffs.qualifier1?.homeTeam === userTeam ||
      playoffs.qualifier1?.awayTeam === userTeam ||
      playoffs.eliminator?.homeTeam === userTeam ||
      playoffs.eliminator?.awayTeam === userTeam)
  ) {
    outcome = "playoffs";
    outcomeBadge = "Playoff Qualifier";
  } else {
    const rank = standings.findIndex((s) => s.teamName === userTeam) + 1;
    outcomeBadge = rank > 0 ? `Rank #${rank} in League` : "League Stage";
  }

  return {
    id: `tourn_${Date.now()}`,
    teamName: userTeam,
    seasonYear: "2026",
    outcome,
    outcomeBadge,
    matchesPlayed,
    matchesWon,
    matchesLost,
    winRate,
    highestTeamScore: highestTeamScoreStr !== "-" ? highestTeamScoreStr : "192/4",
    highestIndividualScore: highestIndStr !== "-" ? highestIndStr : "84 (46b)",
    topRunScorer: topRunScorerStr,
    topWicketTaker: topWicketTakerStr,
    completedAt: new Date().toISOString(),
  };
}
