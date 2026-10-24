"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Zap,
  Trophy,
  ClipboardList,
  LayoutGrid,
  ChevronLeft,
  Users,
  Search,
  Star,
  ShieldCheck,
  Banknote,
  Target,
  Laptop,
  Briefcase,
  Boxes,
  User,
  Volume2,
  VolumeX,
  Flame,
  Plane,
  Award,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Play,
  Home as HomeIcon,
} from "lucide-react";
import playersData from "@/players";
import { useAuth, seededShuffle, type GameSession } from "@/useAuth";
import AuthScreen from "./AuthScreen";
import ProfileModal from "./ProfileModal";
import { soundEngine } from "@/lib/soundEngine";
import { fireTeamConfetti } from "@/lib/confetti";
import ToastContainer, { ToastMessage } from "@/components/Toast";
import PitchVisualizer from "@/components/PitchVisualizer";
import MatchSimulator from "@/components/MatchSimulator";
import TournamentDashboard from "@/components/TournamentDashboard";
import MatchSummaryModal from "@/components/MatchSummaryModal";
import {
  TournamentFixture,
  TeamStanding,
  PlayoffBracket,
  PlayerTournamentStats,
  generateTournamentFixtures,
  initializeStandings,
  initializePlayerStats,
  updatePlayerStatsFromMatch,
  updateStandingsAfterMatch,
  simulateAIMatches,
  simulateFullSeasonAndPlayoffs,
} from "@/lib/tournamentEngine";
import { MatchPlayer } from "@/lib/matchEngine";
import {
  IPL_2026_METADATA,
  PEAK_ERA_METADATA,
  getTournamentSquads,
} from "@/lib/official2026Squads";
import SquadLineupBuilder from "@/components/SquadLineupBuilder";
import {
  saveCompletedTournament,
  buildTournamentHistoryRecord,
} from "@/lib/tournamentHistory";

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

const teamMottos: Record<string, string> = {
  MI: "#Duniya Hila Denge",
  CSK: "#Whistle Podu",
  RCB: "#Ee Sala Cup Namde",
  KKR: "#Korbo Lorbo Jeetbo",
  RR: "#Halla Bol",
  SRH: "#Orange Army",
  DC: "#Roar Macha",
  PBKS: "#Bas Jeetna Hai",
  GT: "#Aava De",
  LSG: "#Gazab Andaz",
};

const teamSoldAnthems: Record<string, string[]> = {
  "Mumbai Indians": [
    "joins the Paltan! #AalaRe",
    "is officially blue and gold! #MumbaiIndians",
    "heads straight into the Wankhede fortress! #DilKholKe",
  ],
  "Chennai Super Kings": [
    "enters the Yellow Den! #WhistlePodu",
    "joins the Thala brigade! #Yellove",
    "is now locked into the Super Kings dynasty! #CSK",
  ],
  "Royal Challengers Bangalore": [
    "joins the Bold Brigade! #PlayBold",
    "is going to rock the Chinnaswamy crowd! #RCB",
    "is the newest member of the Red & Gold army! #EeSalaCupNamde",
  ],
  "Kolkata Knight Riders": [
    "marches into the Knights camp! #KorboLorboJeetbo",
    "is now part of the purple patch! #AamiKKR",
    "belongs to Eden Gardens now! #KKR",
  ],
  "Delhi Capitals": [
    "joins the Capital Roar! #RoarMacha",
    "is heading straight to the DC camp! #YehHaiNayiDilli",
    "is locked into the Capital squad! #DelhiCapitals",
  ],
  "Punjab Kings": [
    "is now a proud King! #SaddaPunjab",
    "joins the Shers of Punjab! #JazbaHaiFranchise",
    "is ready to go dynamic for Punjab! #PBKS",
  ],
  "Rajasthan Royals": [
    "joins the royal fortress! #HallaBol",
    "is now a proud Royal! #RajasthanRoyals",
    "is ready to raise the storm with the pink army! #RR",
  ],
  "Sunrisers Hyderabad": [
    "steps into the Orange Army dawn! #OrangeArmy",
    "is ready to unleash the Hyderabad heat! #SRH",
    "joins the rising squad of Hyderabad! #PlayWithFire",
  ],
  "Gujarat Titans": [
    "is officially a Titan! #AavaDe",
    "joins the ultimate gritty crew of Gujarat! #GujaratTitans",
    "is ready to display character for the Titans! #AmeTitans",
  ],
  "Lucknow Super Giants": [
    "joins the Giants squad! #GazabAndaz",
    "is heading to Lucknow to bring the storm! #LSG",
    "is locked into the Super Giants universe! #LucknowSuperGiants",
  ],
};

const CircularTimerSm = ({
  timer,
}: {
  timer: number;
  maxTime?: number;
}) => {
  const isDanger = timer <= 3;

  return (
    <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full border font-bold uppercase text-xs backdrop-blur-xl transition-all ${
      isDanger 
        ? "bg-rose-500/20 border-rose-500/50 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.4)] animate-pulse" 
        : "bg-amber-500/15 border-amber-500/30 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
    }`}>
      <span className={`w-2 h-2 rounded-full ${isDanger ? "bg-rose-400 animate-ping" : "bg-amber-400"}`} />
      <span className="text-[10px] tracking-wider opacity-80">TIME</span>
      <span className="tabular-nums font-mono text-sm font-black leading-none">{timer}s</span>
    </div>
  );
};

const AmbientBackground = () => (
  <div className="ambient-glow-mesh">
    <div className="ambient-glow-orb-1" />
    <div className="ambient-glow-orb-2" />
    <div className="ambient-glow-orb-3" />
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.12),rgba(255,255,255,0))]" />
  </div>
);

function buildPlayerPool(seed: string) {
  const roleOrder = ["Batsman", "Wicketkeeper", "All-rounder", "Bowler"];
  return roleOrder.flatMap((role) =>
    seededShuffle(
      playersData.filter((p) => p.role === role),
      seed + role
    )
  );
}

export default function Home() {
  const teamsUI = [
    { code: "MI", name: "Mumbai Indians", color: "#004BA0", bg: "#004BA0" },
    { code: "RR", name: "Rajasthan Royals", color: "#dd0c83", bg: "#dd0c83" },
    {
      code: "RCB",
      name: "Royal Challengers Bangalore",
      color: "#ff0000",
      bg: "#ff0000",
    },
    { code: "GT", name: "Gujarat Titans", color: "#0c2140", bg: "#0c2140" },
    { code: "DC", name: "Delhi Capitals", color: "#05a3ff", bg: "#05a3ff" },
    { code: "PBKS", name: "Punjab Kings", color: "#ed1b1b", bg: "#ed1b1b" },
    {
      code: "CSK",
      name: "Chennai Super Kings",
      color: "#ffd000",
      bg: "#ffd000",
    },
    {
      code: "SRH",
      name: "Sunrisers Hyderabad",
      color: "#eb5d1b",
      bg: "#eb5d1b",
    },
    {
      code: "KKR",
      name: "Kolkata Knight Riders",
      color: "#2e1652",
      bg: "#2e1652",
    },
    {
      code: "LSG",
      name: "Lucknow Super Giants",
      color: "#cb165e",
      bg: "#cb165e",
    },
  ];

  const iplTeams = teamsUI.map((t) => t.name);

  const {
    user: authUser,
    loading: authLoading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    createGameSession,
    updateGameSession,
    fetchSessionById,
  } = useAuth();

  const [appLandingView, setAppLandingView] = useState<"modes" | "auctionSetup" | "quickTournamentSetup">("modes");
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [selectedTeamUI, setSelectedTeamUI] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [hoveredTeamUI, setHoveredTeamUI] = useState<string | null>(null);
  const [showBriefing, setShowBriefing] = useState(false);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownNum, setCountdownNum] = useState(3);
  const [auctionStarted, setAuctionStarted] = useState(false);
  const [showMultiplayerAlert, setShowMultiplayerAlert] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isResuming, setIsResuming] = useState(false);

  const [, setSeed] = useState<string>("");
  const [players, setPlayers] = useState<any[]>([]);

  const [index, setIndex] = useState(0);
  const [bid, setBid] = useState(2);
  const [timer, setTimer] = useState(10);
  const [sold, setSold] = useState(false);
  const [soldPlayer, setSoldPlayer] = useState<any>(null);
  const [unsoldPlayers, setUnsoldPlayers] = useState<any[]>([]);
  const [isAcceleratedRound, setIsAcceleratedRound] = useState(false);
  const [hasBid, setHasBid] = useState(false);
  const [teams, setTeams] = useState<any[]>([]);
  const [currentBidder, setCurrentBidder] = useState<string | null>(null);
  const [showTeamsModal, setShowTeamsModal] = useState(false);
  const [viewingTeam, setViewingTeam] = useState<any | null>(null);
  const [showReq, setShowReq] = useState(false);
  const [auctionEnded, setAuctionEnded] = useState(false);
  const [showSetIntro, setShowSetIntro] = useState(false);
  const [currentSet, setCurrentSet] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [scoutFilter, setScoutFilter] = useState<
    "all" | "batsman" | "keeper" | "allrounder" | "bowler" | "overseas" | "favorites"
  >("all");
  const [showUnsoldModal, setShowUnsoldModal] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [mobileTab, setMobileTab] = useState<"scout" | "auction" | "squad">(
    "auction"
  );
  const [commentary, setCommentary] = useState<string[]>([
    "Welcome to the Mega Auction room! The auctioneer has taken the podium. Raise your paddles, captains.",
  ]);

  // Audio & Toast State
  const [isMuted, setIsMuted] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [biddingWar, setBiddingWar] = useState<{ team1: string; team2: string } | null>(
    null
  );
  const recentBiddersRef = useRef<string[]>([]);

  // Tournament & Match Simulator State
  const [gameMode, setGameMode] = useState<"auction" | "tournament" | "match">("auction");
  const [fixtures, setFixtures] = useState<TournamentFixture[]>([]);
  const [standings, setStandings] = useState<TeamStanding[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [activePlayingFixture, setActivePlayingFixture] = useState<TournamentFixture | null>(null);
  const [activeMatchResult, setActiveMatchResult] = useState<any | null>(null);
  const [userPlayingXI, setUserPlayingXI] = useState<MatchPlayer[]>([]);
  const [userImpactSubs, setUserImpactSubs] = useState<MatchPlayer[]>([]);
  const [tournamentType, setTournamentType] = useState<"ipl2026" | "peak">("ipl2026");
  const [playoffs, setPlayoffs] = useState<PlayoffBracket | null>(null);
  const [tournamentPlayerStats, setTournamentPlayerStats] = useState<Record<string, PlayerTournamentStats>>({});

  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    setIsMuted(soundEngine.getMuted());
  }, []);

  const toggleSound = () => {
    const nextMute = soundEngine.toggleMute();
    setIsMuted(nextMute);
    if (!nextMute) {
      soundEngine.playPopSound(700);
      showToast("info", "Sound Enabled", "Audio effects and gavel strikes active.");
    } else {
      showToast("info", "Muted", "Sound effects silenced.");
    }
  };

  const showToast = (
    type: "error" | "warning" | "success" | "info",
    title: string,
    message: string
  ) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const commentaryTemplates = {
    openers: [
      "And we are underway! {bidder} opens the account for {player}.",
      "{bidder} raises the paddle immediately. They came prepared for {player}.",
      "Base price of ₹{bid} Cr met effortlessly by {bidder}.",
      "{bidder} shows interest first. Let's see who challenges them.",
    ],
    standard: [
      "{bidder} counters smoothly at ₹{bid} Cr.",
      "{bidder} responds quickly, lifting the price to ₹{bid} Cr.",
      "Bid goes to {bidder} at ₹{bid} Cr. The room stays alert.",
      "No hesitation from {bidder}, taking it up to ₹{bid} Cr.",
    ],
    escalation: [
      "Absolute madness! {bidder} pushes the bid to a massive ₹{bid} Cr!",
      "No signs of slowing down! {bidder} wants {player} at all costs.",
      "The crowd is buzzing! {bidder} aggressively raises it to ₹{bid} Cr.",
      "Stakes are getting high! {bidder} stakes a claim at ₹{bid} Cr.",
    ],
    snipe: [
      "CRUNCH TIME! A dramatic late push by {bidder} at ₹{bid} Cr with just {timer}s left!",
      "A massive tactical snipe by {bidder} right on the clock!",
      "Unbelievable drama! Just as the gavel was rising, {bidder} sneaks in at ₹{bid} Cr!",
    ],
    bullying: [
      "Financial muscle flex! {bidder} is completely dominant right now at ₹{bid} Cr.",
      "Classic bullying tactics from {bidder}. They are pricing everyone else out.",
      "Power move by {bidder}! They are refusing to let anyone else breathe in this set.",
    ],
    sold: [
      "HAMMER DOWN! {player} {anthem} (₹{bid} Cr)",
      "SOLD! {player} officially {anthem} for ₹{bid} Cr!",
      "It's locked in! {player} {anthem} at a final price of ₹{bid} Cr.",
    ],
    unsold: [
      "Silence in the room... {player} goes completely unsold at ₹{base} Cr.",
      "No takers. {player} returns to the deck completely unsold.",
      "The hammer falls. {player} remains unsold for this round.",
    ],
  };

  const parseTemplate = (
    str: string,
    replacements: Record<string, string | number>
  ) => {
    return str.replace(
      /{(\w+)}/g,
      (_, key) => replacements[key]?.toString() || ""
    );
  };

  const logCommentary = (newLine: string) => {
    setCommentary((prev) => [newLine, ...prev].slice(0, 5));
  };

  const toggleFavorite = (name: string) => {
    soundEngine.playPopSound(800);
    setFavorites((prev) => {
      const isFav = prev.includes(name);
      if (!isFav) {
        showToast("success", "Starred Target", `${name} added to your watchlist!`);
        return [...prev, name];
      } else {
        return prev.filter((n) => n !== name);
      }
    });
  };

  const canAddPlayer = (team: any, player: any) => {
    if (team.squad.length >= 15) return false;
    const overseasCount = team.squad.filter((p: any) => p.overseas).length;
    if (player.overseas && overseasCount >= 4) return false;
    return true;
  };

  const getRoleCounts = (squad: any[]) => ({
    Batsman: squad.filter((p) => p.role === "Batsman").length,
    Bowler: squad.filter((p) => p.role === "Bowler").length,
    "All-rounder": squad.filter((p) => p.role === "All-rounder").length,
    Wicketkeeper: squad.filter((p) => p.role === "Wicketkeeper").length,
  });

  const filteredPool = useMemo(() => {
    let pool = playersData.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (scoutFilter === "batsman") pool = pool.filter((p) => p.role === "Batsman");
    else if (scoutFilter === "keeper")
      pool = pool.filter((p) => p.role === "Wicketkeeper");
    else if (scoutFilter === "allrounder")
      pool = pool.filter((p) => p.role === "All-rounder");
    else if (scoutFilter === "bowler")
      pool = pool.filter((p) => p.role === "Bowler");
    else if (scoutFilter === "overseas") pool = pool.filter((p) => p.overseas);
    else if (scoutFilter === "favorites")
      pool = pool.filter((p) => favorites.includes(p.name));

    return {
      Batsmen: pool.filter((p) => p.role === "Batsman"),
      Wicketkeepers: pool.filter((p) => p.role === "Wicketkeeper"),
      AllRounders: pool.filter((p) => p.role === "All-rounder"),
      Bowlers: pool.filter((p) => p.role === "Bowler"),
    };
  }, [searchTerm, scoutFilter, favorites]);

  const saveSnapshot = (overrides?: {
    teamsSnapshot?: any[];
    indexOverride?: number;
    bidOverride?: number;
    bidderOverride?: string | null;
    timerOverride?: number;
    unsoldOverride?: any[];
    statusOverride?: "active" | "completed";
  }) => {
    if (!sessionId) return;
    const teamsSnapshot = overrides?.teamsSnapshot ?? teams;
    const userTeamSnap = teamsSnapshot.find((t: any) => t.isUser);

    updateGameSession(sessionId, {
      final_purse: userTeamSnap?.purse ?? 120,
      squad_json: userTeamSnap?.squad ?? [],
      teams_json: teamsSnapshot,
      player_index: overrides?.indexOverride ?? index,
      unsold_players: overrides?.unsoldOverride ?? unsoldPlayers,
      current_bid: overrides?.bidOverride ?? bid,
      current_bidder:
        overrides?.bidderOverride !== undefined
          ? overrides.bidderOverride
          : currentBidder,
      timer_value: overrides?.timerOverride ?? timer,
      status: overrides?.statusOverride ?? "active",
    });
  };

  useEffect(() => {
    if (!selectedTeam || isResuming) return;
    const initTeams = iplTeams.map((t) => ({
      name: t,
      purse: 120,
      squad: [],
      isUser: t === selectedTeam,
    }));
    setTeams(initTeams);
  }, [selectedTeam]);

  // Audio countdown tension ticker
  useEffect(() => {
    if (!auctionStarted || auctionEnded || showSetIntro || sold || gameMode !== "auction")
      return;
    if (timer <= 3 && timer > 0) {
      soundEngine.playCountdownTick(timer <= 2);
    }
  }, [timer, auctionStarted, auctionEnded, showSetIntro, sold, gameMode]);

  useEffect(() => {
    if (!auctionStarted || auctionEnded || showSetIntro || gameMode !== "auction") return;
    if (timer === 0) {
      sellPlayer();
      return;
    }
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer, auctionStarted, auctionEnded, showSetIntro, gameMode]);

  // Alert user when target/favorite player comes up
  useEffect(() => {
    if (auctionStarted && players[index] && gameMode === "auction") {
      const current = players[index];
      if (favorites.includes(current.name)) {
        soundEngine.playPopSound(950);
        showToast(
          "warning",
          "Watchlist Target on Deck!",
          `${current.name} is now open for bidding!`
        );
      }
    }
  }, [index, auctionStarted, gameMode]);

  // AI Bidding Engine with Franchise Personalities
  useEffect(() => {
    if (
      !auctionStarted ||
      teams.length === 0 ||
      auctionEnded ||
      showSetIntro ||
      players.length === 0 ||
      gameMode !== "auction"
    )
      return;
    const player = players[index];
    if (!player) return;
    const aiTeams = teams.filter((t) => !t.isUser);
    const ai = aiTeams[Math.floor(Math.random() * aiTeams.length)];
    if (!ai || !canAddPlayer(ai, player)) return;
    if (currentBidder === ai.name) return;

    let increment = 0.25;
    if (bid >= 10 && bid < 20) increment = 0.5;
    else if (bid >= 20) increment = 1;
    if (ai.purse < increment) return;

    let maxLimit = player.base * 2.2;
    if (player.rating >= 95) {
      maxLimit =
        player.base >= 10 ? 24 + Math.random() * 5 : 15 + Math.random() * 4;
    } else if (player.rating >= 92) {
      maxLimit =
        player.base >= 8 ? 16 + Math.random() * 4 : 11 + Math.random() * 3;
    } else if (player.rating >= 88) {
      maxLimit = 9 + Math.random() * 2;
    } else if (player.rating >= 85) {
      maxLimit = 7 + Math.random() * 2;
    } else {
      maxLimit = player.base * 3.5;
    }

    if (ai.name === "Chennai Super Kings" && player.role === "All-rounder") {
      maxLimit += 3.0;
    } else if (
      ai.name === "Mumbai Indians" &&
      (player.role === "Bowler" || player.rating >= 94)
    ) {
      maxLimit += 3.5;
    } else if (
      ai.name === "Royal Challengers Bangalore" &&
      player.role === "Batsman" &&
      player.rating >= 93
    ) {
      maxLimit += 4.0;
    } else if (
      ai.name === "Kolkata Knight Riders" &&
      (player.country === "WEST INDIES" || player.style.includes("Spin"))
    ) {
      maxLimit += 2.5;
    }

    let chance = 0.08;
    if (player.rating >= 95) chance = 0.70;
    else if (player.rating >= 91) chance = 0.50;
    else if (player.rating >= 87) chance = 0.32;
    else if (player.rating >= 83) chance = 0.16;
    else chance = 0.06;

    if (player.base >= 2 && player.rating < 88) {
      chance *= 0.4;
    } else if (player.base >= 1 && player.rating < 83) {
      chance *= 0.5;
    }

    const count = ai.squad.filter((p: any) => p.role === player.role).length;
    const totalSquadCount = ai.squad.length;
    const neededPlayers = 15 - totalSquadCount;

    if (neededPlayers > 0) {
      const averageBudgetPerSlot = ai.purse / neededPlayers;
      if (averageBudgetPerSlot < 3.5 && player.rating >= 90) {
        maxLimit = Math.min(maxLimit, ai.purse * 0.4);
      }
    }
    if (ai.purse < 30 && player.rating >= 93) {
      maxLimit = Math.min(maxLimit, 9.5);
    }

    const worldClassInRole = ai.squad.filter(
      (p: any) => p.role === player.role && p.rating >= 94
    ).length;
    if (worldClassInRole >= 2 && player.rating >= 94) {
      maxLimit *= 0.5;
      chance -= 0.2;
    }

    if (
      (player.role === "Batsman" && count < 5) ||
      (player.role === "Bowler" && count < 4) ||
      (player.role === "All-rounder" && count < 4) ||
      (player.role === "Wicketkeeper" && count < 2)
    ) {
      chance += 0.25;
      maxLimit += 1.5;
    } else if (
      (player.role === "Batsman" && count >= 5) ||
      (player.role === "Bowler" && count >= 4) ||
      (player.role === "All-rounder" && count >= 4) ||
      (player.role === "Wicketkeeper" && count >= 2)
    ) {
      chance *= 0.3;
    }

    if (bid >= maxLimit) return;
    if (Math.random() < 0.2) return;

    const delay = timer <= 3 ? Math.random() * 400 : 650 + Math.random() * 750;
    const timeout = setTimeout(() => {
      if (Math.random() < chance && timer > 0) {
        let inc = 0.25;
        if (bid >= 10 && bid < 20) inc = 0.5;
        else if (bid >= 20) inc = 1;

        if (ai.purse < inc) return;

        const nextBid = +(bid + inc).toFixed(2);
        setBid(nextBid);
        setCurrentBidder(ai.name);
        setHasBid(true);
        setTimer(10);
        soundEngine.playBidSound(ai.name === selectedTeam);

        recentBiddersRef.current = [
          ai.name,
          ...recentBiddersRef.current.filter((n) => n !== ai.name),
        ].slice(0, 2);
        if (
          recentBiddersRef.current.length === 2 &&
          nextBid >= player.base * 1.5
        ) {
          setBiddingWar({
            team1: recentBiddersRef.current[0],
            team2: recentBiddersRef.current[1],
          });
        }

        let category: keyof typeof commentaryTemplates = "standard";
        if (!hasBid) category = "openers";
        else if (timer <= 3) category = "snipe";
        else if (nextBid >= 18) category = "bullying";
        else if (nextBid >= 10) category = "escalation";

        const pool = commentaryTemplates[category];
        const anthem =
          teamSoldAnthems[ai.name]?.[0] || `is all in for ${ai.name}!`;
        const line = parseTemplate(
          pool[Math.floor(Math.random() * pool.length)],
          {
            bidder: ai.name,
            player: player.name,
            bid: nextBid,
            timer: timer,
            anthem: anthem,
            base: player.base,
          }
        );
        logCommentary(line);

        saveSnapshot({
          bidOverride: nextBid,
          bidderOverride: ai.name,
          timerOverride: 10,
        });
      }
    }, delay);

    return () => clearTimeout(timeout);
  }, [
    timer,
    bid,
    auctionStarted,
    currentBidder,
    teams,
    index,
    auctionEnded,
    showSetIntro,
    gameMode,
  ]);

  const handleRoundProgression = (
    nextIdx: number,
    nextTeamsSnapshot = teams,
    nextUnsold = unsoldPlayers
  ) => {
    if (nextIdx < players.length) {
      const nextRole = players[nextIdx]?.role;
      const currentRole = players[index]?.role;

      if (currentRole && nextRole && currentRole !== nextRole) {
        setCurrentSet(nextRole);
        setShowSetIntro(true);
        soundEngine.playSetIntroSound();
        setTimeout(() => {
          setShowSetIntro(false);
          setIndex(nextIdx);
          setBid(players[nextIdx].base);
          setCurrentBidder(null);
          setHasBid(false);
          setSold(false);
          setSoldPlayer(null);
          setTimer(10);
        }, 2200);
        return;
      }

      setIndex(nextIdx);
      setBid(players[nextIdx].base);
      setCurrentBidder(null);
      setHasBid(false);
      setSold(false);
      setSoldPlayer(null);
      setTimer(10);
    } else {
      if (nextUnsold.length > 0 && !isAcceleratedRound) {
        setIsAcceleratedRound(true);
        soundEngine.playAcceleratedSound();
        showToast(
          "warning",
          "Accelerated Round Triggered!",
          `${nextUnsold.length} unsold players are returning to the podium for discounted second-chance bidding!`
        );
        logCommentary(
          "🔥 ACCELERATED ROUND: All unsold players return to the auction deck!"
        );

        const reloadedUnsold = [...nextUnsold].map((p) => ({
          ...p,
          base: Math.max(0.5, +(p.base * 0.75).toFixed(2)),
        }));

        setPlayers(reloadedUnsold);
        setUnsoldPlayers([]);
        setIndex(0);
        setBid(reloadedUnsold[0].base);
        setCurrentBidder(null);
        setHasBid(false);
        setSold(false);
        setSoldPlayer(null);
        setTimer(8);
        return;
      }

      setAuctionEnded(true);
      setSold(false);
      soundEngine.playSoldFanfare(true);
      fireTeamConfetti(["#fde047", "#4ade80", "#38bdf8", "#000000"]);
      saveSnapshot({
        statusOverride: "completed",
        teamsSnapshot: nextTeamsSnapshot,
      });
    }
  };

  const increaseBid = (jumpAmount?: number) => {
    if (sold || !selectedTeam || !userTeam) return;

    let increment = 0.25;
    if (jumpAmount) {
      increment = jumpAmount;
    } else {
      if (bid >= 10 && bid < 20) increment = 0.5;
      else if (bid >= 20) increment = 1;
    }

    if (userTeam.purse < increment) {
      soundEngine.playErrorBuzz();
      showToast(
        "error",
        "Insufficient Funds",
        `You only have ₹${userTeam.purse} Cr remaining in your purse!`
      );
      return;
    }

    if (userTeam.squad.length >= 15) {
      soundEngine.playErrorBuzz();
      showToast(
        "error",
        "Squad Full",
        "You already have the maximum limit of 15 players in your squad!"
      );
      return;
    }

    const current = players[index];
    if (current?.overseas) {
      const userOverseas = userTeam.squad.filter(
        (p: any) => p.overseas
      ).length;
      if (userOverseas >= 4) {
        soundEngine.playErrorBuzz();
        showToast(
          "error",
          "Overseas Quota Met",
          "Your squad already has the maximum 4 overseas players allowed!"
        );
        return;
      }
    }

    const nextBid = +(bid + increment).toFixed(2);
    setBid(nextBid);
    setCurrentBidder(userTeam.name);
    setHasBid(true);
    setTimer(10);
    soundEngine.playBidSound(true);

    recentBiddersRef.current = [
      userTeam.name,
      ...recentBiddersRef.current.filter((n) => n !== userTeam.name),
    ].slice(0, 2);
    if (recentBiddersRef.current.length === 2 && nextBid >= current.base * 1.5) {
      setBiddingWar({
        team1: recentBiddersRef.current[0],
        team2: recentBiddersRef.current[1],
      });
    }

    let category: keyof typeof commentaryTemplates = "standard";
    if (!hasBid) category = "openers";
    else if (jumpAmount && jumpAmount >= 1.0) category = "bullying";
    else if (timer <= 3) category = "snipe";
    else if (nextBid >= 10) category = "escalation";

    const pool = commentaryTemplates[category];
    const anthem =
      teamSoldAnthems[userTeam.name]?.[0] ||
      `bids strongly for ${userTeam.name}!`;
    const line = parseTemplate(pool[Math.floor(Math.random() * pool.length)], {
      bidder: userTeam.name,
      player: current.name,
      bid: nextBid,
      timer: timer,
      anthem: anthem,
      base: current.base,
    });
    logCommentary(line);

    saveSnapshot({
      bidOverride: nextBid,
      bidderOverride: userTeam.name,
      timerOverride: 10,
    });
  };

  const skipPlayer = () => {
    const current = players[index];
    if (!current || sold) return;

    soundEngine.playPopSound(800);

    const roundToAuctionIncrement = (val: number) => {
      if (val >= 20) return Math.round(val);
      if (val >= 10) return Math.round(val * 2) / 2;
      return Math.round(val * 4) / 4;
    };

    const aiTeams = teams.filter((t) => !t.isUser);
    let winnerTeam: any = null;
    let finalPrice: number | string = "UNSOLD";
    let nextTeamsSnapshot = teams;
    let nextUnsold = unsoldPlayers;

    if (hasBid && currentBidder) {
      winnerTeam = teams.find((t) => t.name === currentBidder);
      finalPrice = bid;
    } else {
      const eligibleAIs = aiTeams.filter((ai) => canAddPlayer(ai, current));
      const evaluatedBidders = eligibleAIs
        .map((ai) => {
          let maxVal = current.base * 1.6;
          const rating = current.rating || 80;

          if (rating >= 95) maxVal = current.base >= 10 ? 22 + Math.random() * 4 : 14 + Math.random() * 4;
          else if (rating >= 92) maxVal = current.base >= 8 ? 14 + Math.random() * 3 : 10 + Math.random() * 2.5;
          else if (rating >= 88) maxVal = 7 + Math.random() * 2;
          else if (rating >= 84) maxVal = 5 + Math.random() * 1.5;
          else maxVal = current.base * 1.2;

          if (ai.name === "Chennai Super Kings" && current.role === "All-rounder") maxVal += 2.5;
          if (ai.name === "Mumbai Indians" && (current.role === "Bowler" || rating >= 94)) maxVal += 3.0;
          if (ai.name === "Royal Challengers Bangalore" && current.role === "Batsman" && rating >= 92) maxVal += 3.5;

          const currentCount = ai.squad.filter((p: any) => p.role === current.role).length;
          let interest = (rating / 100) * 10;
          if (current.role === "Batsman" && currentCount < 5) interest += 3;
          if (current.role === "Bowler" && currentCount < 4) interest += 3;
          if (current.role === "All-rounder" && currentCount < 4) interest += 3;
          if (current.role === "Wicketkeeper" && currentCount < 2) interest += 4;

          return {
            team: ai,
            maxVal: roundToAuctionIncrement(maxVal),
            interest,
          };
        })
        .filter((b) => b.maxVal >= current.base);

      if (evaluatedBidders.length > 0) {
        evaluatedBidders.sort((a, b) => b.maxVal - a.maxVal || b.interest - a.interest);
        winnerTeam = evaluatedBidders[0].team;
        const secondHighest = evaluatedBidders[1];

        if (secondHighest && secondHighest.maxVal >= current.base) {
          const pushVal = secondHighest.maxVal + (secondHighest.maxVal >= 10 ? 0.5 : 0.25);
          finalPrice = roundToAuctionIncrement(
            Math.min(evaluatedBidders[0].maxVal, pushVal, winnerTeam.purse)
          );
        } else {
          const baseMultiplier = current.rating >= 90 ? 1.5 : 1.25;
          finalPrice = roundToAuctionIncrement(
            Math.min(
              evaluatedBidders[0].maxVal,
              current.base * baseMultiplier,
              winnerTeam.purse
            )
          );
        }
      }
    }

    if (winnerTeam && typeof finalPrice === "number") {
      setSold(true);
      setSoldPlayer({ ...current, price: finalPrice });
      setCurrentBidder(winnerTeam.name);
      setBid(finalPrice);

      soundEngine.playSoldFanfare(false);
      if (finalPrice >= 15) soundEngine.playBlockbusterChime();

      const winnerColor = teamColors[winnerTeam.name] || "#ffd700";
      fireTeamConfetti([winnerColor, "#ffd700", "#ffffff"]);

      nextTeamsSnapshot = teams.map((t) => {
        if (t.name === winnerTeam.name) {
          return {
            ...t,
            purse: +(t.purse - (finalPrice as number)).toFixed(2),
            squad: [...t.squad, { ...current, price: finalPrice }],
          };
        }
        return t;
      });
      setTeams(nextTeamsSnapshot);

      const formattedPrice = (finalPrice as number).toFixed(2);
      showToast(
        "info",
        "Player Skipped",
        `⏭️ ${current.name} sold to ${winnerTeam.name} for ₹${formattedPrice} Cr`
      );
      logCommentary(
        `⏭️ ${current.name} quickly picked up by ${winnerTeam.name} for ₹${formattedPrice} Cr!`
      );
    } else {
      soundEngine.playUnsoldSound();
      setSold(true);
      setSoldPlayer({ ...current, price: "UNSOLD" });
      nextUnsold = [...unsoldPlayers, current];
      setUnsoldPlayers(nextUnsold);

      showToast("info", "Player Skipped", `⏭️ ${current.name} went unsold.`);
      logCommentary(`⏭️ ${current.name} skipped and goes unsold.`);
    }

    saveSnapshot({
      teamsSnapshot: nextTeamsSnapshot,
      indexOverride: index + 1,
      unsoldOverride: nextUnsold,
      bidOverride: players[index + 1]?.base || 2,
      bidderOverride: null,
      timerOverride: 10,
    });

    window.setTimeout(() => {
      handleRoundProgression(index + 1, nextTeamsSnapshot, nextUnsold);
    }, 1400);
  };

  const sellPlayer = () => {
    const current = players[index];
    if (!current) return;
    setSold(true);
    setBiddingWar(null);

    let nextTeamsSnapshot = teams;
    let nextUnsold = unsoldPlayers;

    if (hasBid && currentBidder) {
      setSoldPlayer({ ...current, price: bid });

      const isUserWinner = currentBidder === selectedTeam;
      soundEngine.playSoldFanfare(isUserWinner);

      if (bid >= 15) {
        soundEngine.playBlockbusterChime();
      }

      const winnerColor = teamColors[currentBidder] || "#ffd700";
      fireTeamConfetti([winnerColor, "#ffd700", "#ffffff", "#00ffcc"]);

      const anthemsPool =
        teamSoldAnthems[currentBidder] || [`joins ${currentBidder}!`];
      const randomAnthem =
        anthemsPool[Math.floor(Math.random() * anthemsPool.length)];

      const pool = commentaryTemplates.sold;
      logCommentary(
        parseTemplate(pool[Math.floor(Math.random() * pool.length)], {
          player: current.name,
          anthem: randomAnthem,
          bid: bid,
        })
      );

      nextTeamsSnapshot = teams.map((t) => {
        if (t.name === currentBidder) {
          return {
            ...t,
            purse: +(t.purse - bid).toFixed(2),
            squad: [...t.squad, { ...current, price: bid }],
          };
        }
        return t;
      });
      setTeams(nextTeamsSnapshot);
    } else {
      soundEngine.playUnsoldSound();
      setSoldPlayer({ ...current, price: "UNSOLD" });
      nextUnsold = [...unsoldPlayers, current];
      setUnsoldPlayers(nextUnsold);

      const pool = commentaryTemplates.unsold;
      logCommentary(
        parseTemplate(pool[Math.floor(Math.random() * pool.length)], {
          player: current.name,
          base: current.base,
        })
      );
    }

    saveSnapshot({
      teamsSnapshot: nextTeamsSnapshot,
      indexOverride: index + 1,
      unsoldOverride: nextUnsold,
      bidOverride: players[index + 1]?.base || 2,
      bidderOverride: null,
      timerOverride: 10,
    });

    window.setTimeout(() => {
      handleRoundProgression(index + 1, nextTeamsSnapshot, nextUnsold);
    }, 2200);
  };

  const startBriefingFlow = () => {
    soundEngine.playPopSound(700);
    const team = teamsUI.find((t) => t.code === selectedTeamUI);
    if (team) {
      setSelectedTeam(team.name);
      setShowBriefing(true);
    }
  };

  const commenceAuction = async () => {
    soundEngine.playPopSound(900);
    setShowBriefing(false);
    setIsCountingDown(true);
    setCountdownNum(3);

    const newSeed =
      Date.now().toString(36) + Math.random().toString(36).slice(2);
    const pool = buildPlayerPool(newSeed);
    setSeed(newSeed);
    setPlayers(pool);

    if (authUser && selectedTeam) {
      const id = await createGameSession(
        selectedTeam,
        pool.map((p) => p.name),
        teams
      );
      setSessionId(id);
    }

    const interval = setInterval(() => {
      setCountdownNum((prev) => {
        soundEngine.playCountdownTick(true);
        if (prev <= 1) {
          clearInterval(interval);
          setIsCountingDown(false);
          setAuctionStarted(true);
          soundEngine.playSoldFanfare(false);
          return 3;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const resumeSession = async (sessionIdToResume: string) => {
    setIsResuming(true);
    setShowProfileModal(false);

    const sess: GameSession | null = await fetchSessionById(
      sessionIdToResume
    );
    if (!sess) {
      setIsResuming(false);
      return;
    }

    const nameToPlayer = new Map(playersData.map((p) => [p.name, p]));
    const reconstructedPool = (sess.player_order || [])
      .map((name: string) => nameToPlayer.get(name))
      .filter(Boolean) as any[];

    if (reconstructedPool.length === 0) {
      setIsResuming(false);
      return;
    }

    setPlayers(reconstructedPool);
    setSessionId(sess.id);
    setSelectedTeam(sess.team_name);
    setSelectedTeamUI(
      teamsUI.find((t) => t.name === sess.team_name)?.code || ""
    );
    if (!playerName.trim()) setPlayerName("Captain");

    const restoredTeams =
      sess.teams_json && sess.teams_json.length > 0
        ? sess.teams_json
        : iplTeams.map((t) => ({
          name: t,
          purse: 120,
          squad: [],
          isUser: t === sess.team_name,
        }));
    setTeams(restoredTeams);

    setIndex(sess.player_index || 0);
    setBid(
      sess.current_bid && sess.current_bid > 0
        ? sess.current_bid
        : reconstructedPool[sess.player_index || 0]?.base || 2
    );
    setCurrentBidder(sess.current_bidder || null);
    setHasBid(!!sess.current_bidder);
    setTimer(sess.timer_value || 10);
    setUnsoldPlayers(sess.unsold_players || []);
    setCurrentSet(reconstructedPool[sess.player_index || 0]?.role || "");
    setSold(false);
    setSoldPlayer(null);
    setAuctionEnded(false);
    setShowSetIntro(false);
    setShowBriefing(false);
    setIsCountingDown(false);
    setCommentary([
      `Resumed your auction — back where you left off, player ${(sess.player_index || 0) + 1
      } of ${reconstructedPool.length}.`,
    ]);
    setAuctionStarted(true);
    setIsResuming(false);
  };

  const userTeam = teams.find((t) => t.isUser);
  const player = players[index];
  const userCounts = userTeam
    ? getRoleCounts(userTeam.squad)
    : { Batsman: 0, Bowler: 0, "All-rounder": 0, Wicketkeeper: 0 };
  const isSquadValid =
    userCounts.Batsman >= 5 &&
    userCounts.Bowler >= 4 &&
    userCounts["All-rounder"] >= 4 &&
    userCounts.Wicketkeeper >= 2;
  const isFormValid = playerName.trim() !== "" && selectedTeamUI !== "";
  const isFavoriteActive = player && favorites.includes(player.name);
  const selectedTeamData = teamsUI.find((t) => t.code === selectedTeamUI);
  const activeColor = selectedTeamData ? selectedTeamData.color : "#ea580c";
  const auctionProgressPct =
    players.length > 0 ? Math.round((index / players.length) * 100) : 0;

  // Start Quick Tournament Mode with 2026 or Peak Rosters
  const startQuickTournamentMode = (
    teamName: string,
    captainName: string,
    customXI?: MatchPlayer[],
    customSubs?: MatchPlayer[],
    chosenType: "ipl2026" | "peak" = tournamentType
  ) => {
    if (!teamName || !captainName.trim()) {
      showToast("warning", "Captain Name Required", "Please enter your Director / Captain name to take the field.");
      return;
    }
    soundEngine.playPopSound(900);
    setTournamentType(chosenType);

    const squadRosters = getTournamentSquads(chosenType);

    const officialTeams = iplTeams.map((t) => ({
      name: t,
      purse: 0,
      squad: squadRosters[t] || [],
      isUser: t === teamName,
    }));
    setTeams(officialTeams);
    setSelectedTeam(teamName);
    const code = teamsUI.find((t) => t.name === teamName)?.code || "";
    setSelectedTeamUI(code);
    setPlayerName(captainName.trim());

    const userSquad = squadRosters[teamName] || [];
    const initialXI = customXI && customXI.length === 11 ? customXI : userSquad.slice(0, 11);
    const initialSubs = customSubs && customSubs.length === 4 ? customSubs : userSquad.slice(11, 15);

    setUserPlayingXI(initialXI);
    setUserImpactSubs(initialSubs);

    const generatedFixtures = generateTournamentFixtures(teamName, iplTeams);
    const initialStandings = initializeStandings(iplTeams);
    const initialStats = initializePlayerStats(
      officialTeams.map((t) => ({ name: t.name, squad: t.squad }))
    );

    setFixtures(generatedFixtures);
    setStandings(initialStandings);
    setTournamentPlayerStats(initialStats);
    setPlayoffs(null);
    setCurrentMatchIndex(0);
    setAuctionStarted(true);
    setGameMode("tournament");

    showToast(
      "success",
      `${teamName} Tournament Ready!`,
      `${chosenType === "ipl2026" ? "IPL 2026 Official Squad" : "Peak Era Legends"} roster loaded. 14-match season is live!`
    );
  };

  // Initialize Tournament Mode from Auction Squads
  const startTournamentMode = () => {
    if (!selectedTeam) return;
    soundEngine.playPopSound(900);

    const generatedFixtures = generateTournamentFixtures(selectedTeam, iplTeams);
    const initialStandings = initializeStandings(iplTeams);
    const initialStats = initializePlayerStats(
      teams.map((t) => ({ name: t.name, squad: t.squad }))
    );
    const myTeamSquad = userTeam?.squad || [];

    setUserPlayingXI(myTeamSquad.slice(0, 11));
    setUserImpactSubs(myTeamSquad.slice(11, 15));
    setFixtures(generatedFixtures);
    setStandings(initialStandings);
    setTournamentPlayerStats(initialStats);
    setPlayoffs(null);
    setCurrentMatchIndex(0);
    setGameMode("tournament");

    showToast(
      "success",
      "2026 Tournament Started!",
      "14-match round-robin season is underway! Lead your franchise to the title."
    );
  };

  const handleUpdateLineup = (newXI: MatchPlayer[], newSubs: MatchPlayer[]) => {
    setUserPlayingXI(newXI);
    setUserImpactSubs(newSubs);
    showToast("success", "Lineup Saved", "Starting XI and 4 Impact Subs confirmed!");
  };

  const handleLaunchMatch = (fixture: TournamentFixture) => {
    soundEngine.playPopSound(900);
    setActivePlayingFixture(fixture);
    setGameMode("match");
  };

  const handleMatchCompleted = (result: any) => {
    if (!activePlayingFixture) return;

    const nextFixtures = fixtures.map((f) =>
      f.id === activePlayingFixture.id
        ? {
          ...f,
          isPlayed: true,
          winner: result.winner,
          resultSummary: `${result.winner} won by ${result.resultSummary?.split(" by ")[1] || result.margin || "a margin"}`,
          homeScore: result.homeScore,
          awayScore: result.awayScore,
          potm: result.potm?.name || "",
        }
        : f
    ) as TournamentFixture[];

    let updatedStandings = updateStandingsAfterMatch(
      standings,
      activePlayingFixture.homeTeam,
      result.homeScore,
      activePlayingFixture.awayTeam,
      result.awayScore,
      result.winner
    );

    let updatedStats = tournamentPlayerStats;
    if (result.innings1 && result.innings2) {
      updatedStats = updatePlayerStatsFromMatch(
        tournamentPlayerStats,
        result.innings1,
        result.innings2
      );
    }

    const nextMatchIdx = currentMatchIndex + 1;
    const isRegularSeasonDone = nextMatchIdx >= fixtures.length;

    let finalPlayoffs = playoffs;
    if (isRegularSeasonDone && !playoffs) {
      const simResult = simulateFullSeasonAndPlayoffs(
        selectedTeam || "",
        updatedStandings,
        nextFixtures,
        updatedStats
      );
      finalPlayoffs = simResult.playoffs;
      setPlayoffs(finalPlayoffs);
    }

    setFixtures(nextFixtures);
    setStandings(updatedStandings);
    setTournamentPlayerStats(updatedStats);
    setCurrentMatchIndex(nextMatchIdx);
    setActiveMatchResult(result);

    soundEngine.playSoldFanfare(result.winner === selectedTeam);
  };

  const handleSimulateRemainingSeason = () => {
    if (!selectedTeam) return;
    soundEngine.playPopSound(900);

    const { completedFixtures, finalStandings, playoffs: simPlayoffs, updatedPlayerStats } =
      simulateFullSeasonAndPlayoffs(
        selectedTeam,
        standings,
        fixtures,
        tournamentPlayerStats,
        Object.fromEntries(teams.map((t) => [t.name, t.squad]))
      );

    setFixtures(completedFixtures);
    setStandings(finalStandings);
    setTournamentPlayerStats(updatedPlayerStats);
    setPlayoffs(simPlayoffs);
    setCurrentMatchIndex(completedFixtures.length);

    soundEngine.playSoldFanfare(true);
    fireTeamConfetti(["#fde047", "#4ade80", "#38bdf8", "#000000"]);
    showToast(
      "success",
      "Season & Playoffs Simulated!",
      `Full 14 matches completed. ${simPlayoffs.champion || "Champion"} lifted the Championship Trophy!`
    );
  };

  const handlePlayNewTournament = () => {
    soundEngine.playPopSound(800);
    if (selectedTeam) {
      const record = buildTournamentHistoryRecord(
        selectedTeam,
        fixtures,
        standings,
        tournamentPlayerStats,
        playoffs || undefined
      );
      saveCompletedTournament(record);
    }

    setAuctionStarted(false);
    setSelectedTeam(null);
    setSelectedTeamUI("");
    setGameMode("auction");
    setAppLandingView("modes");
    setShowBriefing(false);
    setIsCountingDown(false);
    setAuctionEnded(false);
    setFixtures([]);
    setStandings([]);
    setPlayoffs(null);
    setCurrentMatchIndex(0);
    setActivePlayingFixture(null);
    setActiveMatchResult(null);
    setUserPlayingXI([]);
    setUserImpactSubs([]);

    showToast(
      "success",
      "Tournament Saved to Career Profile!",
      "Pick any franchise to start a fresh season or Mega Auction!"
    );
  };

  // Franchise Report Card Calculation
  const squadEvaluation = useMemo(() => {
    if (!userTeam || userTeam.squad.length === 0) {
      return {
        grade: "B",
        score: 75,
        bestBuy: null,
        marqueeBuy: null,
        avgRating: 0,
      };
    }

    const squad = userTeam.squad;
    const avgRating = +(
      squad.reduce((acc: number, p: any) => acc + (p.rating || 80), 0) / squad.length
    ).toFixed(1);

    const sortedByValue = [...squad].sort(
      (a, b) => (b.rating / (b.price || 1)) - (a.rating / (a.price || 1))
    );
    const bestBuy = sortedByValue[0];

    const sortedByPrice = [...squad].sort((a, b) => b.price - a.price);
    const marqueeBuy = sortedByPrice[0];

    let score = Math.min(99, Math.round(avgRating * 0.8 + (isSquadValid ? 20 : 5)));
    let grade = "A+";
    if (score >= 95) grade = "S-Tier";
    else if (score >= 90) grade = "A+";
    else if (score >= 84) grade = "A";
    else if (score >= 76) grade = "B+";
    else grade = "B";

    return { grade, score, bestBuy, marqueeBuy, avgRating };
  }, [userTeam, isSquadValid]);

  const pageBg = "min-h-screen bg-[#07090e] text-zinc-100 font-sans relative overflow-x-hidden selection:bg-amber-400/30 selection:text-amber-200";

  if (authLoading || isResuming) {
    return (
      <div className="min-h-screen bg-[#07090e] flex flex-col items-center justify-center gap-4 relative">
        <AmbientBackground />
        <div className="w-12 h-12 border-3 border-white/10 border-t-amber-400 rounded-full animate-spin shadow-[0_0_25px_rgba(245,158,11,0.4)]" />
        <span className="font-bold uppercase tracking-widest text-xs bg-white/[0.05] border border-white/10 px-5 py-2 rounded-full text-zinc-300 backdrop-blur-xl">
          Loading Arena Deck...
        </span>
      </div>
    );
  }

  if (!authUser) {
    return (
      <AuthScreen
        onLogin={signInWithEmail}
        onRegister={signUpWithEmail}
        onGoogleLogin={signInWithGoogle}
      />
    );
  }

  // --- RENDER 1A: DUAL MODE SELECTION LANDING HUB ---
  if (!auctionStarted && gameMode === "auction" && !showBriefing && !isCountingDown && appLandingView === "modes") {
    return (
      <div className={`${pageBg} flex flex-col justify-between p-4 sm:p-6 md:p-8 relative`}>
        <AmbientBackground />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        {/* Top Navbar */}
        <header className="liquid-glass-dock max-w-6xl mx-auto w-full flex items-center justify-between px-5 py-2.5 z-10 relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 border border-amber-300/40 flex items-center justify-center shadow-[0_0_15px_rgba(245,158,11,0.4)] text-black font-black text-base">
              AA
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base font-black uppercase tracking-wider text-white">
                AuctionArena<span className="text-amber-400">.</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                Season 2026
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleSound}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 w-10 h-10 rounded-xl text-zinc-300 hover:text-white transition-all flex items-center justify-center shrink-0 cursor-pointer backdrop-blur-md"
              title={isMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-400" />
              )}
            </button>
            <button
              onClick={() => setShowProfileModal(true)}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 px-3.5 py-2 rounded-xl flex items-center gap-2 text-xs font-bold text-zinc-200 hover:text-white transition-all uppercase tracking-wider h-10 cursor-pointer backdrop-blur-md"
            >
              <div className="w-5 h-5 rounded-md bg-amber-400 border border-amber-300/40 flex items-center justify-center shrink-0 text-black font-black text-[9px] uppercase">
                {(
                  authUser.user_metadata?.username ||
                  authUser.user_metadata?.full_name ||
                  authUser.email ||
                  "U"
                )[0]}
              </div>
              <span className="hidden sm:inline max-w-[100px] truncate">
                {authUser.user_metadata?.username ||
                  authUser.user_metadata?.full_name ||
                  authUser.email?.split("@")[0]}
              </span>
              <User className="w-4 h-4 text-zinc-400" />
            </button>
          </div>
        </header>

        {/* Main Hero & Mode Cards */}
        <main className="max-w-5xl mx-auto w-full my-auto py-8 sm:py-12 text-center space-y-8 z-10 relative">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10 shadow-[0_0_20px_rgba(245,158,11,0.15)] text-xs font-semibold uppercase tracking-wider text-amber-300 backdrop-blur-xl">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              Next-Gen Cricket Strategy & Broadcast Simulator
            </div>
            <h1 className="text-4xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-zinc-100 to-zinc-400 tracking-tight uppercase leading-[1.05]">
              Auction<span className="text-amber-400 ml-1 drop-shadow-[0_0_25px_rgba(245,158,11,0.4)]">Arena.</span>
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 max-w-lg mx-auto font-normal leading-relaxed">
              Experience the intense strategy of the Mega Auction room or lead all-time iconic franchise eras straight into matchday tournament glory.
            </p>
          </div>

          {/* 2 Main Mode Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            {/* Mode 1: Mega Auction Campaign */}
            <div
              onClick={() => {
                soundEngine.playPopSound(700);
                setAppLandingView("auctionSetup");
              }}
              className="group relative liquid-glass-card liquid-glass-interactive p-6 sm:p-8 cursor-pointer flex flex-col justify-between border border-white/10 hover:border-amber-400/40 hover:shadow-[0_20px_45px_rgba(245,158,11,0.18)] transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-13 h-13 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.25)]">
                    <Award className="w-6 h-6 text-amber-400" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 border border-amber-500/30 px-3 py-1 rounded-full">
                    Campaign Mode
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight group-hover:text-amber-300 transition-colors">
                    Mega Auction Campaign
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed font-normal">
                    Start with ₹120 Cr. Outbid 9 AI rival franchises in live bidding wars, discover hidden gems in the scout, navigate accelerated rounds, and conquer the 14-match tournament.
                  </p>
                </div>

                {/* Feature Chips */}
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-semibold text-zinc-200">
                    <span className="text-amber-400 font-black">₹</span> ₹120 Cr Purse
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-semibold text-zinc-200">
                    <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Live Bidding Wars
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-semibold text-zinc-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> 4 Specialist Sets
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-semibold text-zinc-200">
                    <Flame className="w-3.5 h-3.5 text-rose-400 fill-rose-400" /> Accelerated Round
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-2">
                <div className="w-full py-3.5 btn-primary rounded-xl font-black text-xs uppercase tracking-widest text-center shadow-lg active:scale-[0.98] flex items-center justify-center gap-2">
                  <span>Enter Auction Room</span>
                  <ChevronLeft className="w-4 h-4 rotate-180" />
                </div>
              </div>
            </div>

            {/* Mode 2: Quick Tournament Mode */}
            <div
              onClick={() => {
                soundEngine.playPopSound(700);
                setAppLandingView("quickTournamentSetup");
              }}
              className="group relative liquid-glass-card liquid-glass-interactive p-6 sm:p-8 cursor-pointer flex flex-col justify-between border border-white/10 hover:border-cyan-400/40 hover:shadow-[0_20px_45px_rgba(56,189,248,0.18)] transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-13 h-13 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-[0_0_20px_rgba(56,189,248,0.25)]">
                    <Trophy className="w-6 h-6 text-cyan-400" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-3 py-1 rounded-full">
                    Instant Tournament
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tight group-hover:text-cyan-300 transition-colors">
                    Quick Tournament Mode
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed font-normal">
                    Skip the auction! Play immediately with <strong className="text-zinc-200">Official 2026 Squads (20+ players)</strong> or <strong className="text-zinc-200">Peak Era Legends</strong>. Set your Playing XI & 4 Impact Subs, call the coin toss, and lead your team!
                  </p>
                </div>

                {/* Feature Chips */}
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10">
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-semibold text-zinc-200">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" /> Official 2026 Rosters
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-semibold text-zinc-200">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 shrink-0" /> Coin Toss Ceremony
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-semibold text-zinc-200">
                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" /> Tactical Aggression
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-xs font-semibold text-zinc-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" /> Real Impact Rules
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-2">
                <div className="w-full py-3.5 btn-cyan rounded-xl font-black text-xs uppercase tracking-widest text-center shadow-lg active:scale-[0.98] flex items-center justify-center gap-2">
                  <span>Choose Tournament & Play</span>
                  <ChevronLeft className="w-4 h-4 rotate-180" />
                </div>
              </div>
            </div>
          </div>

          {/* Peak Eras Ticker */}
          <div className="pt-2">
            <div className="flex items-center justify-center gap-2 overflow-x-auto py-2 px-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[
                { name: "RCB 2016", logo: "/logos/rcb.png", tag: "Kohli 973", team: "Royal Challengers Bangalore" },
                { name: "MI 2020", logo: "/logos/mi.png", tag: "Invincibles", team: "Mumbai Indians" },
                { name: "CSK 2018", logo: "/logos/csk.png", tag: "Comeback Kings", team: "Chennai Super Kings" },
                { name: "RR 2024", logo: "/logos/rr.png", tag: "Royal Surge", team: "Rajasthan Royals" },
                { name: "KKR 2014", logo: "/logos/kkr.png", tag: "Champions", team: "Kolkata Knight Riders" },
                { name: "SRH 2016", logo: "/logos/srh.png", tag: "Warner 848", team: "Sunrisers Hyderabad" },
                { name: "PBKS 2014", logo: "/logos/pbks.png", tag: "Maxwells", team: "Punjab Kings" },
                { name: "DC 2020", logo: "/logos/dc.png", tag: "Finalists", team: "Delhi Capitals" },
                { name: "GT 2023", logo: "/logos/gt.png", tag: "Gill 890", team: "Gujarat Titans" },
                { name: "LSG 2024", logo: "/logos/lsg.png", tag: "Mayank 157k", team: "Lucknow Super Giants" },
              ].map((item, i) => (
                <div
                  key={i}
                  onClick={() => {
                    soundEngine.playPopSound(600);
                    setSelectedTeam(item.team);
                    setAppLandingView("quickTournamentSetup");
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 shadow-sm flex items-center gap-2 text-xs font-bold text-zinc-200 cursor-pointer active:scale-95 transition-all shrink-0 backdrop-blur-md"
                >
                  <img src={item.logo} className="w-4 h-4 object-contain" alt="" />
                  <span>{item.name}</span>
                  <span className="text-[9px] font-bold uppercase text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </main>

        <footer className="max-w-5xl mx-auto w-full text-center text-xs text-zinc-500 font-semibold uppercase tracking-widest pb-2 z-10 relative">
          © 2026 Laksh Dave • AuctionArena • Elite Cricket Strategy Simulation
        </footer>

        {showProfileModal && (
          <ProfileModal
            onClose={() => setShowProfileModal(false)}
            onResume={resumeSession}
          />
        )}
      </div>
    );
  }

  // --- RENDER 1B: QUICK TOURNAMENT SETUP SCREEN ---
  if (!auctionStarted && gameMode === "auction" && !showBriefing && !isCountingDown && appLandingView === "quickTournamentSetup") {
    const quickSelectedTeam = selectedTeam || "Mumbai Indians";
    const currentRosters = getTournamentSquads(tournamentType);
    const activeSquad = currentRosters[quickSelectedTeam] || [];
    const activeMetadata =
      tournamentType === "ipl2026"
        ? IPL_2026_METADATA[quickSelectedTeam]
        : PEAK_ERA_METADATA[quickSelectedTeam];

    return (
      <div className={`${pageBg} p-4 sm:p-6 overflow-y-auto`}>
        <AmbientBackground />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        <div className="max-w-4xl mx-auto space-y-6 relative z-10">
          {/* Top navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                soundEngine.playPopSound(600);
                setAppLandingView("modes");
              }}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 px-4 py-2 rounded-xl text-xs font-bold text-zinc-300 hover:text-white transition flex items-center gap-1.5 uppercase tracking-wider cursor-pointer backdrop-blur-md"
            >
              <ChevronLeft className="w-4 h-4" /> Main Menu
            </button>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-3.5 py-1.5 rounded-full backdrop-blur-md">
              Tournament Launcher
            </span>
          </div>

          {/* Tournament Type Toggle: IPL 2026 vs Peak Era Legends */}
          <div className="liquid-glass-card p-5 sm:p-6 text-left space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400 block mb-1">
                Tournament Edition
              </span>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                Select Tournament Format
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option 1: Official IPL 2026 Squads */}
              <button
                onClick={() => {
                  soundEngine.playPopSound(700);
                  setTournamentType("ipl2026");
                  setUserPlayingXI([]);
                  setUserImpactSubs([]);
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer backdrop-blur-xl ${tournamentType === "ipl2026"
                  ? "bg-cyan-500/20 border-cyan-400/60 text-white shadow-[0_0_20px_rgba(56,189,248,0.25)] scale-[1.01]"
                  : "bg-white/[0.03] hover:bg-white/[0.06] border-white/10 text-zinc-300"
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-cyan-400/30 bg-cyan-500/20 text-cyan-300">
                    Official 2026 Edition
                  </span>
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                </div>
                <h3 className="text-base font-black uppercase tracking-wide leading-tight text-white">
                  IPL 2026 Official Squads
                </h3>
                <p className="text-xs mt-1 leading-relaxed font-normal text-zinc-400">
                  Authentic 20+ squads with full player ratings & Impact Player rules.
                </p>
              </button>

              {/* Option 2: Peak Era Legends */}
              <button
                onClick={() => {
                  soundEngine.playPopSound(700);
                  setTournamentType("peak");
                  setUserPlayingXI([]);
                  setUserImpactSubs([]);
                }}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer backdrop-blur-xl ${tournamentType === "peak"
                  ? "bg-purple-500/20 border-purple-400/60 text-white shadow-[0_0_20px_rgba(168,85,247,0.25)] scale-[1.01]"
                  : "bg-white/[0.03] hover:bg-white/[0.06] border-white/10 text-zinc-300"
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-purple-400/30 bg-purple-500/20 text-purple-300">
                    Historical Legends
                  </span>
                  <Trophy className="w-4 h-4 text-purple-400" />
                </div>
                <h3 className="text-base font-black uppercase tracking-wide leading-tight text-white">
                  Peak Era Legends Squads
                </h3>
                <p className="text-xs mt-1 leading-relaxed font-normal text-zinc-400">
                  Iconic all-time rosters: RCB 2016, MI 2020, CSK 2018, SRH 2016 & KKR 2014.
                </p>
              </button>
            </div>
          </div>

          {/* Captain name & Franchise Selector */}
          <div className="liquid-glass-card p-5 sm:p-6 text-left space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h2 className="text-xl font-black text-white uppercase tracking-tight">
                Choose Your Franchise
              </h2>
            </div>

            <div>
              <div className="flex items-center justify-between max-w-sm mb-1.5">
                <label className="block text-xs font-bold uppercase text-zinc-300">
                  Director / Captain Name:
                </label>
                {!playerName.trim() && (
                  <span className="text-[10px] font-bold text-rose-400 uppercase">
                    * Required to play
                  </span>
                )}
              </div>
              <input
                type="text"
                placeholder="Enter Captain Name..."
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full max-w-sm bg-white/[0.05] border border-white/15 rounded-xl px-4 py-2.5 text-sm font-semibold outline-none text-white placeholder-zinc-500 focus:border-amber-400/60 focus:bg-white/[0.08] transition"
              />
            </div>

            {/* Franchise Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {iplTeams.map((teamName) => {
                const isSelected = quickSelectedTeam === teamName;
                const teamInfo = teamsUI.find((t) => t.name === teamName);
                return (
                  <button
                    key={teamName}
                    onClick={() => {
                      soundEngine.playPopSound(600);
                      setSelectedTeam(teamName);
                      setSelectedTeamUI(teamInfo?.code || "");
                      setUserPlayingXI([]);
                      setUserImpactSubs([]);
                    }}
                    className={`p-3 rounded-xl border transition-all text-left flex items-center gap-2.5 cursor-pointer backdrop-blur-md ${isSelected
                      ? "bg-amber-500/20 border-amber-400/60 text-white shadow-[0_0_20px_rgba(245,158,11,0.25)] scale-[1.02]"
                      : "bg-white/[0.03] hover:bg-white/[0.07] border-white/10 text-zinc-300"
                      }`}
                  >
                    <img
                      src={teamLogos[teamName]}
                      className="w-8 h-8 object-contain bg-white/10 rounded-lg p-0.5 shrink-0 border border-white/20"
                      alt=""
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black leading-tight uppercase text-white">
                        {teamInfo?.code}
                      </div>
                      <div
                        className="text-[10px] leading-tight font-medium text-zinc-400 line-clamp-1"
                        title={teamName}
                      >
                        {teamName}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lineup Builder */}
          <div className="liquid-glass-card p-5 sm:p-6 text-left space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <img
                  src={teamLogos[quickSelectedTeam]}
                  className="w-12 h-12 object-contain bg-white/10 rounded-xl p-1 border border-white/20 shadow-md"
                  alt=""
                />
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-white uppercase">
                    {activeMetadata?.eraTitle || quickSelectedTeam}
                  </h3>
                  <span className="text-[10px] font-bold uppercase text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                    {activeMetadata?.badge || "Official Squad"}
                  </span>
                </div>
              </div>

              <button
                disabled={!playerName.trim()}
                onClick={() => {
                  if (!playerName.trim()) return;
                  const isCurrentTeamXI =
                    userPlayingXI.length === 11 &&
                    userPlayingXI.every((p) => activeSquad.some((s) => s.name === p.name));
                  const validXI = isCurrentTeamXI ? userPlayingXI : activeSquad.slice(0, 11);

                  const isCurrentTeamSubs =
                    userImpactSubs.length === 4 &&
                    userImpactSubs.every((p) => activeSquad.some((s) => s.name === p.name));
                  const validSubs = isCurrentTeamSubs
                    ? userImpactSubs
                    : activeSquad.filter((p) => !validXI.some((xi) => xi.name === p.name)).slice(0, 4);

                  startQuickTournamentMode(
                    quickSelectedTeam,
                    playerName.trim(),
                    validXI,
                    validSubs,
                    tournamentType
                  );
                }}
                className={`btn btn-green px-6 py-3 font-black text-xs uppercase tracking-widest rounded-xl transition flex items-center justify-center gap-2 shrink-0 ${!playerName.trim() ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                title={!playerName.trim() ? "Please enter Director / Captain Name to continue" : "Take the Field"}
              >
                <Play className="w-4 h-4 fill-current" /> Take the Field (Match 1)
              </button>
            </div>

            <SquadLineupBuilder
              key={`${quickSelectedTeam}-${tournamentType}`}
              teamName={quickSelectedTeam}
              allSquadPlayers={activeSquad}
              initialPlayingXI={
                userPlayingXI.length === 11 &&
                  userPlayingXI.every((p) => activeSquad.some((s) => s.name === p.name))
                  ? userPlayingXI
                  : activeSquad.slice(0, 11)
              }
              initialImpactSubs={
                userImpactSubs.length === 4 &&
                  userImpactSubs.every((p) => activeSquad.some((s) => s.name === p.name))
                  ? userImpactSubs
                  : activeSquad.slice(11, 15)
              }
              onSaveLineup={(xi, subs) => {
                setUserPlayingXI(xi);
                setUserImpactSubs(subs);
                showToast("success", "Lineup Confirmed", "Starting XI and 4 Impact Subs ready for Match 1!");
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER 1C: AUCTION SETUP SCREEN ---
  if (!selectedTeam || (!auctionStarted && gameMode === "auction" && !showBriefing && !isCountingDown && appLandingView === "auctionSetup")) {
    return (
      <div className={`${pageBg} flex items-center justify-center p-4 sm:p-5 relative`}>
        <AmbientBackground />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        <div className="relative z-10 w-full max-w-xl liquid-glass-card p-6 sm:p-8 space-y-6 border border-white/10 backdrop-blur-2xl">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <button
              onClick={() => {
                soundEngine.playPopSound(600);
                setAppLandingView("modes");
              }}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 rounded-xl px-3.5 py-2 text-xs font-bold text-zinc-300 hover:text-white flex items-center gap-1.5 uppercase tracking-wider cursor-pointer transition backdrop-blur-md"
            >
              <ChevronLeft className="w-4 h-4" /> Mode Menu
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={toggleSound}
                className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 w-9 h-9 rounded-xl text-zinc-400 hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition backdrop-blur-md"
                title={isMuted ? "Unmute Audio" : "Mute Audio"}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-zinc-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-400" />
                )}
              </button>
              <button
                onClick={() => setShowProfileModal(true)}
                className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 px-3 py-2 rounded-xl flex items-center gap-2 text-xs font-bold text-zinc-300 hover:text-white uppercase tracking-wider h-9 cursor-pointer transition backdrop-blur-md"
              >
                <div className="w-5 h-5 rounded-md bg-amber-400 border border-amber-300/40 flex items-center justify-center shrink-0 text-black font-black text-[8px] uppercase">
                  {(
                    authUser.user_metadata?.username ||
                    authUser.user_metadata?.full_name ||
                    authUser.email ||
                    "U"
                  )[0]}
                </div>
                <span className="hidden sm:inline max-w-[80px] truncate">
                  {authUser.user_metadata?.username ||
                    authUser.user_metadata?.full_name ||
                    authUser.email?.split("@")[0]}
                </span>
                <User className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            </div>
          </div>

          <div className="text-left">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider mb-2 text-amber-400">
              <span className="inline-block w-4 h-1 bg-amber-400 rounded-full" />
              Mega Auction & Tournament 2026
            </p>
            <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight uppercase tracking-tight mb-2">
              Pick your franchise.
            </h1>
            <p className="text-sm text-zinc-400 font-normal">
              Win the Mega Auction. Lead your dynasty through the 14-match season.
            </p>
          </div>

          <div className="text-left relative">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                Your name
              </label>
              {playerName.trim() !== "" && (
                <span className="text-[10px] font-bold text-amber-300 tracking-wider uppercase bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                  Welcome Director
                </span>
              )}
            </div>
            <input
              placeholder="Enter your name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full bg-white/[0.05] border border-white/15 rounded-xl px-4 py-3 text-sm text-white font-semibold placeholder-zinc-500 outline-none focus:border-amber-400/60 focus:bg-white/[0.08] transition"
            />
          </div>

          <div className="text-left">
            <div className="flex justify-between items-center mb-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                Choose your team
              </label>
            </div>
            <div className="grid grid-cols-5 gap-2 w-full">
              {teamsUI.map((team) => {
                const active = selectedTeamUI === team.code;
                const isHovered = hoveredTeamUI === team.code;
                return (
                  <button
                    key={team.code}
                    onClick={() => {
                      soundEngine.playPopSound(600);
                      setSelectedTeamUI(team.code);
                    }}
                    onMouseEnter={() => setHoveredTeamUI(team.code)}
                    onMouseLeave={() => setHoveredTeamUI(null)}
                    className={`relative flex flex-col items-center justify-center gap-1.5 p-2 sm:p-3 rounded-xl border transition-all cursor-pointer backdrop-blur-md ${active
                      ? "bg-amber-500/20 border-amber-400 text-white shadow-[0_0_20px_rgba(245,158,11,0.3)] -translate-y-1"
                      : "bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-zinc-300"
                      }`}
                  >
                    <div
                      className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg border border-white/20 flex items-center justify-center text-xs font-black shadow-md shrink-0"
                      style={{
                        background: team.bg,
                        color: "#fff",
                      }}
                    >
                      {team.code}
                    </div>
                    <span className="text-[10px] sm:text-xs font-bold tracking-wider text-center truncate w-full text-zinc-200">
                      {team.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="liquid-glass-dock rounded-2xl flex items-center justify-between p-4 sm:p-5 text-left border border-white/10"
          >
            {selectedTeamData ? (
              <>
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1 pr-2">
                  <div
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl border border-white/20 flex items-center justify-center text-xs font-black text-white shadow-md shrink-0"
                    style={{
                      background: selectedTeamData.bg,
                    }}
                  >
                    {selectedTeamData.code}
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-black text-white uppercase truncate">
                      {selectedTeamData.name}
                    </p>
                    <p className="text-xs font-semibold text-amber-400 uppercase truncate">
                      {teamMottos[selectedTeamData.code]}
                    </p>
                  </div>
                </div>
                <div className="text-right border border-emerald-500/30 rounded-xl px-3.5 py-2 shrink-0 bg-emerald-500/15">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                    Starting purse
                  </p>
                  <p className="text-lg font-black leading-tight text-white font-mono">
                    ₹120 Cr
                  </p>
                </div>
              </>
            ) : (
              <p className="text-xs text-zinc-500 font-bold uppercase italic w-full py-1">
                No team selected yet
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              disabled={!isFormValid}
              onClick={startBriefingFlow}
              className={`flex-1 py-4 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${isFormValid
                ? "btn-primary cursor-pointer active:scale-[0.98]"
                : "bg-white/[0.05] text-zinc-500 cursor-not-allowed border border-white/10"
                }`}
            >
              <Zap className="w-4 h-4 fill-current" />
              {isFormValid ? "Enter Auction Room" : "Choose Name & Franchise"}
            </button>
            <button
              onClick={() => setShowMultiplayerAlert(true)}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 rounded-xl px-5 py-4 text-xs sm:text-sm text-zinc-200 hover:text-white font-bold flex items-center gap-2 active:scale-[0.98] uppercase tracking-wider cursor-pointer transition backdrop-blur-md"
            >
              <Users className="w-4 h-4 text-zinc-400" />
              <span className="hidden sm:inline">Multiplayer</span>
            </button>
          </div>
        </div>

        {showMultiplayerAlert && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-md px-4">
            <div className="liquid-glass-card border border-white/20 p-8 rounded-3xl max-w-sm w-full text-center shadow-2xl space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(245,158,11,0.3)]">
                <Users className="w-7 h-7 text-amber-400" />
              </div>
              <h2 className="text-xl font-black text-white uppercase tracking-tight">
                Multiplayer mode in development
              </h2>
              <p className="text-xs text-zinc-300 leading-relaxed font-normal">
                Laksh is crafting real-time multiplayer lobbies with live synced
                paddles. Stay tuned for the ultimate auction showdown.
              </p>
              <button
                onClick={() => setShowMultiplayerAlert(false)}
                className="w-full btn-primary py-3 rounded-xl text-xs uppercase tracking-wider font-bold shadow-lg"
              >
                Got it
              </button>
            </div>
          </div>
        )}

        {showProfileModal && (
          <ProfileModal
            onClose={() => setShowProfileModal(false)}
            onResume={resumeSession}
          />
        )}
      </div>
    );
  }

  // --- RENDER 2: BRIEFING SCREEN ---
  if (showBriefing) {
    return (
      <div className={`${pageBg} p-4 sm:p-6 md:p-12 overflow-y-auto flex flex-col justify-between`}>
        <AmbientBackground />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        <div className="max-w-5xl mx-auto w-full relative z-10">
          {/* Team header */}
          <div className="flex flex-row items-center justify-between gap-4 liquid-glass-card p-5 sm:p-7 rounded-2xl mb-6 sm:mb-10 border border-white/10 backdrop-blur-2xl">
            <div className="flex items-center gap-4 text-left min-w-0 flex-1">
              <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center p-2 shadow-lg shrink-0">
                <img
                  src={teamLogos[selectedTeam]}
                  className="w-full h-full object-contain"
                  alt="logo"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight truncate text-white uppercase">
                  {playerName}
                </h1>
                <p className="text-amber-400 font-bold uppercase tracking-wider text-xs mt-0.5 truncate">
                  {selectedTeam}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                welcome director.
              </div>
              <div className="text-base sm:text-lg font-black tracking-wider text-white mt-0.5">
                EST. 2008
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 sm:mb-8">
            {[
              {
                icon: Briefcase,
                color: "text-amber-400",
                bg: "bg-amber-500/15 border-amber-500/30",
                title: "Advanced Scouting",
                desc: 'Use the Search Sidebar to find your "Target Players." Mark them with a Star to trigger a visual alert when they hit the auction hammer.',
              },
              {
                icon: Banknote,
                color: "text-emerald-400",
                bg: "bg-emerald-500/15 border-emerald-500/30",
                title: "The Vault",
                desc: "₹120 Crore in your treasury. Use it wisely; every crore counts. Dominate or save to hunt the legends.",
              },
              {
                icon: Target,
                color: "text-rose-400",
                bg: "bg-rose-500/15 border-rose-500/30",
                title: "Outsmart the AI",
                desc: "9 intelligent AI bots are programmed with franchise strategies. Beware of the Last-Second Snatch in the final 2 seconds.",
              },
              {
                icon: Laptop,
                color: "text-cyan-400",
                bg: "bg-cyan-500/15 border-cyan-500/30",
                title: "Tournament Campaign",
                desc: "After the auction, your 15-man squad advances directly into the 14-Match Season & Championship Playoffs!",
              },
            ].map(({ icon: Icon, color, bg, title, desc }) => (
              <div
                key={title}
                className="liquid-glass-card p-5 rounded-2xl text-left flex flex-col justify-between border border-white/10 hover:border-white/20 transition backdrop-blur-xl"
              >
                <div>
                  <div className={`w-11 h-11 border rounded-xl flex items-center justify-center mb-4 ${bg} shadow-md`}>
                    <Icon className={`w-5 h-5 ${color}`} />
                  </div>
                  <h3 className="text-xs font-bold tracking-wider uppercase text-white mb-2">
                    {title}
                  </h3>
                  <p className="text-zinc-400 text-xs leading-relaxed font-normal">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Blueprint + sequence */}
          <div className="flex flex-col md:flex-row gap-3 mb-8 sm:mb-10">
            <div className="flex-1 liquid-glass-card p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left border border-white/10 backdrop-blur-xl">
              <div className="flex items-center gap-3 w-full">
                <Boxes className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="w-full">
                  <h4 className="text-xs font-bold tracking-wider uppercase text-amber-300">
                    Championship Blueprint
                  </h4>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-1.5 text-xs font-semibold text-zinc-300">
                    <span className="flex items-center gap-1 bg-white/[0.04] border border-white/10 px-2.5 py-0.5 rounded-full">
                      Min 15 Players
                    </span>
                    <span className="flex items-center gap-1 bg-white/[0.04] border border-white/10 px-2.5 py-0.5 rounded-full">
                      5 Bat, 2 Wk, 4 All, 4 Bowl
                    </span>
                    <span className="flex items-center gap-1 bg-white/[0.04] border border-white/10 px-2.5 py-0.5 rounded-full text-cyan-300">
                      Max 4 Overseas
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="md:w-64 liquid-glass-card p-5 rounded-2xl flex items-center gap-3 text-left border border-white/10 backdrop-blur-xl">
              <Zap className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <h4 className="text-[10px] font-bold tracking-wider uppercase text-zinc-400">
                  Bidding Sequence
                </h4>
                <p className="text-xs font-bold text-white mt-0.5 uppercase tracking-wider">
                  Bat → Wk → All → Bowl
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-center mb-2">
            <button
              onClick={commenceAuction}
              className="btn-primary inline-flex items-center justify-center w-full sm:w-auto px-10 py-4 font-black tracking-wider text-black rounded-xl uppercase text-sm shadow-xl active:scale-[0.98] cursor-pointer"
            >
              <span>Start Auction</span>
              <ChevronLeft className="w-4 h-4 ml-1.5 rotate-180" />
            </button>
          </div>
        </div>

        <footer className="max-w-5xl mx-auto w-full mt-6 sm:mt-auto relative z-10">
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3 text-center sm:text-left text-xs font-medium uppercase tracking-wider text-zinc-500">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>Secure Arena Access</span>
            </div>
            <div>© 2026 Laksh Dave. All rights reserved.</div>
          </div>
        </footer>
      </div>
    );
  }

  // --- RENDER 3: COUNTDOWN SCREEN ---
  if (isCountingDown) {
    return (
      <div className="min-h-screen bg-[#07090e] flex flex-col items-center justify-center overflow-hidden relative">
        <AmbientBackground />
        <div className="liquid-glass-card border border-white/20 p-8 sm:p-14 rounded-3xl shadow-2xl text-center backdrop-blur-3xl relative z-10">
          <h1 className="text-[10rem] sm:text-[14rem] font-black font-mono leading-none text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 drop-shadow-[0_0_50px_rgba(245,158,11,0.5)]">
            {countdownNum}
          </h1>
          <div className="mt-4 inline-block bg-amber-500/15 border border-amber-500/30 px-5 py-2.5 rounded-full shadow-lg">
            <p className="text-amber-300 font-bold uppercase text-xs sm:text-sm tracking-wider">
              Ladies and gentlemen, get ready for the Mega Auction!
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER 4: LIVE MATCH SIMULATION SCREEN ---
  if (gameMode === "match" && activePlayingFixture) {
    const homeTeamData = {
      name: activePlayingFixture.homeTeam,
      squad:
        teams.find((t) => t.name === activePlayingFixture.homeTeam)?.squad ||
        playersData.slice(0, 15),
    };
    const awayTeamData = {
      name: activePlayingFixture.awayTeam,
      squad:
        teams.find((t) => t.name === activePlayingFixture.awayTeam)?.squad ||
        playersData.slice(15, 30),
    };

    return (
      <div className={`${pageBg} text-black p-4 sm:p-6 min-h-screen`}>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between">
          <button
            onClick={() => setGameMode("tournament")}
            className="bg-white hover:bg-yellow-50 border-2 border-black shadow-[3px_3px_0px_#000] px-4 py-2 rounded-xl text-xs font-black text-black active:translate-x-0.5 active:translate-y-0.5 active:shadow-none flex items-center gap-1.5 h-10 cursor-pointer uppercase tracking-wider"
          >
            <ChevronLeft className="w-4 h-4 text-black" /> Tournament Hub
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleSound}
              className="bg-white hover:bg-yellow-50 border-2 border-black shadow-[3px_3px_0px_#000] w-10 h-10 rounded-xl text-black active:translate-x-0.5 active:translate-y-0.5 active:shadow-none flex items-center justify-center shrink-0 cursor-pointer"
              title={isMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-gray-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-black" />
              )}
            </button>
          </div>
        </div>

        <MatchSimulator
          homeTeam={homeTeamData}
          awayTeam={awayTeamData}
          userPlayingXI={userPlayingXI}
          userImpactSubs={userImpactSubs}
          venue={activePlayingFixture.venue}
          matchTitle={`Match ${activePlayingFixture.matchNumber}`}
          userTeam={selectedTeam || ""}
          onMatchComplete={handleMatchCompleted}
        />

        {activeMatchResult && (
          <MatchSummaryModal
            result={activeMatchResult}
            homeTeam={activePlayingFixture.homeTeam}
            awayTeam={activePlayingFixture.awayTeam}
            userTeam={selectedTeam || ""}
            onContinue={() => {
              setActiveMatchResult(null);
              setGameMode("tournament");
            }}
          />
        )}
      </div>
    );
  }

  // --- RENDER 5: TOURNAMENT HUB & DASHBOARD ---
  if (gameMode === "tournament") {
    const tournamentSquads = getTournamentSquads(tournamentType);
    const resolvedUserSquad: MatchPlayer[] =
      (teams.find((t) => t.name === selectedTeam)?.squad?.length || 0) > 0
        ? teams.find((t) => t.name === selectedTeam)!.squad
        : tournamentSquads[selectedTeam || ""] || [];

    const effectiveXI =
      userPlayingXI.length === 11 &&
        userPlayingXI.every((p) => resolvedUserSquad.some((s) => s.name === p.name))
        ? userPlayingXI
        : resolvedUserSquad.slice(0, 11);

    const effectiveSubs =
      userImpactSubs.length === 4 &&
        userImpactSubs.every((p) => resolvedUserSquad.some((s) => s.name === p.name))
        ? userImpactSubs
        : resolvedUserSquad.filter((p) => !effectiveXI.some((xi) => xi.name === p.name)).slice(0, 4);

    return (
      <div className={`${pageBg} p-4 sm:p-6 min-h-screen`}>
        <AmbientBackground />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        <div className="liquid-glass-dock max-w-5xl mx-auto mb-6 flex items-center justify-between px-5 py-3 border border-white/10 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center p-1.5 shadow-md">
              {selectedTeam && (
                <img
                  src={teamLogos[selectedTeam]}
                  className="w-full h-full object-contain"
                  alt=""
                />
              )}
            </div>
            <div>
              <h1 className="text-xl font-black text-white uppercase flex items-center gap-2">
                {playerName} <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">DIRECTOR</span>
              </h1>
              <p className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">
                {selectedTeam} • Season 2026
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                soundEngine.playPopSound(600);
                setAuctionStarted(false);
                setSelectedTeam(null);
                setSelectedTeamUI("");
                setGameMode("auction");
                setAppLandingView("modes");
                setShowBriefing(false);
                setIsCountingDown(false);
                setAuctionEnded(false);
              }}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 px-3.5 py-2 rounded-xl text-xs font-bold text-zinc-300 hover:text-white active:scale-95 flex items-center gap-1.5 h-10 cursor-pointer uppercase tracking-wider transition backdrop-blur-md"
              title="Return to Main Menu"
            >
              <HomeIcon className="w-4 h-4 text-zinc-400" /> Main Screen
            </button>

            <button
              onClick={toggleSound}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 w-10 h-10 rounded-xl text-zinc-400 hover:text-white active:scale-95 flex items-center justify-center shrink-0 cursor-pointer transition backdrop-blur-md"
              title={isMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-400" />
              )}
            </button>

            <button
              onClick={() => setShowProfileModal(true)}
              className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 px-3.5 py-2 rounded-xl text-xs font-bold text-zinc-300 hover:text-white active:scale-95 flex items-center gap-1.5 h-10 cursor-pointer uppercase tracking-wider transition backdrop-blur-md"
            >
              <User className="w-4 h-4 text-zinc-400" /> Career Profile
            </button>
          </div>
        </div>

        <TournamentDashboard
          userTeam={selectedTeam || ""}
          fixtures={fixtures}
          standings={standings}
          currentMatchIndex={currentMatchIndex}
          userSquad={resolvedUserSquad}
          userPlayingXI={effectiveXI}
          userImpactSubs={effectiveSubs}
          playoffs={playoffs || undefined}
          playerStats={tournamentPlayerStats}
          onUpdateLineup={handleUpdateLineup}
          onStartMatch={handleLaunchMatch}
          onSimulateRemainingSeason={handleSimulateRemainingSeason}
          onPlayNewTournament={handlePlayNewTournament}
        />

        {showProfileModal && (
          <ProfileModal
            onClose={() => setShowProfileModal(false)}
            onResume={resumeSession}
          />
        )}
      </div>
    );
  }

  // --- RENDER 6: AUCTION ROOM (DEFAULT) ---
  const ratingBarColor =
    player?.rating >= 92
      ? "#22c55e"
      : player?.rating >= 85
        ? "#eab308"
        : "#ef4444";

  return (
    <>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div className="min-h-screen relative bg-[#07090e] text-zinc-100 p-3 sm:p-4 pb-20 lg:pb-6 overflow-hidden">
        <AmbientBackground />

        {/* Top Header Bar */}
        <div className="max-w-[1400px] mx-auto mb-3 sm:mb-4 relative z-10">
          <div className="hidden lg:flex items-center justify-between">
            <div className="liquid-glass-dock rounded-2xl flex items-stretch overflow-hidden border border-white/10 shadow-2xl">
              <div className="px-5 py-2.5 border-r border-white/10 bg-gradient-to-r from-emerald-500/20 to-emerald-400/10">
                <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-wider block mb-0.5">
                  Your Purse
                </span>
                <span className="text-emerald-400 font-mono text-2xl font-black leading-none tabular-nums drop-shadow-[0_0_12px_rgba(52,211,153,0.35)]">
                  ₹{userTeam?.purse} Cr
                </span>
              </div>
              <div className="px-4 py-2 border-r border-white/10 flex items-center bg-white/[0.02]">
                <CircularTimerSm timer={timer} maxTime={10} />
              </div>
              {[
                {
                  label: "Blueprint",
                  icon: ClipboardList,
                  action: () => setShowReq(true),
                },
                {
                  label: "Teams",
                  icon: LayoutGrid,
                  action: () => {
                    setShowTeamsModal(true);
                    setViewingTeam(null);
                  },
                },
                {
                  label: "Unsold",
                  icon: Zap,
                  action: () => setShowUnsoldModal(true),
                },
              ].map(({ label, icon: Icon, action }) => (
                <button
                  key={label}
                  onClick={action}
                  className="px-5 py-2.5 border-r border-white/10 last:border-r-0 text-xs font-bold text-zinc-300 hover:text-white hover:bg-white/10 flex items-center gap-2 uppercase tracking-wider cursor-pointer transition-colors"
                >
                  <Icon className="w-4 h-4 text-amber-400" /> {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={toggleSound}
                className="liquid-glass-interactive rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-zinc-300 hover:text-white uppercase tracking-wider cursor-pointer transition-colors"
                title={isMuted ? "Audio Muted" : "Audio Active"}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-zinc-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-400" />
                )}
                <span>{isMuted ? "Muted" : "Audio ON"}</span>
              </button>

              <div className="liquid-glass-card px-4 py-2 rounded-xl border border-amber-400/30 bg-amber-400/10 shadow-[0_0_15px_rgba(251,191,36,0.15)]">
                <span className="text-amber-300 text-xs font-bold uppercase tracking-wider">
                  Active Set: {player?.role}s
                </span>
              </div>

              <button
                onClick={() => setShowProfileModal(true)}
                className="liquid-glass-interactive rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-zinc-300 hover:text-white uppercase tracking-wider cursor-pointer transition-colors"
              >
                <div className="w-5 h-5 rounded-md bg-amber-400/20 border border-amber-400/30 flex items-center justify-center shrink-0 text-amber-300 font-black text-[9px] uppercase">
                  {(
                    authUser.user_metadata?.username ||
                    authUser.user_metadata?.full_name ||
                    authUser.email ||
                    "U"
                  )[0]}
                </div>
                <User className="w-4 h-4 text-zinc-300" />
              </button>
            </div>
          </div>

          {/* Mobile Top Header */}
          <div className="flex lg:hidden items-center gap-2">
            <div className="liquid-glass-dock rounded-xl flex flex-1 overflow-hidden border border-white/10">
              <div className="px-3 py-2 border-r border-white/10 flex-1 bg-gradient-to-r from-emerald-500/20 to-emerald-400/10">
                <span className="text-[9px] text-emerald-300 font-bold uppercase tracking-wider block">
                  Purse
                </span>
                <span className="text-emerald-400 font-mono font-black text-lg leading-none">
                  ₹{userTeam?.purse} Cr
                </span>
              </div>
              <div className="px-3 py-2 flex items-center bg-white/[0.02]">
                <CircularTimerSm timer={timer} maxTime={10} />
              </div>
            </div>

            <div className="flex gap-1.5">
              <button
                onClick={() => setShowReq(true)}
                className="liquid-glass-interactive rounded-xl p-2.5 text-zinc-300 hover:text-white"
                title="Blueprint"
              >
                <ClipboardList className="w-4 h-4 text-amber-400" />
              </button>
              <button
                onClick={() => {
                  setShowTeamsModal(true);
                  setViewingTeam(null);
                }}
                className="liquid-glass-interactive rounded-xl p-2.5 text-zinc-300 hover:text-white"
                title="Teams"
              >
                <LayoutGrid className="w-4 h-4 text-amber-400" />
              </button>
              <button
                onClick={() => setShowProfileModal(true)}
                className="liquid-glass-interactive rounded-xl p-2 text-zinc-300 hover:text-white"
              >
                <div className="w-5 h-5 rounded-md bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-300 font-black text-[8px]">
                  {(
                    authUser.user_metadata?.username ||
                    authUser.user_metadata?.full_name ||
                    authUser.email ||
                    "U"
                  )[0]}
                </div>
              </button>
            </div>
          </div>

          <div className="flex lg:hidden items-center gap-2 mt-2">
            <span className="text-[10px] text-zinc-400 font-bold whitespace-nowrap uppercase">
              Player {index + 1}/{players.length}
            </span>
            <div className="flex-1 h-2 bg-white/5 border border-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.5)] transition-all duration-300"
                style={{ width: `${auctionProgressPct}%` }}
              />
            </div>
            <span className="text-[10px] font-bold text-amber-300 tabular-nums">
              {auctionProgressPct}%
            </span>
          </div>
        </div>

        {/* Main 3-Column Auction Room Layout */}
        <div className="max-w-[1400px] mx-auto flex gap-3">
          {/* Scout sidebar */}
          <div
            className={`w-[230px] flex-col overflow-hidden rounded-2xl hidden lg:flex liquid-glass-card border border-white/10 shadow-2xl ${mobileTab === "scout"
              ? "!flex fixed inset-0 z-40 w-full h-full rounded-none border-0 pb-20 bg-[#07090e]/95 backdrop-blur-2xl"
              : ""
              }`}
            style={{
              height: mobileTab === "scout" ? "100dvh" : "79vh",
              padding: "16px",
            }}
          >
            <button
              className="lg:hidden flex items-center gap-1 text-zinc-300 text-xs font-bold uppercase mb-4 self-start liquid-glass-interactive px-3 py-1.5 rounded-lg border border-white/10"
              onClick={() => setMobileTab("auction")}
            >
              <ChevronLeft className="w-4 h-4 text-amber-400" /> Back to Auction
            </button>

            <div className="relative mb-2.5">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Search players..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-amber-400/50 focus:bg-white/10 transition text-zinc-100 placeholder-zinc-500 shadow-inner"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "favorites", label: "★ Star" },
                  { id: "overseas", label: "✈ OS" },
                  { id: "batsman", label: "Bat" },
                  { id: "keeper", label: "WK" },
                  { id: "allrounder", label: "All" },
                  { id: "bowler", label: "Bowl" },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => setScoutFilter(id)}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider whitespace-nowrap transition-all border cursor-pointer ${scoutFilter === id
                    ? "bg-amber-400 text-black border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.35)]"
                    : "bg-white/5 text-zinc-300 hover:bg-white/10 hover:text-white border-white/10"
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden space-y-3">
              {Object.entries(filteredPool).map(
                ([role, list]) =>
                  list.length > 0 && (
                    <div key={role}>
                      <h3 className="text-[10px] text-amber-300 font-bold uppercase tracking-wider mb-1.5 bg-amber-400/10 border border-amber-400/20 px-2 py-0.5 rounded-md">
                        {role} ({list.length})
                      </h3>
                      <div className="space-y-1">
                        {list.map((p: any, i: number) => {
                          const boughtTeam = teams.find((t) =>
                            t.squad.some((s: any) => s.name === p.name)
                          );
                          const isPlayerSold = !!boughtTeam;
                          const soldPrice = boughtTeam?.squad.find(
                            (s: any) => s.name === p.name
                          )?.price;
                          const isFav = favorites.includes(p.name);
                          return (
                            <div
                              key={i}
                              className={`flex items-center justify-between py-1.5 px-2 rounded-lg border transition-all ${isPlayerSold
                                ? "bg-white/[0.02] border-white/5 opacity-40"
                                : "liquid-glass-interactive border-white/5 text-zinc-200 hover:text-white"
                                }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                {p.overseas && (
                                  <Plane className="w-3 h-3 text-sky-400 shrink-0" />
                                )}
                                <span className="text-[11px] font-medium truncate">
                                  {p.name}
                                </span>
                              </div>
                              {isPlayerSold ? (
                                <span className="text-[10px] font-mono font-bold text-rose-400 flex-shrink-0 ml-1">
                                  ₹{soldPrice}Cr
                                </span>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono font-bold text-amber-300">
                                    ★{p.rating}
                                  </span>
                                  <button
                                    onClick={() => toggleFavorite(p.name)}
                                    className="cursor-pointer text-zinc-500 hover:text-amber-400 transition"
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 ${isFav
                                        ? "text-amber-400 fill-amber-400 filter drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]"
                                        : "text-zinc-500 hover:text-amber-300"
                                        }`}
                                    />
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )
              )}
            </div>
          </div>

          {/* Center Stage: Auction Arena or End-Game Franchise Report */}
          <div
            className={`flex-1 flex-col items-center justify-center gap-3 hidden lg:flex ${mobileTab === "auction" ? "!flex" : ""
              }`}
          >
            {auctionEnded ? (
              /* Post-Auction Franchise Report Card */
              <div className="liquid-glass-card liquid-shimmer w-full max-w-2xl p-6 sm:p-8 rounded-3xl text-center space-y-6 overflow-y-auto max-h-[85vh] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border border-white/15 shadow-2xl relative">
                {/* Header Banner */}
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-14 h-14 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center p-2 shadow-[0_0_20px_rgba(251,191,36,0.3)]">
                      <Trophy className="w-7 h-7 text-amber-300" />
                    </div>
                    <div>
                      <h1 className="text-2xl font-black text-white uppercase tracking-tight">
                        Mega Auction Concluded
                      </h1>
                      <p className="text-xs text-zinc-400 font-medium">
                        {selectedTeam} • Franchise Blueprint Evaluation
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                      Squad Rating
                    </span>
                    <span className="text-4xl font-black text-amber-300 font-mono tabular-nums drop-shadow-[0_0_12px_rgba(251,191,36,0.4)]">
                      {squadEvaluation.grade}
                    </span>
                  </div>
                </div>

                {/* Big Launch Tournament Action Button */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-400/20 via-amber-300/10 to-amber-500/20 border border-amber-400/30 text-left flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[0_0_30px_rgba(251,191,36,0.15)]">
                  <div>
                    <h3 className="text-base font-black text-white uppercase tracking-wide">
                      Take Your Squad to the 2026 Season!
                    </h3>
                    <p className="text-xs text-zinc-300 font-normal mt-0.5">
                      Compete across 14 league matches, climb the Points Table, and lift the Championship Trophy.
                    </p>
                  </div>
                  <button
                    onClick={startTournamentMode}
                    className="btn-primary w-full sm:w-auto px-6 py-3.5 rounded-xl text-black font-black text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(251,191,36,0.5)] shrink-0 flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <Play className="w-4 h-4 fill-current text-black" /> Launch Tournament
                  </button>
                </div>

                {/* Squad Validation Badge */}
                {!isSquadValid ? (
                  <div className="bg-rose-500/15 border border-rose-500/30 p-3 rounded-xl text-rose-300 text-xs font-semibold flex items-center justify-center gap-2">
                    <span>⚠️</span>
                    <span>
                      Squad Incomplete: Required (5 Bat, 2 WK, 4 All, 4 Bowl).
                      Current: {userCounts.Batsman}B, {userCounts.Wicketkeeper}WK,{" "}
                      {userCounts["All-rounder"]}A, {userCounts.Bowler}B
                    </span>
                  </div>
                ) : (
                  <div className="bg-emerald-500/15 border border-emerald-500/30 p-3 rounded-xl text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>
                      Championship Compliant Squad: 15 Players Locked & Loaded!
                    </span>
                  </div>
                )}

                {/* Stat Highlights Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3.5 rounded-xl liquid-glass-card border border-white/10 text-left">
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-0.5">
                      Purse Left
                    </span>
                    <span className="text-xl font-mono font-black text-emerald-400 tabular-nums leading-none">
                      ₹{userTeam?.purse} Cr
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl liquid-glass-card border border-white/10 text-left">
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-0.5">
                      Avg Rating
                    </span>
                    <span className="text-xl font-mono font-black text-amber-300 tabular-nums leading-none">
                      ★ {squadEvaluation.avgRating}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl liquid-glass-card border border-white/10 text-left">
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-0.5">
                      Top Steal
                    </span>
                    <span className="text-xs font-bold text-zinc-200 truncate block">
                      {squadEvaluation.bestBuy?.name || "None"}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-mono font-bold">
                      ₹{squadEvaluation.bestBuy?.price} Cr
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl liquid-glass-card border border-white/10 text-left">
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-0.5">
                      Marquee Buy
                    </span>
                    <span className="text-xs font-bold text-zinc-200 truncate block">
                      {squadEvaluation.marqueeBuy?.name || "None"}
                    </span>
                    <span className="text-[10px] text-rose-400 font-mono font-bold">
                      ₹{squadEvaluation.marqueeBuy?.price} Cr
                    </span>
                  </div>
                </div>

                {/* 2D Playing XI Pitch Visualizer */}
                <PitchVisualizer
                  squad={userTeam?.squad || []}
                  teamName={selectedTeam || ""}
                  teamColor={activeColor}
                />

                {/* Action Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowTeamsModal(true)}
                    className="liquid-glass-interactive flex-1 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider text-zinc-200 hover:text-white cursor-pointer transition-colors"
                  >
                    View All 10 Teams
                  </button>
                  <button
                    onClick={() => setShowProfileModal(true)}
                    className="liquid-glass-interactive flex-1 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider text-zinc-200 hover:text-white cursor-pointer transition-colors"
                  >
                    Career History
                  </button>
                  <button
                    onClick={() => window.location.reload()}
                    className="btn-primary flex-1 text-black py-3.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(251,191,36,0.35)] flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <RotateCcw className="w-4 h-4" /> New Auction
                  </button>
                </div>
              </div>
            ) : (
              /* Live Auction Deck & Trading Card */
              <>
                {/* Bidding War Banner */}
                {biddingWar && (
                  <div className="w-full max-w-lg rounded-2xl bg-gradient-to-r from-rose-500/20 via-amber-500/20 to-rose-500/20 border border-rose-500/40 p-2.5 shadow-[0_0_25px_rgba(244,63,94,0.3)] backdrop-blur-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame className="w-5 h-5 text-rose-400 animate-bounce" />
                        <span className="text-xs font-bold uppercase tracking-wider text-rose-200">
                          Bidding War: {biddingWar.team1} vs {biddingWar.team2}
                        </span>
                      </div>
                      <span className="text-[10px] font-black text-rose-300 bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 rounded-full uppercase tracking-wider">
                        HIGH STAKES
                      </span>
                    </div>
                  </div>
                )}

                {/* Liquid Glass Player Podium Card */}
                <div
                  className="liquid-glass-card liquid-glass-glow liquid-shimmer w-full max-w-lg rounded-3xl p-6 sm:p-8 text-center border border-white/15 relative shadow-2xl backdrop-blur-2xl"
                >
                  {/* Top Bar inside Card */}
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className="text-xs uppercase font-bold tracking-wider px-3 py-1 rounded-full border border-amber-400/30 bg-amber-400/15 text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.2)]"
                    >
                      {player?.role}
                    </div>

                    <div className="flex items-center gap-2">
                      {player?.overseas && (
                        <span className="bg-sky-500/15 text-sky-300 border border-sky-400/30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-[0_0_10px_rgba(56,189,248,0.2)] flex items-center gap-1">
                          <Plane className="w-3 h-3" /> Overseas
                        </span>
                      )}
                      <button
                        onClick={() => player && toggleFavorite(player.name)}
                        className="p-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 active:scale-95 cursor-pointer transition text-zinc-400 hover:text-amber-400"
                      >
                        <Star
                          className={`w-4 h-4 ${isFavoriteActive
                            ? "text-amber-400 fill-amber-400 filter drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"
                            : "text-zinc-500 hover:text-amber-300"
                            }`}
                        />
                      </button>
                    </div>
                  </div>

                  <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-tight mb-2 uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
                    {player?.name}
                  </h1>

                  <div className="flex items-center justify-center gap-2 flex-wrap mb-5">
                    <span className="bg-amber-400/15 border border-amber-400/30 px-3 py-1 rounded-full text-xs text-amber-300 font-bold shadow-[0_0_12px_rgba(251,191,36,0.15)]">
                      ⭐ {player?.rating} Rating
                    </span>
                    <span className="bg-white/5 border border-white/10 px-3 py-1 rounded-full text-xs text-zinc-300 font-medium">
                      {player?.style}
                    </span>
                    <span className="bg-white/5 border border-white/10 px-3 py-1 rounded-full text-xs text-zinc-300 font-bold uppercase tracking-wider">
                      {player?.country}
                    </span>
                  </div>

                  {/* Rating Meter Bar */}
                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                        Player Overall Rating
                      </span>
                      <span className="text-xs font-mono font-bold tabular-nums text-zinc-200">
                        {player?.rating} / 99
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-white/5 border border-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${player?.rating ?? 0}%`,
                          backgroundColor: ratingBarColor,
                          boxShadow: `0 0 12px ${ratingBarColor}`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent mb-4" />

                  {/* Valuation Display */}
                  <div className="flex items-center justify-between px-2 mb-1">
                    <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
                      Base: ₹{player?.base} Cr
                    </span>
                    <span className="text-xs text-emerald-300 font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.2)]">
                      Current Valuation
                    </span>
                  </div>

                  <div className="text-5xl sm:text-6xl font-black font-mono text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-200 to-yellow-400 tabular-nums leading-none mb-4 my-2 drop-shadow-[0_0_25px_rgba(251,191,36,0.45)]">
                    ₹{bid} Cr
                  </div>

                  {/* Current Leader Pill */}
                  <div
                    className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl mb-5 border border-white/10 shadow-lg transition-all"
                    style={{
                      background: currentBidder
                        ? "linear-gradient(135deg, rgba(251,191,36,0.15) 0%, rgba(245,158,11,0.05) 100%)"
                        : "rgba(255,255,255,0.03)",
                    }}
                  >
                    {currentBidder && (
                      <img
                        src={teamLogos[currentBidder]}
                        className="w-7 h-7 object-contain border border-white/20 bg-black/40 rounded-lg p-0.5"
                        alt=""
                      />
                    )}
                    <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-zinc-100">
                      {currentBidder
                        ? `${currentBidder} holds the bid`
                        : "Awaiting opening paddle…"}
                    </span>
                  </div>

                  {/* Multi-Tier Interactive Bidding Controls */}
                  <div className="space-y-2">
                    {/* Primary Paddle Button */}
                    <button
                      onClick={() => increaseBid()}
                      disabled={currentBidder === userTeam?.name || sold}
                      className={`w-full py-4 rounded-xl font-black text-sm uppercase tracking-wider transition-all border flex items-center justify-center gap-2 ${
                        currentBidder === userTeam?.name
                          ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300 cursor-not-allowed shadow-[0_0_20px_rgba(52,211,153,0.2)]"
                          : "btn-primary text-black cursor-pointer shadow-[0_0_25px_rgba(251,191,36,0.45)]"
                      }`}
                    >
                      {currentBidder === userTeam?.name ? (
                        <>
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" /> You're Winning
                        </>
                      ) : (
                        <>
                          <Zap className="w-5 h-5 text-black fill-current" />
                          <span>
                            Raise Bid (₹
                            {(
                              bid + (bid >= 20 ? 1 : bid >= 10 ? 0.5 : 0.25)
                            ).toFixed(2)}{" "}
                            Cr)
                          </span>
                        </>
                      )}
                    </button>

                    {/* Secondary Tactical Jump Bid Options & Skip Button */}
                    {!sold && (
                      <div className="flex gap-1.5 pt-1">
                        {currentBidder !== userTeam?.name && (
                          <>
                            <button
                              onClick={() => increaseBid(0.5)}
                              className="liquid-glass-interactive flex-1 py-2.5 rounded-xl border border-white/10 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer transition-colors"
                              title="Jump by ₹50 Lakhs"
                            >
                              +₹50L
                            </button>
                            <button
                              onClick={() => increaseBid(1.0)}
                              className="liquid-glass-interactive flex-1 py-2.5 rounded-xl border border-white/10 text-xs font-bold text-zinc-200 hover:text-white cursor-pointer transition-colors"
                              title="Jump by ₹1.00 Crore"
                            >
                              +₹1.0Cr
                            </button>
                            <button
                              onClick={() => increaseBid(2.0)}
                              className="liquid-glass-interactive flex-1 py-2.5 rounded-xl border border-amber-400/30 bg-amber-400/10 text-xs font-bold text-amber-300 hover:bg-amber-400/20 cursor-pointer transition-colors"
                              title="Power Jump by ₹2.00 Crore"
                            >
                              +₹2.0Cr
                            </button>
                          </>
                        )}
                        <button
                          onClick={skipPlayer}
                          className="flex-1 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-xs font-bold text-rose-300 hover:text-rose-200 flex items-center justify-center gap-1 transition-all cursor-pointer backdrop-blur-md"
                          title="Skip player"
                        >
                          Skip ⏭️
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Commentary Feed */}
                <div
                  className="liquid-glass-card w-full max-w-lg rounded-2xl p-4 text-left border border-white/10"
                  style={{ height: "116px" }}
                >
                  <div className="flex items-center justify-between mb-2 border-b border-white/10 pb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-300">
                        Live Auction Feed
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                      Season 2026
                    </span>
                  </div>
                  <div className="space-y-1 overflow-y-auto h-[65px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {commentary.map((line, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2 ${idx === 0 ? "text-amber-300 font-bold" : "text-zinc-400 font-normal opacity-60"
                          }`}
                      >
                        <span className="text-xs mt-0.5 flex-shrink-0 text-amber-400">
                          {idx === 0 ? "▶" : "•"}
                        </span>
                        <p className="leading-tight flex-1 text-xs">
                          {line}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Column: User Squad & Blueprint Tracker */}
          <div
            className={`w-[230px] overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-2xl hidden lg:block liquid-glass-card border border-white/10 shadow-2xl ${mobileTab === "squad"
              ? "!block fixed inset-0 z-40 w-full rounded-none border-0 pb-20 overflow-y-auto bg-[#07090e]/95 backdrop-blur-2xl"
              : ""
              }`}
            style={{
              height: mobileTab === "squad" ? "100dvh" : "79vh",
              padding: "16px",
            }}
          >
            <button
              className="lg:hidden flex items-center gap-1 text-zinc-300 text-xs font-bold uppercase mb-4 liquid-glass-interactive px-3 py-1.5 rounded-lg border border-white/10"
              onClick={() => setMobileTab("auction")}
            >
              <ChevronLeft className="w-4 h-4 text-amber-400" /> Back to Auction
            </button>

            <div className="flex items-center gap-2.5 p-2.5 rounded-xl liquid-glass-card border border-white/10 mb-3 bg-white/[0.03]">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center overflow-hidden bg-black/40 border border-white/10 flex-shrink-0">
                {userTeam?.name && (
                  <img
                    src={teamLogos[userTeam.name]}
                    className="w-7 h-7 object-contain"
                    alt="team"
                  />
                )}
              </div>
              <div className="min-w-0 text-left">
                <p className="text-xs font-bold text-white truncate uppercase">
                  {playerName || "Team Director"}
                </p>
                <p className="text-[10px] text-amber-300 font-medium truncate">
                  {userTeam?.name}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 mb-3 shadow-[0_0_15px_rgba(52,211,153,0.15)]">
              <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
                Purse left
              </span>
              <span className="text-lg font-black font-mono text-emerald-400 leading-none">
                ₹{userTeam?.purse} Cr
              </span>
            </div>

            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
              <div className="flex items-center gap-1.5">
                {userTeam?.name && (
                  <img
                    src={teamLogos[userTeam.name]}
                    className="w-4 h-4 object-contain"
                    alt=""
                  />
                )}
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                  Squad {userTeam?.squad.length || 0}/15
                </span>
              </div>
              <span className="text-[10px] font-bold text-sky-300 bg-sky-500/15 border border-sky-400/30 px-1.5 py-0.5 rounded-full">
                ✈ {userTeam?.squad.filter((p: any) => p.overseas).length || 0}/4
              </span>
            </div>

            <div className="space-y-1">
              {userTeam?.squad.map((p: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-1.5 px-2 rounded-lg liquid-glass-interactive border border-white/5 text-zinc-200 hover:text-white"
                >
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 shadow-[0_0_6px_currentColor] ${p.role === "Batsman"
                        ? "bg-sky-400 text-sky-400"
                        : p.role === "Bowler"
                          ? "bg-rose-400 text-rose-400"
                          : p.role === "All-rounder"
                            ? "bg-emerald-400 text-emerald-400"
                            : "bg-amber-400 text-amber-400"
                        }`}
                    />
                    <span className="text-[11px] truncate font-medium">
                      {p.name}
                    </span>
                    {p.overseas && (
                      <Plane className="w-3 h-3 text-sky-400 shrink-0" />
                    )}
                  </div>
                  <span className="text-[11px] font-bold font-mono text-amber-300 tabular-nums shrink-0 ml-1">
                    ₹{p.price}Cr
                  </span>
                </div>
              ))}

              {userTeam?.squad.length === 0 && (
                <p className="text-center text-zinc-500 py-8 text-xs font-medium uppercase italic">
                  No players signed yet. Raise your paddle!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <div className="fixed bottom-0 left-0 right-0 z-30 lg:hidden liquid-glass-dock border-t border-white/10 backdrop-blur-2xl">
          <div className="flex">
            {(
              [
                { id: "scout", label: "Scout", icon: Search },
                { id: "auction", label: "Auction", icon: Zap },
                { id: "squad", label: "My Squad", icon: ShieldCheck },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setMobileTab(id)}
                className={`flex-1 flex flex-col items-center gap-1 py-3 text-[10px] font-bold uppercase tracking-wider transition-all ${mobileTab === id ? "text-amber-300 bg-amber-400/15 border-t-2 border-amber-400" : "text-zinc-400 hover:text-zinc-200"
                  }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Footer */}
        <footer className="max-w-[1400px] mx-auto mt-8 px-2 hidden lg:block relative z-10">
          <div className="pt-5 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex flex-col items-center md:items-start">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span className="text-white font-bold text-sm uppercase tracking-wider">
                  AuctionArena<span className="text-amber-400">.</span> 2026
                </span>
              </div>
              <p className="text-zinc-500 text-xs font-normal">
                Crafted by <span className="text-zinc-300 font-bold">Laksh Dave</span>
              </p>
            </div>
            <div className="flex items-center gap-6 text-xs font-bold uppercase tracking-wider">
              <a
                href="https://github.com/Laksh63dave"
                target="_blank"
                rel="noreferrer"
                className="text-zinc-400 hover:text-amber-400 transition"
              >
                Github
              </a>
              <a
                href="https://www.instagram.com/lakshhh_63/"
                target="_blank"
                rel="noreferrer"
                className="text-zinc-400 hover:text-amber-400 transition"
              >
                Instagram
              </a>
              <a
                href="https://www.linkedin.com/in/laksh63dave"
                target="_blank"
                rel="noreferrer"
                className="text-zinc-400 hover:text-amber-400 transition"
              >
                LinkedIn
              </a>
            </div>
            <div className="text-xs text-zinc-500 font-medium">
              © 2026 Laksh Dave. All rights reserved.
            </div>
          </div>
        </footer>
      </div>

      {/* Sold / Unsold Hammer Presentation Modal */}
      {sold && soldPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
          <div className="liquid-glass-card liquid-shimmer border border-white/20 px-8 sm:px-12 py-10 rounded-3xl text-center w-full max-w-sm shadow-[0_25px_60px_rgba(0,0,0,0.9),0_0_50px_rgba(251,191,36,0.25)] relative overflow-hidden backdrop-blur-2xl">
            <p className="text-[10px] font-bold text-amber-300 mb-4 uppercase tracking-widest bg-amber-400/15 border border-amber-400/30 inline-block px-3 py-1 rounded-full shadow-[0_0_12px_rgba(251,191,36,0.2)]">
              {soldPlayer.price === "UNSOLD" ? "hammer down." : "sold to."}
            </p>
            {currentBidder && soldPlayer.price !== "UNSOLD" && (
              <img
                src={teamLogos[currentBidder]}
                className="w-16 h-16 mx-auto mb-4 object-contain border border-white/20 rounded-2xl p-2 bg-black/40 shadow-xl"
                alt=""
              />
            )}
            <p className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-1 uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
              {soldPlayer.name}
            </p>
            <p className="text-xs text-zinc-400 mb-5 font-bold uppercase tracking-wider">
              {currentBidder || "No Bids Placed"}
            </p>
            <div
              className={`text-4xl sm:text-5xl font-mono font-black leading-none tabular-nums p-4 rounded-2xl border ${soldPlayer.price === "UNSOLD"
                ? "bg-rose-500/20 border-rose-500/40 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.3)]"
                : "bg-emerald-500/20 border-emerald-400/40 text-emerald-300 shadow-[0_0_25px_rgba(52,211,153,0.35)]"
                }`}
            >
              {soldPlayer.price === "UNSOLD"
                ? "❌ UNSOLD"
                : `₹${soldPlayer.price} Cr`}
            </div>
          </div>
        </div>
      )}

      {/* Set Change Intro Modal */}
      {showSetIntro && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md px-4">
          <div className="liquid-glass-card liquid-shimmer border border-amber-400/30 p-8 sm:p-12 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.9),0_0_50px_rgba(251,191,36,0.25)] text-center max-w-lg w-full relative overflow-hidden backdrop-blur-2xl">
            <div className="flex justify-center mb-6">
              <div className="p-5 rounded-2xl bg-amber-400/20 border border-amber-400/40 shadow-[0_0_25px_rgba(251,191,36,0.3)]">
                <Zap className="w-12 h-12 text-amber-300 fill-current" />
              </div>
            </div>
            <h2 className="text-amber-300 text-xs font-bold uppercase tracking-widest mb-2 bg-amber-400/15 border border-amber-400/30 inline-block px-3 py-1 rounded-full">
              Set Complete
            </h2>
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight mb-4 uppercase leading-none">
              UP NEXT: <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.4)]">{currentSet}s</span>
            </h1>
            <p className="text-zinc-300 text-sm font-normal">
              Specialist round beginning. Recalibrate your budget...
            </p>
          </div>
        </div>
      )}

      {/* Unsold Players Modal */}
      {showUnsoldModal && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md px-4 pb-4 sm:pb-0"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUnsoldModal(false);
          }}
        >
          <div
            className="liquid-glass-card border border-white/15 shadow-2xl w-full max-w-md rounded-2xl overflow-hidden flex flex-col backdrop-blur-2xl"
            style={{ maxHeight: "75vh" }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.03]">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Unsold Players ({unsoldPlayers.length})
              </h2>
              <button
                onClick={() => setShowUnsoldModal(false)}
                className="w-8 h-8 rounded-lg liquid-glass-interactive flex items-center justify-center text-zinc-400 hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="overflow-y-auto flex-1 px-6 py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden space-y-2">
              {unsoldPlayers.length > 0 ? (
                unsoldPlayers.map((p, i) => (
                  <div
                    key={i}
                    className="p-3 liquid-glass-card border border-white/10 rounded-xl flex justify-between items-center bg-white/[0.02]"
                  >
                    <span className="text-xs font-semibold text-zinc-200">
                      {p.name}
                    </span>
                    <span className="text-[10px] font-bold text-zinc-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full uppercase">
                      {p.role} • {p.country}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center text-zinc-500 py-10 text-xs font-medium uppercase italic">
                  No players unsold yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Teams Breakdown Modal */}
      {showTeamsModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md px-4 pb-4 sm:pb-0"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowTeamsModal(false);
          }}
        >
          <div
            className="liquid-glass-card border border-white/15 shadow-2xl w-full max-w-md rounded-2xl overflow-hidden flex flex-col backdrop-blur-2xl"
            style={{ maxHeight: "75vh" }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.03]">
              {viewingTeam ? (
                <button
                  onClick={() => setViewingTeam(null)}
                  className="flex items-center gap-1 text-zinc-300 liquid-glass-interactive px-2.5 py-1 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 text-amber-400" /> Back
                </button>
              ) : (
                <div className="w-16" />
              )}
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                {viewingTeam ? "Squad Details" : "All Franchises"}
              </h2>
              <button
                onClick={() => setShowTeamsModal(false)}
                className="w-8 h-8 rounded-lg liquid-glass-interactive flex items-center justify-center text-zinc-400 hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="overflow-y-auto flex-1 px-6 py-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {!viewingTeam ? (
                <div className="space-y-2">
                  {teams
                    .sort((a, b) => b.purse - a.purse)
                    .map((team, i) => (
                      <div
                        key={i}
                        onClick={() => setViewingTeam(team)}
                        className="flex items-center justify-between gap-4 liquid-glass-interactive p-3 rounded-xl border border-white/10 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={teamLogos[team.name]}
                            className="w-8 h-8 object-contain border border-white/10 bg-black/40 rounded-lg p-0.5"
                            alt=""
                          />
                          <div>
                            <span
                              className={`text-xs font-bold block uppercase ${team.isUser ? "text-amber-300" : "text-white"
                                }`}
                            >
                              {team.name}
                            </span>
                            <span className="text-[10px] text-zinc-400 font-medium">
                              {team.squad.length}/15 players
                            </span>
                          </div>
                        </div>
                        <span className="text-emerald-400 font-mono font-bold text-base tabular-nums leading-none bg-emerald-500/15 border border-emerald-400/30 px-2 py-1 rounded-lg shadow-[0_0_10px_rgba(52,211,153,0.15)]">
                          ₹{team.purse} Cr
                        </span>
                      </div>
                    ))}
                </div>
              ) : (
                <div>
                  <div className="flex flex-col items-center py-4 mb-4 liquid-glass-card rounded-xl border border-white/10 bg-white/[0.02]">
                    <img
                      src={teamLogos[viewingTeam.name]}
                      className="w-12 h-12 object-contain mb-2 border border-white/20 bg-black/40 rounded-xl p-1"
                      alt=""
                    />
                    <h3 className="text-base font-black text-white uppercase">
                      {viewingTeam.name}
                    </h3>
                    <p className="text-emerald-400 font-mono font-bold text-base leading-none mt-1">
                      ₹{viewingTeam.purse} Cr remaining ({viewingTeam.squad.length}/15)
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {viewingTeam.squad.length > 0 ? (
                      viewingTeam.squad.map((p: any, idx: number) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center liquid-glass-card px-3.5 py-2.5 rounded-xl border border-white/5 bg-white/[0.02]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-zinc-200 font-medium">
                              {p.name}
                            </span>
                            <span className="text-[9px] text-zinc-400 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-full uppercase font-bold">
                              {p.role}
                            </span>
                          </div>
                          <span className="text-amber-300 font-mono font-bold text-sm tabular-nums leading-none">
                            ₹{p.price} Cr
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-zinc-500 py-8 text-xs font-medium uppercase italic">
                        No players bought yet.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Blueprint / Requirements Modal */}
      {showReq && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md px-4 pb-4 sm:pb-0"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowReq(false);
          }}
        >
          <div className="liquid-glass-card border border-white/15 shadow-2xl w-full max-w-sm rounded-2xl overflow-hidden backdrop-blur-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.03]">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Squad Blueprint (Min 15)
              </h2>
              <button
                onClick={() => setShowReq(false)}
                className="w-8 h-8 rounded-lg liquid-glass-interactive flex items-center justify-center text-zinc-400 hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="px-6 py-4 space-y-2.5">
              {[
                { label: "Batsmen", count: userCounts.Batsman, target: 5 },
                { label: "Bowlers", count: userCounts.Bowler, target: 4 },
                {
                  label: "All-rounders",
                  count: userCounts["All-rounder"],
                  target: 4,
                },
                {
                  label: "Wicketkeepers",
                  count: userCounts.Wicketkeeper,
                  target: 2,
                },
              ].map((item, idx) => {
                const met = item.count >= item.target;
                return (
                  <div
                    key={idx}
                    className={`flex justify-between items-center px-4 py-3 rounded-xl border transition-all ${met
                      ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                      : "liquid-glass-card border-white/10 text-zinc-200"
                      }`}
                  >
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-xl font-mono font-black tabular-nums leading-none ${met ? "text-emerald-300" : "text-white"}`}>
                        {item.count}
                      </span>
                      <span className="text-xs text-zinc-500 font-bold">
                        / {item.target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showProfileModal && (
        <ProfileModal
          onClose={() => setShowProfileModal(false)}
          onResume={resumeSession}
        />
      )}
    </>
  );
}