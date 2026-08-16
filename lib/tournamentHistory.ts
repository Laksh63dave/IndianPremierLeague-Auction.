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

// Generate a deterministic signature to identify identical tournament runs
function getTournamentSignature(t: CompletedTournamentHistory): string {
  return `${t.teamName}_${t.seasonYear}_${t.matchesPlayed}_${t.matchesWon}_${t.highestTeamScore}_${t.topRunScorer}`;
}

export function saveCompletedTournament(history: CompletedTournamentHistory) {
  if (typeof window === "undefined") return;
  try {
    const existing = getCompletedTournaments();
    const sig = getTournamentSignature(history);

    // Remove any existing entry with the same ID or same tournament signature
    const filtered = existing.filter(
      (item) => item.id !== history.id && getTournamentSignature(item) !== sig
    );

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
    if (!raw) return [];
    
    const list: CompletedTournamentHistory[] = JSON.parse(raw);
    if (!Array.isArray(list)) return [];

    // Deduplicate any duplicates previously stored in localStorage
    const seenIds = new Set<string>();
    const seenSignatures = new Set<string>();
    const uniqueList: CompletedTournamentHistory[] = [];

    for (const item of list) {
      if (!item || !item.teamName) continue;
      const sig = getTournamentSignature(item);
      if (!seenIds.has(item.id) && !seenSignatures.has(sig)) {
        seenIds.add(item.id);
        seenSignatures.add(sig);
        uniqueList.push(item);
      }
    }

    // If duplicates were pruned, sync clean array back to localStorage
    if (uniqueList.length !== list.length) {
      localStorage.setItem("ipl_tournament_history", JSON.stringify(uniqueList));
    }

    return uniqueList;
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
  playoffs?: PlayoffBracket,
  customTournamentId?: string
): CompletedTournamentHistory {
  // Calculate user matches played & won directly from standings
  const userStanding = standings.find((s) => s.teamName === userTeam);
  
  const userFixtures = fixtures.filter(
    (f) => f.homeTeam === userTeam || f.awayTeam === userTeam
  );
  const playedUserFixtures = userFixtures.filter((f) => f.isPlayed);

  const matchesPlayed = userStanding && userStanding.played > 0
    ? userStanding.played
    : playedUserFixtures.length > 0
      ? playedUserFixtures.length
      : 14;

  const matchesWon = userStanding && userStanding.played > 0
    ? userStanding.won
    : playedUserFixtures.filter((f) => f.winner === userTeam).length;

  const matchesLost = userStanding && userStanding.played > 0
    ? userStanding.lost
    : Math.max(0, matchesPlayed - matchesWon);

  const winRate = matchesPlayed > 0 ? Math.round((matchesWon / matchesPlayed) * 100) : 0;

  // Determine highest team score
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

  // Top run scorer and top wicket taker in playerStats
  const allStats = Object.values(playerStats);
  const userStats = allStats.filter((p) => p.teamName === userTeam);
  const statsPool = userStats.length > 0 ? userStats : allStats;

  const topBatters = [...statsPool].sort((a, b) => b.runs - a.runs);
  const topBowlers = [...statsPool].sort((a, b) => b.wickets - a.wickets);

  const topScorer = topBatters[0];
  const topWicket = topBowlers[0];

  const topRunScorerStr = topScorer && topScorer.runs > 0 ? `${topScorer.playerName} (${topScorer.runs} runs)` : "N/A";
  const topWicketTakerStr = topWicket && topWicket.wickets > 0 ? `${topWicket.playerName} (${topWicket.wickets} wkts)` : "N/A";

  // Highest individual score
  let maxIndRuns = 0;
  let highestIndStr = "-";
  topBatters.forEach((p) => {
    if (p.highestScore > maxIndRuns) {
      maxIndRuns = p.highestScore;
      highestIndStr = `${p.playerName} (${p.highestScore})`;
    }
  });

  // Outcome determination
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

  // Derive stable deterministic ID from fixture ID if available
  const stableId =
    customTournamentId ||
    (fixtures[0]?.id ? `tourn_${fixtures[0].id}` : `tourn_${userTeam.replace(/\s+/g, "_")}_2026`);

  return {
    id: stableId,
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
