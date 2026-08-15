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
  Filter,
  ArrowUpRight,
  TrendingUp,
  Play,
  Home as HomeIcon,
} from "lucide-react";
import playersData from "@/players";
import { useAuth, seededShuffle, type GameSession } from "@/useAuth";
import AuthScreen from "./AuthScreen";
import ProfileModal from "./ProfileModal";
import { GlowingCards, GlowingCard } from "@/components/lightswind/glowing-cards";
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
  OFFICIAL_2026_SQUADS,
  PEAK_ERA_METADATA,
} from "@/lib/official2026Squads";
import {
  saveCompletedTournament,
  buildTournamentHistoryRecord,
} from "@/lib/tournamentHistory";

const fontStyle = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Helvetica Neue", sans-serif',
  WebkitFontSmoothing: "antialiased" as const,
  letterSpacing: "-0.02em",
};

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

const franchiseThemes: Record<string, { primary: string; secondary: string; glow: string; darkBg: string; lightBg: string }> = {
  "Rajasthan Royals": { primary: "#dd0c83", secondary: "#f59e0b", glow: "rgba(221, 12, 131, 0.25)", darkBg: "from-slate-950 via-pink-950/20 to-slate-950", lightBg: "from-slate-100 via-pink-50/50 to-emerald-50/30" },
  "Mumbai Indians": { primary: "#004BA0", secondary: "#f59e0b", glow: "rgba(0, 75, 160, 0.25)", darkBg: "from-slate-950 via-blue-950/30 to-slate-950", lightBg: "from-slate-100 via-blue-50/50 to-emerald-50/30" },
  "Chennai Super Kings": { primary: "#ffd000", secondary: "#ea580c", glow: "rgba(255, 208, 0, 0.25)", darkBg: "from-slate-950 via-amber-950/25 to-slate-950", lightBg: "from-slate-100 via-amber-50/50 to-emerald-50/30" },
  "Royal Challengers Bangalore": { primary: "#ff0000", secondary: "#d97706", glow: "rgba(255, 0, 0, 0.25)", darkBg: "from-slate-950 via-red-950/25 to-slate-950", lightBg: "from-slate-100 via-red-50/40 to-emerald-50/30" },
  "Kolkata Knight Riders": { primary: "#4b1d7d", secondary: "#fbbf24", glow: "rgba(75, 29, 125, 0.25)", darkBg: "from-slate-950 via-purple-950/30 to-slate-950", lightBg: "from-slate-100 via-purple-50/50 to-emerald-50/30" },
  "Sunrisers Hyderabad": { primary: "#eb5d1b", secondary: "#f59e0b", glow: "rgba(235, 93, 27, 0.25)", darkBg: "from-slate-950 via-orange-950/30 to-slate-950", lightBg: "from-slate-100 via-orange-50/50 to-emerald-50/30" },
  "Delhi Capitals": { primary: "#05a3ff", secondary: "#dc2626", glow: "rgba(5, 163, 255, 0.25)", darkBg: "from-slate-950 via-sky-950/30 to-slate-950", lightBg: "from-slate-100 via-sky-50/50 to-emerald-50/30" },
  "Punjab Kings": { primary: "#ed1b1b", secondary: "#94a3b8", glow: "rgba(237, 27, 27, 0.25)", darkBg: "from-slate-950 via-rose-950/30 to-slate-950", lightBg: "from-slate-100 via-rose-50/40 to-emerald-50/30" },
  "Gujarat Titans": { primary: "#0c2140", secondary: "#38bdf8", glow: "rgba(12, 33, 64, 0.3)", darkBg: "from-slate-950 via-cyan-950/30 to-slate-950", lightBg: "from-slate-100 via-cyan-50/40 to-emerald-50/30" },
  "Lucknow Super Giants": { primary: "#cb165e", secondary: "#06b6d4", glow: "rgba(203, 22, 94, 0.25)", darkBg: "from-slate-950 via-pink-950/25 to-slate-950", lightBg: "from-slate-100 via-teal-50/40 to-emerald-50/30" },
};


const CircularTimerSm = ({
  timer,
  maxTime = 10,
}: {
  timer: number;
  maxTime?: number;
}) => {
  const size = 44;
  const strokeWidth = 3.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = timer / maxTime;
  const strokeDashoffset = circumference * (1 - progress);
  const isDanger = timer <= 3;

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(0,0,0,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isDanger ? "#ef4444" : "#f59e0b"}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{
            transition: "stroke-dashoffset 1s linear, stroke 0.3s ease",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`text-[11px] font-bold tabular-nums leading-none ${isDanger ? "text-red-500 animate-pulse" : "text-gray-800"
            }`}
        >
          {timer}
        </span>
        <span className="text-[6px] font-semibold text-gray-400 uppercase leading-none mt-0.5">
          sec
        </span>
      </div>
    </div>
  );
};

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

    // Dynamic AI Bidding interest based on player caliber
    let chance = 0.08;
    if (player.rating >= 95) chance = 0.70;
    else if (player.rating >= 91) chance = 0.50;
    else if (player.rating >= 87) chance = 0.32;
    else if (player.rating >= 83) chance = 0.16;
    else chance = 0.06;

    // Expensive base price penalty for lower-rated players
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
      chance *= 0.3; // saturated role, unlikely to bid
    }

    if (bid >= maxLimit) return;
    if (Math.random() < 0.2) return;

    const delay = timer <= 3 ? Math.random() * 400 : 650 + Math.random() * 750;
    const timeout = setTimeout(() => {
      const willBid = Math.random() < chance;
      if (willBid && ai.purse >= increment) {
        const nextBidValue = +(bid + increment).toFixed(2);

        recentBiddersRef.current = [...recentBiddersRef.current.slice(-3), ai.name];
        if (
          recentBiddersRef.current.length >= 3 &&
          recentBiddersRef.current[0] !== recentBiddersRef.current[1] &&
          recentBiddersRef.current[1] !== recentBiddersRef.current[2]
        ) {
          setBiddingWar({
            team1: recentBiddersRef.current[1],
            team2: recentBiddersRef.current[2],
          });
        }

        let selectedPool = commentaryTemplates.standard;
        const isPanic = timer <= 3;
        const isEscalating = nextBidValue >= player.base * 2.5;
        const isDeepPurse = ai.purse > 65;

        if (isPanic) selectedPool = commentaryTemplates.snipe;
        else if (isDeepPurse && Math.random() < 0.4)
          selectedPool = commentaryTemplates.bullying;
        else if (isEscalating) selectedPool = commentaryTemplates.escalation;
        else if (!hasBid) selectedPool = commentaryTemplates.openers;

        logCommentary(
          parseTemplate(
            selectedPool[Math.floor(Math.random() * selectedPool.length)],
            {
              bidder: ai.name,
              player: player.name,
              bid: nextBidValue,
              timer: timer,
            }
          )
        );

        soundEngine.playBidSound(false);
        setBid(nextBidValue);
        setCurrentBidder(ai.name);
        setTimer(10);
        setHasBid(true);

        saveSnapshot({
          bidOverride: nextBidValue,
          bidderOverride: ai.name,
          timerOverride: 10,
        });
      }
    }, delay);
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [bid, index, timer, currentBidder, showSetIntro, auctionStarted, teams, players, gameMode]);

  const increaseBid = (customIncrement?: number) => {
    const myTeam = teams.find((t) => t.isUser);
    if (!myTeam || showSetIntro) return;
    if (currentBidder === myTeam.name) return;

    const currentPlayer = players[index];
    if (!canAddPlayer(myTeam, currentPlayer)) {
      soundEngine.playPopSound(300);
      if (myTeam.squad.length >= 15) {
        showToast("error", "Squad Full", "You have already signed 15 players!");
      } else {
        showToast(
          "error",
          "Overseas Limit",
          "Maximum 4 overseas players allowed per team."
        );
      }
      return;
    }

    let increment = customIncrement;
    if (!increment) {
      increment = 0.25;
      if (bid >= 10 && bid < 20) increment = 0.5;
      else if (bid >= 20) increment = 1;
    }

    if (myTeam.purse < increment) {
      soundEngine.playPopSound(300);
      showToast(
        "error",
        "Insufficient Purse",
        `You have ₹${myTeam.purse} Cr remaining. Cannot bid ₹${(bid + increment).toFixed(2)} Cr.`
      );
      return;
    }

    const nextBidValue = +(bid + increment).toFixed(2);

    let userTemplate =
      "{bidder} steps up to the challenge with a bold bid of ₹{bid} Cr!";
    if (timer <= 3)
      userTemplate =
        "LAST SECOND PADDLE! {bidder} strikes back at ₹{bid} Cr!";
    else if (increment >= 1.0)
      userTemplate =
        "POWER JUMP BID! {bidder} escalates to a whopping ₹{bid} Cr!";
    else if (nextBidValue >= currentPlayer.base * 2.5)
      userTemplate =
        "The {bidder} isn't backing down! Bid raised to ₹{bid} Cr!";

    logCommentary(
      parseTemplate(userTemplate, { bidder: myTeam.name, bid: nextBidValue })
    );

    soundEngine.playBidSound(true);
    setBid(nextBidValue);
    setCurrentBidder(myTeam.name);
    setTimer(10);
    setHasBid(true);

    recentBiddersRef.current = [...recentBiddersRef.current.slice(-3), myTeam.name];

    saveSnapshot({
      bidOverride: nextBidValue,
      bidderOverride: myTeam.name,
      timerOverride: 10,
    });
  };

  const passPlayer = () => {
    if (timer > 2) {
      soundEngine.playPopSound(450);
      setTimer(2);
      showToast("info", "Passed", "Fast-forwarding auction clock...");
    }
  };

  const roundToAuctionIncrement = (val: number): number => {
    // Standard IPL Auction increments: .00, .25, .50, .75
    const increment = val >= 20 ? 0.5 : 0.25;
    return +(Math.round(val / increment) * increment).toFixed(2);
  };

  const handleRoundProgression = (
    nextIndex: number,
    nextTeams: any[],
    currentUnsold: any[]
  ) => {
    if (nextIndex >= players.length) {
      // Check if we can run the Accelerated Unsold Round for second-chance picks
      if (!isAcceleratedRound && currentUnsold.length > 0) {
        setIsAcceleratedRound(true);
        const acceleratedPool = currentUnsold.map((p) => ({
          ...p,
          base: Math.max(0.5, roundToAuctionIncrement(p.base * 0.75)), // 25% discount on base price
        }));
        setPlayers(acceleratedPool);
        setIndex(0);
        setBid(acceleratedPool[0]?.base || 1);
        setSold(false);
        setSoldPlayer(null);
        setTimer(10);
        setHasBid(false);
        setCurrentBidder(null);
        setUnsoldPlayers([]);
        setCurrentSet("Accelerated Unsold");
        setShowSetIntro(true);

        soundEngine.playBlockbusterChime();
        showToast(
          "warning",
          "Accelerated Round!",
          `${acceleratedPool.length} unsold players return with discounted base prices!`
        );
        logCommentary(
          `ACCELERATED ROUND INITIATED! ${acceleratedPool.length} unsold players return to the podium for a second chance!`
        );

        setTimeout(() => {
          setShowSetIntro(false);
        }, 3500);

        saveSnapshot({
          teamsSnapshot: nextTeams,
          indexOverride: 0,
          unsoldOverride: [],
          bidOverride: acceleratedPool[0]?.base || 1,
        });
        return;
      }

      // All rounds completed
      setAuctionEnded(true);
      setSold(false);
      soundEngine.playSoldFanfare(true);
      fireTeamConfetti(["#ffd700", "#10b981", "#3b82f6", "#ef4444"]);
      saveSnapshot({
        teamsSnapshot: nextTeams,
        indexOverride: nextIndex,
        unsoldOverride: currentUnsold,
        statusOverride: "completed",
      });
      return;
    }

    const nextPlayer = players[nextIndex];
    const prevPlayer = players[index];

    if (nextPlayer.role !== prevPlayer.role) {
      setCurrentSet(nextPlayer.role);
      setShowSetIntro(true);
      setSold(false);
      setSoldPlayer(null);

      setTimeout(() => {
        setShowSetIntro(false);
        setIndex(nextIndex);
        setBid(nextPlayer.base || 2);
        setSold(false);
        setSoldPlayer(null);
        setTimer(10);
        setHasBid(false);
        setCurrentBidder(null);
        recentBiddersRef.current = [];
        logCommentary(
          `A brand new set is underway! Up next: ${nextPlayer.role} specialists.`
        );
      }, 3200);
    } else {
      setIndex(nextIndex);
      setBid(nextPlayer.base || 2);
      setSold(false);
      setSoldPlayer(null);
      setTimer(10);
      setHasBid(false);
      setCurrentBidder(null);
      recentBiddersRef.current = [];
    }
  };

  const skipPlayer = () => {
    const current = players[index];
    if (!current || sold || showSetIntro || auctionEnded) return;

    soundEngine.playPopSound(700);
    setBiddingWar(null);

    // Calculate realistic unsold probability
    const rating = current.rating || 80;
    let unsoldChance = 0.05;
    if (rating < 78) unsoldChance = 0.70;
    else if (rating < 82) unsoldChance = 0.48;
    else if (rating < 86) unsoldChance = 0.28;
    else if (rating < 90) unsoldChance = 0.12;

    if (current.base >= 2 && rating < 88) unsoldChance += 0.15;

    // Filter AI teams that can afford and fit this player
    const eligibleAIs = teams.filter(
      (t) => !t.isUser && canAddPlayer(t, current) && t.purse >= current.base
    );

    let winnerTeam: any = null;
    let finalPrice: number | "UNSOLD" = "UNSOLD";
    let nextTeamsSnapshot = teams;
    let nextUnsold = unsoldPlayers;

    const willGoUnsold = Math.random() < unsoldChance || eligibleAIs.length === 0;

    if (!willGoUnsold && eligibleAIs.length > 0) {
      // Evaluate realistic bids from eligible AI teams
      const evaluatedBidders = eligibleAIs
        .map((ai) => {
          let maxVal = current.base * 1.5;

          if (rating >= 95) {
            maxVal = current.base >= 10 ? 21 + Math.random() * 5 : 14 + Math.random() * 4;
          } else if (rating >= 92) {
            maxVal = current.base >= 8 ? 13 + Math.random() * 4 : 9 + Math.random() * 3;
          } else if (rating >= 88) {
            maxVal = 6.5 + Math.random() * 3;
          } else if (rating >= 85) {
            maxVal = 4 + Math.random() * 2.5;
          } else if (rating >= 80) {
            maxVal = current.base + 0.5 + Math.random() * 1.5;
          } else {
            maxVal = current.base + (Math.random() < 0.4 ? Math.random() * 0.75 : 0);
          }

          // Franchise tactical style modifiers
          if (ai.name === "Chennai Super Kings" && current.role === "All-rounder") maxVal += 2.5;
          if (ai.name === "Mumbai Indians" && (current.role === "Bowler" || rating >= 94)) maxVal += 3.0;
          if (ai.name === "Royal Challengers Bangalore" && current.role === "Batsman" && rating >= 93) maxVal += 3.0;
          if (ai.name === "Kolkata Knight Riders" && (current.country === "WEST INDIES" || current.style?.includes("Spin"))) maxVal += 2.0;

          // Purse and squad reservation constraints
          const slotsNeeded = 15 - ai.squad.length;
          const reservedPurse = Math.max(0, (slotsNeeded - 1) * 0.5);
          const maxSpendable = Math.max(current.base, ai.purse - reservedPurse);
          maxVal = Math.min(maxVal, maxSpendable, ai.purse);

          // Team role interest weighting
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
        // Sort by highest valuation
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

  // Start Quick Tournament Mode with Official 2026 Rosters
  const startQuickTournamentMode = (teamName: string, captainName: string) => {
    if (!teamName || !captainName.trim()) {
      showToast("warning", "Captain Name Required", "Please enter your Director / Captain name to take the field.");
      return;
    }
    soundEngine.playPopSound(900);

    // Initialize all 10 teams with their official 2026 rosters
    const officialTeams = iplTeams.map((t) => ({
      name: t,
      purse: 0,
      squad: OFFICIAL_2026_SQUADS[t] || [],
      isUser: t === teamName,
    }));
    setTeams(officialTeams);
    setSelectedTeam(teamName);
    const code = teamsUI.find((t) => t.name === teamName)?.code || "";
    setSelectedTeamUI(code);
    setPlayerName(captainName.trim());

    const userSquad = OFFICIAL_2026_SQUADS[teamName] || [];
    setUserPlayingXI(userSquad.slice(0, 11));
    setUserImpactSubs(userSquad.slice(11));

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
      `Official 2026 roster loaded. 14-match season is live!`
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
    setUserImpactSubs(myTeamSquad.slice(11));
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

  // Update user lineup & impact subs
  const handleUpdateLineup = (newXI: MatchPlayer[], newSubs: MatchPlayer[]) => {
    setUserPlayingXI(newXI);
    setUserImpactSubs(newSubs);
    showToast("success", "Lineup Saved", "Starting XI and 4 Impact Subs confirmed!");
  };

  // Trigger Match Simulation Screen
  const handleLaunchMatch = (fixture: TournamentFixture) => {
    setActivePlayingFixture(fixture);
    setGameMode("match");
  };

  // Post Match Handler
  const handleMatchCompleted = (result: any) => {
    if (!activePlayingFixture) return;

    setActiveMatchResult(result);

    // Update player tournament stats if scorecards are available
    let statsAfterMatch = tournamentPlayerStats;
    if (result.innings1 && result.innings2) {
      statsAfterMatch = updatePlayerStatsFromMatch(
        tournamentPlayerStats,
        result.innings1,
        result.innings2
      );
    }

    // Update standings
    const updatedStandings = updateStandingsAfterMatch(
      standings,
      activePlayingFixture.homeTeam,
      result.homeScore,
      activePlayingFixture.awayTeam,
      result.awayScore,
      result.winner
    );

    // Update AI matches in the league background and accumulate their stats
    const { updatedStandings: withAIMatches, updatedPlayerStats } = simulateAIMatches(
      updatedStandings,
      selectedTeam || "",
      currentMatchIndex,
      statsAfterMatch
    );
    setStandings(withAIMatches);
    setTournamentPlayerStats(updatedPlayerStats);

    // Update fixture state
    const nextFixtures = [...fixtures];
    nextFixtures[currentMatchIndex] = {
      ...nextFixtures[currentMatchIndex],
      isPlayed: true,
      winner: result.winner,
      homeScore: result.homeScore,
      awayScore: result.awayScore,
      resultSummary: result.resultSummary,
      potm: result.potm.name,
    };
    setFixtures(nextFixtures);
    setCurrentMatchIndex((prev) => prev + 1);
  };

  const handleSimulateRemainingSeason = () => {
    if (!selectedTeam) return;
    soundEngine.playSoldFanfare(true);

    const squadsMap: Record<string, MatchPlayer[]> = {};
    iplTeams.forEach((t) => {
      squadsMap[t] = OFFICIAL_2026_SQUADS[t] || [];
    });
    if (userTeam && selectedTeam) {
      squadsMap[selectedTeam] = userTeam.squad;
    }

    const {
      finalStandings,
      completedFixtures,
      playoffs: simPlayoffs,
      updatedPlayerStats,
    } = simulateFullSeasonAndPlayoffs(
      selectedTeam,
      standings,
      fixtures,
      tournamentPlayerStats,
      squadsMap
    );

    setStandings(finalStandings);
    setFixtures(completedFixtures);
    setPlayoffs(simPlayoffs);
    setTournamentPlayerStats(updatedPlayerStats);
    setCurrentMatchIndex(completedFixtures.length);

    // Automatically save completed tournament record with full 14-match stats
    const record = buildTournamentHistoryRecord(
      selectedTeam,
      completedFixtures,
      finalStandings,
      updatedPlayerStats,
      simPlayoffs
    );
    saveCompletedTournament(record);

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

    // Complete clean reset to Main Dual-Mode Landing Hub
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

  const glass =
    "bg-white/70 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] text-gray-900";
  const glassDim = "bg-white/50 backdrop-blur-xl border border-white/60 shadow-sm text-gray-700";
  const pageBg =
    "min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-amber-50/20 text-gray-900";

  if (authLoading || isResuming) {
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 flex items-center justify-center"
        style={fontStyle}
      >
        <div className="w-9 h-9 border-4 border-amber-500 border-t-transparent rounded-full animate-spin shadow-lg" />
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
      <div
        className={`${pageBg} flex flex-col justify-between p-4 sm:p-6 md:p-8 relative overflow-hidden selection:bg-amber-500/20`}
        style={fontStyle}
      >
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        {/* Ambient Glows */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-[-15%] left-[-10%] w-[600px] h-[600px] rounded-full bg-amber-400/15 blur-[140px] animate-pulse" />
          <div className="absolute bottom-[-15%] right-[-10%] w-[600px] h-[600px] rounded-full bg-indigo-500/15 blur-[140px] animate-pulse" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] rounded-full bg-blue-400/10 blur-[160px]" />
        </div>

        {/* Top Navbar */}
        <header className="max-w-6xl mx-auto w-full flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center shadow-md shadow-amber-500/20 text-white font-black text-xs">
              AA
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-black uppercase tracking-widest text-gray-900">
                AuctionArena.
              </span>
              <span className="text-[9px] font-extrabold uppercase tracking-widest text-amber-600 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-full">
                Season 2026
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleSound}
              className={`${glass} rounded-2xl p-2.5 text-gray-600 hover:text-gray-900 transition-all hover:scale-105 active:scale-95 shadow-sm`}
              title={isMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-gray-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-500" />
              )}
            </button>
            <button
              onClick={() => setShowProfileModal(true)}
              className={`${glass} rounded-2xl px-3.5 py-2 flex items-center gap-2 text-[11px] font-bold text-gray-700 hover:text-gray-900 transition-all hover:scale-[1.02] active:scale-[0.98] shadow-sm`}
            >
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                <span className="text-white font-bold text-[8px] uppercase">
                  {(
                    authUser.user_metadata?.username ||
                    authUser.user_metadata?.full_name ||
                    authUser.email ||
                    "U"
                  )[0]}
                </span>
              </div>
              <span className="hidden sm:inline max-w-[90px] truncate">
                {authUser.user_metadata?.username ||
                  authUser.user_metadata?.full_name ||
                  authUser.email?.split("@")[0]}
              </span>
              <User className="w-3 h-3 opacity-40" />
            </button>
          </div>
        </header>

        {/* Main Hero & Mode Cards */}
        <main className="max-w-5xl mx-auto w-full my-auto py-6 sm:py-10 text-center space-y-7">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/[0.03] border border-black/[0.06] text-[10px] font-black uppercase tracking-widest text-gray-600 mb-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              Next-Gen Cricket Strategy & Match Engine
            </div>
            <h1 className="text-4xl sm:text-6xl font-black text-gray-950 tracking-tight leading-[1.08]">
              Auction<span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600">Arena.</span>
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 max-w-lg mx-auto font-medium leading-relaxed">
              Experience the tension of the Mega Auction room or lead all-time iconic franchise eras straight into matchday battle.
            </p>
          </div>

          {/* 2 Main Mode Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 text-left">
            {/* Mode 1: Mega Auction Campaign */}
            <div
              onClick={() => {
                soundEngine.playPopSound(700);
                setAppLandingView("auctionSetup");
              }}
              className="group relative bg-white/80 hover:bg-white/95 backdrop-blur-3xl border-2 border-white hover:border-amber-400/80 rounded-[32px] p-6 sm:p-8 shadow-[0_12px_40px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_60px_rgba(245,158,11,0.18)] transition-all duration-500 cursor-pointer hover:-translate-y-1.5 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-amber-400/20 via-orange-400/10 to-amber-500/20 border border-amber-300/40 flex items-center justify-center text-amber-600 shadow-inner group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <Award className="w-6 h-6 text-amber-500" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-800 bg-amber-500/15 border border-amber-500/30 px-3 py-1 rounded-full shadow-sm">
                    AuctionArena. Campaign
                  </span>
                </div>

                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-gray-900 group-hover:text-amber-600 transition-colors leading-tight">
                    Mega Auction Campaign
                  </h3>
                  <p className="text-xs text-gray-500 mt-1.5 leading-relaxed font-medium">
                    Start with ₹120 Cr. Outbid 9 AI rival franchises in live bidding wars, discover hidden gems in the scout, navigate accelerated rounds, and conquer the 14-match tournament.
                  </p>
                </div>

                {/* Feature Chips */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-black/[0.06]">
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-black/[0.02] border border-black/[0.04] text-[11px] font-bold text-gray-700">
                    <span className="text-amber-500 font-black">₹</span> ₹120 Cr Purse
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-black/[0.02] border border-black/[0.04] text-[11px] font-bold text-gray-700">
                    <Zap className="w-3.5 h-3.5 text-orange-500" /> Live Bidding Wars
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-black/[0.02] border border-black/[0.04] text-[11px] font-bold text-gray-700">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-500" /> 4 Specialist Sets
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-black/[0.02] border border-black/[0.04] text-[11px] font-bold text-gray-700">
                    <Flame className="w-3.5 h-3.5 text-red-500" /> Accelerated Round
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-2">
                <div className="w-full py-4 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 group-hover:brightness-105 text-white rounded-2xl font-bold text-xs uppercase tracking-wider text-center shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 group-hover:gap-3">
                  <span>Enter Auction Room</span>
                  <ChevronLeft className="w-4 h-4 rotate-180 transition-transform" />
                </div>
              </div>
            </div>

            {/* Mode 2: Quick Tournament Mode */}
            <div
              onClick={() => {
                soundEngine.playPopSound(700);
                setAppLandingView("quickTournamentSetup");
              }}
              className="group relative bg-white/80 hover:bg-white/95 backdrop-blur-3xl border-2 border-white hover:border-indigo-400/80 rounded-[32px] p-6 sm:p-8 shadow-[0_12px_40px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_60px_rgba(99,102,241,0.18)] transition-all duration-500 cursor-pointer hover:-translate-y-1.5 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-indigo-500/20 via-blue-400/10 to-indigo-500/20 border border-indigo-300/40 flex items-center justify-center text-indigo-600 shadow-inner group-hover:scale-110 group-hover:-rotate-6 transition-all duration-300">
                    <Trophy className="w-6 h-6 text-indigo-500" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-800 bg-indigo-500/15 border border-indigo-500/30 px-3 py-1 rounded-full shadow-sm">
                    All-Time Peak Eras
                  </span>
                </div>

                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-gray-900 group-hover:text-indigo-600 transition-colors leading-tight">
                    Quick Tournament Mode
                  </h3>
                  <p className="text-xs text-gray-500 mt-1.5 leading-relaxed font-medium">
                    Skip the auction! Play immediately with 10 authentic peak rosters (Prime RCB 2016, MI 2020, CSK 2018, RR 2024) with 100% unique players and zero duplicate overlaps.
                  </p>
                </div>

                {/* Feature Chips */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-black/[0.06]">
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-black/[0.02] border border-black/[0.04] text-[11px] font-bold text-gray-700">
                    <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" /> RCB 2016 (Kohli 973)
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-black/[0.02] border border-black/[0.04] text-[11px] font-bold text-gray-700">
                    <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" /> MI 2020 (Invincibles)
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-black/[0.02] border border-black/[0.04] text-[11px] font-bold text-gray-700">
                    <span className="w-2 h-2 rounded-full bg-yellow-500 shrink-0" /> CSK 2018 (Thala 117*)
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-black/[0.02] border border-black/[0.04] text-[11px] font-bold text-gray-700">
                    <span className="w-2 h-2 rounded-full bg-pink-500 shrink-0" /> RR 2024 (Samson & Jos)
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-2">
                <div className="w-full py-4 bg-gray-950 group-hover:bg-indigo-600 text-white rounded-2xl font-bold text-xs uppercase tracking-wider text-center shadow-lg shadow-black/20 transition-all flex items-center justify-center gap-2 group-hover:gap-3">
                  <span>Select Peak Team & Play</span>
                  <ChevronLeft className="w-4 h-4 rotate-180 transition-transform" />
                </div>
              </div>
            </div>
          </div>

          {/* Peak Eras Ticker / Mini Marquee Bar */}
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
                  className="px-3 py-1.5 rounded-full bg-white/70 hover:bg-white border border-black/[0.06] hover:border-indigo-300 shadow-sm flex items-center gap-2 text-[10px] font-bold text-gray-700 cursor-pointer hover:scale-105 transition-all shrink-0"
                >
                  <img src={item.logo} className="w-4 h-4 object-contain" alt="" />
                  <span>{item.name}</span>
                  <span className="text-[8px] font-extrabold uppercase text-gray-400 bg-black/[0.04] px-1.5 py-0.5 rounded-md">
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </main>

        <footer className="max-w-5xl mx-auto w-full text-center text-[10px] text-gray-400 font-semibold uppercase tracking-wider pb-2">
          © 2026 Laksh Dave • AuctionArena. Mega Auction & Tournament Simulator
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
    const quickRoster = OFFICIAL_2026_SQUADS[quickSelectedTeam] || [];
    const activeTeamObj = teamsUI.find((t) => t.name === quickSelectedTeam) || teamsUI[0];

    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 text-gray-900 p-4 sm:p-6 overflow-y-auto"
        style={fontStyle}
      >
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        <div className="max-w-4xl mx-auto space-y-6">
          {/* Top navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                soundEngine.playPopSound(600);
                setAppLandingView("modes");
              }}
              className={`${glass} px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:text-gray-900 transition flex items-center gap-1`}
            >
              <ChevronLeft className="w-4 h-4" /> Main Menu
            </button>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
              Quick Tournament Launcher
            </span>
          </div>

          {/* Captain name & Franchise Selector */}
          <div className={`${glass} rounded-3xl p-6 shadow-xl text-left space-y-5`}>
            <div>
              <h2 className="text-xl font-black text-gray-900">
                Choose Your 2026 Franchise
              </h2>
              <p className="text-xs text-gray-500">
                Each franchise comes pre-loaded with their official 15-player star lineup.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between max-w-sm mb-1.5">
                <label className="block text-xs font-bold uppercase text-gray-500">
                  Captain Name:
                </label>
                {!playerName.trim() && (
                  <span className="text-[10px] font-bold text-amber-600">
                    * Required to play
                  </span>
                )}
              </div>
              <input
                type="text"
                placeholder="Enter Captain Name..."
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className={`w-full max-w-sm bg-white border rounded-xl px-4 py-2.5 text-sm font-semibold outline-none shadow-sm transition ${playerName.trim()
                    ? "border-blue-500 ring-2 ring-blue-500/10"
                    : "border-black/[0.12] focus:border-blue-500"
                  }`}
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
                    }}
                    className={`p-3 rounded-2xl border transition-all text-left flex items-center gap-2.5 ${isSelected
                      ? "bg-blue-600 text-white border-blue-600 shadow-md scale-[1.02]"
                      : "bg-white/80 border-black/[0.06] text-gray-700 hover:bg-white"
                      }`}
                  >
                    <img
                      src={teamLogos[teamName]}
                      className="w-7 h-7 object-contain bg-white rounded-lg p-0.5"
                      alt=""
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate leading-tight">
                        {teamInfo?.code}
                      </div>
                      <div
                        className={`text-[9px] truncate ${isSelected ? "text-blue-100" : "text-gray-400"
                          }`}
                      >
                        {teamName.split(" ")[0]}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Peak 15-player Squad Preview Card */}
          <div className={`${glass} rounded-3xl p-6 shadow-xl text-left space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.06] pb-3">
              <div className="flex items-center gap-3">
                <img
                  src={teamLogos[quickSelectedTeam]}
                  className="w-12 h-12 object-contain"
                  alt=""
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-gray-900">
                      {PEAK_ERA_METADATA[quickSelectedTeam]?.eraTitle || quickSelectedTeam}
                    </h3>
                    <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                      {PEAK_ERA_METADATA[quickSelectedTeam]?.badge || "Legendary Era"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {PEAK_ERA_METADATA[quickSelectedTeam]?.slogan}
                  </p>
                </div>
              </div>

              <button
                disabled={!playerName.trim()}
                onClick={() => {
                  if (!playerName.trim()) return;
                  startQuickTournamentMode(
                    quickSelectedTeam,
                    playerName.trim()
                  );
                }}
                className={`px-6 py-3 font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition flex items-center justify-center gap-1.5 shrink-0 ${playerName.trim()
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white hover:scale-105 cursor-pointer"
                    : "bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300/60 shadow-none"
                  }`}
                title={!playerName.trim() ? "Please enter Director / Captain Name to continue" : "Take the Field"}
              >
                <Play className="w-4 h-4 fill-current" /> Take the Field (Match 1)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto">
              {quickRoster.map((p, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-white border border-black/[0.06] flex items-center justify-between text-xs shadow-sm hover:border-amber-300 transition"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-bold text-gray-900 truncate">
                      {p.name}
                    </div>
                    <span className="text-[10px] text-gray-400">
                      {p.role} {p.overseas ? `(${p.country})` : ""}
                    </span>
                  </div>
                  <span className="text-xs font-black text-amber-600 shrink-0">
                    ★{p.rating}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER 1C: AUCTION SETUP SCREEN ---
  if (!selectedTeam || (!auctionStarted && gameMode === "auction" && !showBriefing && !isCountingDown && appLandingView === "auctionSetup")) {
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 text-gray-900 flex items-center justify-center p-4 sm:p-5 relative overflow-hidden"
        style={fontStyle}
      >
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-amber-200/25 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-blue-200/25 blur-[120px]" />
          <div
            className="absolute top-1/3 left-1/3 w-[400px] h-[400px] rounded-full blur-[100px] transition-all duration-700"
            style={{
              backgroundColor: hoveredTeamUI
                ? `${teamColors[
                teamsUI.find((t) => t.code === hoveredTeamUI)?.name || ""
                ]}18`
                : `${activeColor}18`,
            }}
          />
        </div>

        <div className="relative z-10 w-full max-w-xl">
          <div className="absolute -top-2 left-0">
            <button
              onClick={() => {
                soundEngine.playPopSound(600);
                setAppLandingView("modes");
              }}
              className={`${glass} rounded-2xl px-3 py-2 text-xs font-bold text-gray-600 hover:text-gray-900 transition flex items-center gap-1`}
            >
              <ChevronLeft className="w-4 h-4" /> Mode Menu
            </button>
          </div>

          <div className="absolute -top-2 right-0 flex items-center gap-2">
            <button
              onClick={toggleSound}
              className={`${glass} rounded-2xl p-2.5 text-gray-600 hover:text-gray-900 transition-all hover:scale-105 active:scale-95`}
              title={isMuted ? "Unmute Audio" : "Mute Audio"}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-gray-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-500" />
              )}
            </button>
            <button
              onClick={() => setShowProfileModal(true)}
              className={`${glass} rounded-2xl px-3 py-2 flex items-center gap-2 text-[11px] font-semibold text-gray-600 hover:text-gray-900 transition-all hover:scale-[1.02] active:scale-[0.98]`}
            >
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-[8px] uppercase">
                  {(
                    authUser.user_metadata?.username ||
                    authUser.user_metadata?.full_name ||
                    authUser.email ||
                    "U"
                  )[0]}
                </span>
              </div>
              <span className="hidden sm:inline max-w-[80px] truncate">
                {authUser.user_metadata?.username ||
                  authUser.user_metadata?.full_name ||
                  authUser.email?.split("@")[0]}
              </span>
              <User className="w-3 h-3 opacity-50" />
            </button>
          </div>

          <div className="mb-8 sm:mb-10 text-left pt-10 sm:pt-8">
            <p
              className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] mb-3 transition-colors duration-500"
              style={{ color: activeColor }}
            >
              <span
                className="inline-block w-5 h-px rounded transition-colors duration-500"
                style={{ backgroundColor: activeColor }}
              />
              Mega Auction & Tournament 2026
            </p>
            <h1 className="text-[28px] sm:text-[38px] font-bold text-gray-900 leading-[1.05] tracking-[-0.04em] mb-2">
              Pick your franchise.
            </h1>
            <p className="text-[14px] sm:text-[15px] text-gray-500 font-normal">
              Win the Mega Auction. Lead your dynasty through the 14-match season.
            </p>
          </div>

          <div className="mb-6 sm:mb-8 text-left relative">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-[12px] font-semibold uppercase tracking-[0.04em]">
                Your name
              </label>
              {playerName.trim() !== "" && (
                <span className="text-[9px] font-black text-gray-400 tracking-widest uppercase">
                  Welcome Director.
                </span>
              )}
            </div>
            <input
              placeholder="Enter your name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full bg-white/60 backdrop-blur-xl border border-white/80 rounded-2xl px-5 py-4 text-[15px] text-gray-900 placeholder-gray-400 outline-none transition-all shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
              style={{
                ...fontStyle,
                borderColor: playerName.trim() !== "" ? `${activeColor}44` : "",
              }}
            />
          </div>

          <div className="mb-5 sm:mb-6 text-left">
            <div className="flex justify-between items-center mb-3">
              <label className="block text-[12px] font-semibold uppercase tracking-[0.04em]">
                Choose your team
              </label>
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-3 w-full">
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
                    className={`relative flex flex-col items-center justify-center gap-1.5 px-1 py-2.5 sm:py-4 rounded-xl sm:rounded-2xl transition-all duration-300 overflow-hidden w-full ${active
                      ? "border"
                      : "border border-white/80 hover:border-white/90"
                      } bg-white/60 backdrop-blur-xl shadow-[0_4px_16px_rgba(0,0,0,0.06)]`}
                    style={{
                      borderColor: active ? activeColor : "",
                      background: active
                        ? `${activeColor}11`
                        : "rgba(255,255,255,0.6)",
                      transform: active
                        ? "translateY(-4px)"
                        : isHovered
                          ? "translateY(-2px)"
                          : undefined,
                    }}
                  >
                    <div
                      className={`absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 transition-opacity duration-300 ${isHovered || active ? "opacity-[0.08]" : ""
                        }`}
                    >
                      <img
                        src={teamLogos[team.name]}
                        className="w-12 h-12 sm:w-16 sm:h-16 object-contain"
                        alt="watermark"
                      />
                    </div>
                    {active && (
                      <span
                        className="absolute top-0 left-0 right-0 h-px rounded-full"
                        style={{
                          background: `linear-gradient(90deg,transparent, ${activeColor} ,transparent)`,
                        }}
                      />
                    )}
                    <div
                      className="w-8 h-8 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[9px] sm:text-[10px] font-semibold transition-all duration-300 border border-white/20 shadow-md shrink-0"
                      style={{
                        background: team.bg,
                        color: "#fff",
                        transform: active ? "scale(1.05)" : undefined,
                        boxShadow: active ? `0 0 12px ${activeColor}55` : "",
                      }}
                    >
                      {team.code}
                    </div>
                    <span
                      className={`text-[9px] sm:text-[10px] font-medium tracking-[0.02em] transition-colors duration-300 text-center truncate w-full px-0.5 ${active ? "font-bold" : "text-gray-500"
                        }`}
                      style={{ color: active ? activeColor : "" }}
                    >
                      {team.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`${glass} rounded-2xl flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 mb-5 sm:mb-6 transition-all duration-500 text-left`}
            style={{ borderColor: selectedTeamData ? `${activeColor}33` : "" }}
          >
            {selectedTeamData ? (
              <>
                <div className="flex items-center gap-3 sm:gap-4 animate-fadeIn min-w-0 flex-1 pr-2">
                  <div
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[10px] sm:text-[11px] font-semibold text-white shadow-md border border-white/20 transition-transform duration-500 shrink-0"
                    style={{
                      background: selectedTeamData.bg,
                      boxShadow: `0 0 15px ${activeColor}44`,
                    }}
                  >
                    {selectedTeamData.code}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] sm:text-[14px] font-semibold text-gray-900 truncate">
                      {selectedTeamData.name}
                    </p>
                    <p
                      className="text-[10px] sm:text-[11px] mt-0.5 font-medium transition-colors truncate"
                      style={{ color: `${activeColor}cc` }}
                    >
                      {teamMottos[selectedTeamData.code]}
                    </p>
                  </div>
                </div>
                <div
                  className="text-right border rounded-xl px-3 sm:px-4 py-2 transition-all duration-500 shrink-0"
                  style={{
                    backgroundColor: `${activeColor}08`,
                    borderColor: `${activeColor}22`,
                  }}
                >
                  <p className="text-[9px] font-medium uppercase tracking-[0.06em] text-gray-400">
                    Starting purse
                  </p>
                  <p
                    className="text-[16px] sm:text-[18px] font-bold leading-tight transition-colors duration-500"
                    style={{ color: activeColor }}
                  >
                    ₹120 Cr
                  </p>
                </div>
              </>
            ) : (
              <p className="text-[13px] text-gray-400 italic w-full py-1">
                No team selected yet
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              disabled={!isFormValid}
              onClick={startBriefingFlow}
              className={`flex-1 py-4 rounded-2xl text-[14px] sm:text-[15px] font-semibold flex items-center justify-center gap-2 transition-all duration-500 ${isFormValid
                ? "text-white hover:brightness-110 active:scale-[0.98] shadow-lg shadow-black/20"
                : "bg-black/[0.05] text-gray-400 cursor-not-allowed border border-black/[0.06]"
                }`}
              style={{ backgroundColor: isFormValid ? activeColor : "" }}
            >
              <Zap
                className={`w-4 h-4 ${isFormValid ? "animate-pulse text-white" : "opacity-30"
                  }`}
              />
              {isFormValid ? "Enter Auction Room" : "Choose Name & Franchise"}
            </button>
            <button
              onClick={() => setShowMultiplayerAlert(true)}
              className={`${glass} rounded-2xl px-4 sm:px-5 py-4 text-[13px] sm:text-[14px] text-gray-500 hover:text-gray-800 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]`}
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Multiplayer</span>
            </button>
          </div>
        </div>

        {showMultiplayerAlert && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/20 backdrop-blur-md px-4">
            <div
              className={`${glass} p-8 rounded-3xl max-w-sm w-full text-center shadow-2xl`}
            >
              <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto mb-5">
                <Users className="w-6 h-6 text-amber-500" />
              </div>
              <h2 className="text-[18px] font-bold text-gray-900 mb-2">
                Multiplayer mode in development
              </h2>
              <p className="text-[13px] text-gray-500 leading-relaxed mb-6">
                Laksh is crafting real-time multiplayer lobbies with live synced
                paddles. Stay tuned for the ultimate auction showdown.
              </p>
              <button
                onClick={() => setShowMultiplayerAlert(false)}
                className="w-full bg-gray-900 text-white py-3 rounded-xl text-[14px] font-semibold hover:bg-gray-800 transition"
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
      <div
        className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 text-gray-900 p-4 sm:p-6 md:p-12 overflow-y-auto selection:bg-amber-500/20 flex flex-col justify-between"
        style={fontStyle}
      >
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-amber-200/25 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-blue-200/25 blur-[120px]" />
        </div>

        <div className="max-w-5xl mx-auto w-full">
          {/* Team header */}
          <div
            className={`flex flex-row items-center justify-between gap-4 ${glass} rounded-2xl p-4 sm:p-6 mb-6 sm:mb-12`}
          >
            <div className="flex items-center gap-3.5 text-left min-w-0 flex-1">
              <div className="relative shrink-0">
                <div className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-xl bg-white/80 border border-white/80 flex items-center justify-center p-2 shadow-[0_4px_16px_rgba(0,0,0,0.06)]">
                  <img
                    src={teamLogos[selectedTeam]}
                    className="w-full h-full object-contain"
                    alt="logo"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl font-bold tracking-tight truncate text-gray-900">
                  {playerName}
                </h1>
                <p className="text-gray-400 font-semibold uppercase tracking-widest text-[9px] sm:text-[10px] mt-0.5 truncate">
                  {selectedTeam}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[9px] sm:text-xs font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] text-gray-400">
                welcome director.
              </div>
              <div className="text-sm sm:text-lg font-bold tracking-tighter mt-0.5">
                EST. 2008
              </div>
            </div>
          </div>

          <GlowingCards
            enableGlow={true}
            glowRadius={30}
            glowOpacity={0.6}
            animationDuration={400}
            gap="0.75rem"
            layoutClassName="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            className="mb-5 sm:mb-8"
          >
            {[
              {
                icon: Briefcase,
                color: "amber",
                glow: "#f59e0b",
                title: "Advanced Scouting",
                desc: 'Use the Search Sidebar to find your "Target Players." Mark them with a Star to trigger a visual alert when they hit the auction hammer.',
              },
              {
                icon: Banknote,
                color: "amber",
                glow: "#f59e0b",
                title: "The Vault",
                desc: "₹120 Crore in your treasury. Use it wisely; every crore counts. Dominate or save to hunt the legends.",
              },
              {
                icon: Target,
                color: "red",
                glow: "#ef4444",
                title: "Outsmart the AI",
                desc: "9 intelligent AI bots are programmed with franchise strategies. Beware of the Last-Second Snatch in the final 2 seconds.",
              },
              {
                icon: Laptop,
                color: "blue",
                glow: "#3b82f6",
                title: "AuctionArena. Campaign",
                desc: "After the auction, your 15-man squad advances directly into the 14-Match Season & Championship Playoffs!",
              },
            ].map(({ icon: Icon, color, glow, title, desc }) => (
              <GlowingCard
                key={title}
                glowColor={glow}
                className={`${glass} p-4 sm:p-6 rounded-xl sm:rounded-[24px] hover:bg-white/70 transition-all duration-300 text-left flex flex-row sm:flex-col items-start gap-4 sm:gap-0 sm:justify-between`}
              >
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 border rounded-lg sm:rounded-xl flex items-center justify-center sm:mb-5 shrink-0 ${color === "amber"
                    ? "bg-amber-50 border-amber-200"
                    : color === "red"
                      ? "bg-red-50 border-red-100"
                      : "bg-blue-50 border-blue-100"
                    }`}
                >
                  <Icon
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${color === "amber"
                      ? "text-amber-500"
                      : color === "red"
                        ? "text-red-400"
                        : "text-blue-400"
                      }`}
                  />
                </div>
                <div className="min-w-0 flex-1 sm:mt-1">
                  <h3 className="text-[11px] font-bold tracking-widest uppercase text-gray-800 mb-1 sm:mb-2">
                    {title}
                  </h3>
                  <p className="text-gray-500 text-xs leading-relaxed font-medium">
                    {desc}
                  </p>
                </div>
              </GlowingCard>
            ))}
          </GlowingCards>

          {/* Blueprint + sequence */}
          <div className="flex flex-col md:flex-row gap-2.5 mb-8 sm:mb-12">
            <div
              className={`flex-1 ${glass} p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left`}
            >
              <div className="flex items-center gap-3 w-full">
                <Boxes className="w-4 h-4 text-gray-400 shrink-0" />
                <div className="w-full">
                  <h4 className="text-[10px] font-bold tracking-widest uppercase text-amber-500">
                    Championship Blueprint
                  </h4>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5 text-[11px] sm:text-xs font-semibold text-gray-600 w-full">
                    <span className="flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-amber-500" />
                      Min 15 Players
                    </span>
                    <span className="text-gray-300">•</span>
                    <span className="flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-amber-500" />
                      5 Bat, 2 Wk, 4 All, 4 Bowl
                    </span>
                    <span className="text-gray-300 hidden sm:inline">•</span>
                    <span className="flex items-center gap-1">
                      <span className="w-1 h-1 rounded-full bg-red-500" />
                      Max 4 Overseas
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div
              className={`md:w-64 ${glass} p-4 rounded-xl flex items-center gap-3 text-left`}
            >
              <Zap className="w-4 h-4 text-amber-500/60 shrink-0" />
              <div>
                <h4 className="text-[10px] font-bold tracking-widest uppercase text-gray-400">
                  Bidding Sequence
                </h4>
                <p className="text-[11px] sm:text-xs font-bold text-gray-700 mt-0.5 uppercase tracking-wider">
                  Bat → Wk → All → Bowl
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-center mb-2">
            <button
              onClick={commenceAuction}
              className="group relative inline-flex items-center justify-center w-full sm:w-auto px-10 py-4 font-bold tracking-[0.15em] text-black bg-amber-50 rounded-xl overflow-hidden transition-all duration-300 hover:scale-[1.01] active:scale-[0.99] shadow-[0_10px_30px_rgba(245,158,11,0.3)]"
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-amber-400 to-orange-500 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative uppercase text-xs font-bold">
                start auction.
              </span>
              <ChevronLeft className="relative w-4 h-4 ml-1.5 rotate-180 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        <footer
          className="max-w-5xl mx-auto w-full mt-6 sm:mt-auto"
          style={fontStyle}
        >
          <div className="pt-4 border-t border-black/[0.06] flex flex-col sm:flex-row justify-between items-center gap-3 text-center sm:text-left">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/60" />
              <span className="font-bold text-[9px] uppercase tracking-widest text-gray-400">
                Secure Room Access
              </span>
            </div>
            <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest">
              <a
                href="https://github.com/Laksh63dave"
                target="_blank"
                rel="noreferrer"
                className="text-gray-400 hover:text-gray-900 transition-colors"
              >
                Github
              </a>
              <a
                href="https://www.instagram.com/lakshhh_63/"
                target="_blank"
                rel="noreferrer"
                className="text-gray-400 hover:text-pink-500 transition-colors"
              >
                Instagram
              </a>
              <a
                href="https://www.linkedin.com/in/lakshdave18/"
                target="_blank"
                rel="noreferrer"
                className="text-gray-400 hover:text-blue-500 transition-colors"
              >
                LinkedIn
              </a>
            </div>
            <div className="text-[9px] font-medium tracking-tight text-gray-400">
              © 2026 Laksh Dave. All rights reserved.
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // --- RENDER 3: COUNTDOWN SCREEN ---
  if (isCountingDown) {
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 flex flex-col items-center justify-center overflow-hidden"
        style={fontStyle}
      >
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-amber-200/30 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-blue-200/25 blur-[120px]" />
        </div>
        <div className="relative">
          <h1 className="text-[20rem] md:text-[30rem] font-black text-black/[0.04] absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 italic scale-150 select-none">
            {countdownNum}
          </h1>
          <h1 className="relative text-[10rem] sm:text-[12rem] md:text-[20rem] font-black text-gray-900 tracking-tighter animate-bounceIn drop-shadow-[0_0_60px_rgba(245,158,11,0.25)]">
            {countdownNum}
          </h1>
        </div>
        <div className="mt-4 flex flex-col items-center gap-2">
          <div className="h-[2px] w-12 bg-amber-500 animate-width rounded-full" />
          <p className="text-amber-500 font-bold tracking-[0.4em] sm:tracking-[0.8em] uppercase text-[10px] animate-pulse text-center px-4">
            ladies and gentlemen, you're not ready for this!
          </p>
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
      <div className={`${pageBg} text-gray-900 p-4 sm:p-6 min-h-screen`} style={fontStyle}>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between">
          <button
            onClick={() => setGameMode("tournament")}
            className={`${glass} px-4 py-2 rounded-xl text-xs font-bold uppercase flex items-center gap-1 text-gray-600 hover:text-gray-900 transition`}
          >
            <ChevronLeft className="w-4 h-4" /> Exit to Tournament Hub
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleSound}
              className={`${glass} p-2 rounded-xl text-gray-600 hover:text-gray-900 transition`}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-gray-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-500" />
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
    return (
      <div className={`${pageBg} text-gray-900 p-4 sm:p-6 min-h-screen`} style={fontStyle}>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />

        <div className="max-w-5xl mx-auto mb-6 flex items-center justify-between border-b border-black/[0.06] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white border border-black/[0.08] flex items-center justify-center p-1.5 shadow-md">
              {selectedTeam && (
                <img
                  src={teamLogos[selectedTeam]}
                  className="w-full h-full object-contain"
                  alt=""
                />
              )}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-gray-900 flex items-center gap-2">
                {playerName} <span className="text-xs font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">DIRECTOR</span>
              </h1>
              <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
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
              className={`${glass} px-3 py-2 rounded-xl text-xs font-bold text-gray-700 hover:text-gray-900 transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center gap-1.5`}
              title="Return to Main Menu"
            >
              <HomeIcon className="w-3.5 h-3.5 opacity-60" /> Main Screen
            </button>
            <button
              onClick={toggleSound}
              className={`${glass} p-2 rounded-xl text-gray-600 hover:text-gray-900 transition`}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-gray-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-500" />
              )}
            </button>
            <button
              onClick={() => setShowProfileModal(true)}
              className={`${glass} px-3 py-2 rounded-xl text-xs font-bold text-gray-700 flex items-center gap-1.5`}
            >
              <User className="w-3.5 h-3.5 opacity-50" /> Career Profile
            </button>
          </div>
        </div>

        <TournamentDashboard
          userTeam={selectedTeam || ""}
          fixtures={fixtures}
          standings={standings}
          currentMatchIndex={currentMatchIndex}
          userSquad={userTeam?.squad || []}
          userPlayingXI={userPlayingXI.length >= 11 ? userPlayingXI : (userTeam?.squad || []).slice(0, 11)}
          userImpactSubs={userImpactSubs.length > 0 ? userImpactSubs : (userTeam?.squad || []).slice(11)}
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
  const roleBadgeClass =
    player?.role === "Batsman"
      ? "bg-blue-100 text-blue-700 border border-blue-200"
      : player?.role === "Bowler"
        ? "bg-red-100 text-red-700 border border-red-200"
        : player?.role === "All-rounder"
          ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
          : "bg-amber-100 text-amber-700 border border-amber-200";

  const ratingBarColor =
    player?.rating >= 92
      ? "#22c55e"
      : player?.rating >= 85
        ? "#f59e0b"
        : "#ef4444";

  return (
    <>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div
        className={`${pageBg} text-gray-900 p-3 sm:p-4 pb-20 lg:pb-6`}
        style={fontStyle}
      >
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-amber-200/25 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-blue-200/25 blur-[120px]" />
          <div
            className="absolute top-1/3 left-1/3 w-[400px] h-[400px] rounded-full blur-[100px] transition-all duration-1000"
            style={{
              backgroundColor: currentBidder
                ? `${teamColors[currentBidder]}18`
                : "transparent",
            }}
          />
        </div>

        {/* Top Header Bar */}
        <div className="max-w-[1400px] mx-auto mb-3 sm:mb-4">
          <div className="hidden lg:flex items-center justify-between">
            <div
              className={`${glass} rounded-2xl flex items-stretch overflow-hidden`}
            >
              <div className="px-5 py-2.5 border-r border-black/[0.06]">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-[0.12em] block mb-0.5">
                  Your Purse
                </span>
                <span className="text-emerald-600 font-bold text-lg leading-tight tabular-nums">
                  ₹{userTeam?.purse} Cr
                </span>
              </div>
              <div className="px-5 py-2 border-r border-black/[0.06] flex items-center">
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
                  className="px-5 py-2.5 border-r border-black/[0.06] last:border-r-0 text-[11px] font-semibold text-gray-500 hover:text-gray-900 hover:bg-black/[0.03] flex items-center gap-2 transition-all uppercase tracking-wide"
                >
                  <Icon className="w-3.5 h-3.5" /> {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              {/* Sound Toggle */}
              <button
                onClick={toggleSound}
                className={`${glass} rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] font-semibold text-gray-600 hover:text-gray-900 transition-all hover:scale-105 active:scale-95`}
                title={isMuted ? "Audio Muted" : "Audio Active"}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-gray-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-500 animate-pulse" />
                )}
                <span className="text-[10px] uppercase font-bold text-gray-500">
                  {isMuted ? "Muted" : "Audio ON"}
                </span>
              </button>

              <div className="bg-amber-50 border border-amber-200 px-4 py-2 rounded-xl shadow-sm">
                <span className="text-amber-700 text-[10px] font-bold uppercase tracking-[0.12em]">
                  Active Set: {player?.role}s
                </span>
              </div>

              <button
                onClick={() => setShowProfileModal(true)}
                className={`${glass} rounded-xl px-3 py-2 flex items-center gap-2 text-[11px] font-semibold text-gray-600 hover:text-gray-900 transition-all hover:scale-[1.02] active:scale-[0.98]`}
              >
                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-[8px] uppercase">
                    {(
                      authUser.user_metadata?.username ||
                      authUser.user_metadata?.full_name ||
                      authUser.email ||
                      "U"
                    )[0]}
                  </span>
                </div>
                <User className="w-3.5 h-3.5 opacity-50" />
              </button>
            </div>
          </div>

          {/* Mobile Top Header */}
          <div className="flex lg:hidden items-center gap-2">
            <div className={`${glass} rounded-xl flex flex-1 overflow-hidden`}>
              <div className="px-3 py-2 border-r border-black/[0.06] flex-1">
                <span className="text-[8px] text-gray-400 font-bold uppercase tracking-widest block">
                  Purse
                </span>
                <span className="text-emerald-600 font-bold text-sm leading-tight">
                  ₹{userTeam?.purse} Cr
                </span>
              </div>
              <div className="px-2 py-1.5 border-r border-black/[0.06] flex items-center justify-center">
                <CircularTimerSm timer={timer} maxTime={10} />
              </div>
            </div>
            <div className="flex gap-1.5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                onClick={toggleSound}
                className={`${glassDim} flex-shrink-0 rounded-xl p-2.5 text-gray-500 hover:text-gray-800 transition`}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-gray-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-500" />
                )}
              </button>
              <button
                onClick={() => setShowReq(true)}
                className={`${glassDim} flex-shrink-0 rounded-xl p-2.5 text-gray-500 hover:text-gray-800 transition`}
              >
                <ClipboardList className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setShowTeamsModal(true);
                  setViewingTeam(null);
                }}
                className={`${glassDim} flex-shrink-0 rounded-xl p-2.5 text-gray-500 hover:text-gray-800 transition`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowUnsoldModal(true)}
                className={`${glassDim} flex-shrink-0 rounded-xl p-2.5 text-gray-500 hover:text-gray-800 transition`}
              >
                <Zap className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowProfileModal(true)}
                className={`${glassDim} flex-shrink-0 rounded-xl p-2.5 text-gray-500 hover:text-gray-800 transition`}
              >
                <User className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex lg:hidden items-center gap-2 mt-2">
            <span className="text-[9px] text-gray-500 font-semibold whitespace-nowrap">
              Player {index + 1}/{players.length}
            </span>
            <div className="flex-1 h-1 bg-black/[0.08] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-500 transition-all duration-700"
                style={{ width: `${auctionProgressPct}%` }}
              />
            </div>
            <span className="text-[9px] font-bold text-blue-600 tabular-nums">
              {auctionProgressPct}%
            </span>
          </div>
        </div>

        {/* Main 3-Column Auction Room Layout */}
        <div className="max-w-[1400px] mx-auto flex gap-3">
          {/* Scout sidebar */}
          <div
            className={`w-[220px] flex-col overflow-hidden rounded-2xl hidden lg:flex ${mobileTab === "scout"
              ? "!flex fixed inset-0 z-40 w-full h-full rounded-none border-0 pb-20"
              : ""
              } ${glass}`}
            style={{
              height: mobileTab === "scout" ? "100dvh" : "79vh",
              padding: "16px",
            }}
          >
            <button
              className="lg:hidden flex items-center gap-1 text-gray-500 text-xs font-bold uppercase mb-4 self-start"
              onClick={() => setMobileTab("auction")}
            >
              <ChevronLeft className="w-4 h-4" /> Back to Auction
            </button>

            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search players..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-black/[0.04] border border-black/[0.08] rounded-xl py-2 pl-9 pr-3 text-[11px] outline-none focus:border-amber-400 transition text-gray-800 placeholder-gray-400"
                style={fontStyle}
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-2 mb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "favorites", label: "★ Starred" },
                  { id: "overseas", label: "✈ Overseas" },
                  { id: "batsman", label: "Bat" },
                  { id: "keeper", label: "WK" },
                  { id: "allrounder", label: "All" },
                  { id: "bowler", label: "Bowl" },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  onClick={() => setScoutFilter(id)}
                  className={`text-[9px] font-bold px-2 py-1 rounded-lg uppercase tracking-wider whitespace-nowrap transition-all ${scoutFilter === id
                    ? "bg-gray-900 text-white shadow-sm"
                    : "bg-black/[0.04] text-gray-500 hover:bg-black/[0.08]"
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
                      <h3 className="text-[9px] text-amber-600 font-black uppercase tracking-widest mb-1.5 border-l-2 border-amber-400 pl-2">
                        {role} ({list.length})
                      </h3>
                      <div className="space-y-0.5">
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
                              className={`flex items-center justify-between py-1.5 px-1.5 rounded-lg border-b border-black/[0.04] transition-colors ${isPlayerSold
                                ? "opacity-40"
                                : "hover:bg-black/[0.03]"
                                }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                {p.overseas && (
                                  <Plane className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                                )}
                                <span className="text-[10px] text-gray-700 font-medium truncate">
                                  {p.name}
                                </span>
                              </div>
                              {isPlayerSold ? (
                                <span className="text-[9px] font-bold text-red-500 flex-shrink-0 ml-1">
                                  ₹{soldPrice}Cr
                                </span>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <span className="text-[9px] font-bold text-gray-400">
                                    ★{p.rating}
                                  </span>
                                  <button
                                    onClick={() => toggleFavorite(p.name)}
                                    className="transition-transform active:scale-125 flex-shrink-0"
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 ${isFav
                                        ? "text-amber-500 fill-amber-500"
                                        : "text-gray-300 hover:text-gray-500"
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
              <div
                className={`${glass} w-full max-w-2xl p-6 sm:p-8 rounded-[32px] text-center shadow-2xl space-y-6 overflow-y-auto max-h-[85vh] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
              >
                {/* Header Banner */}
                <div className="flex items-center justify-between border-b border-black/[0.08] pb-4">
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center p-2 shadow-md">
                      <Trophy className="w-6 h-6 text-amber-500" />
                    </div>
                    <div>
                      <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                        Mega Auction Concluded
                      </h1>
                      <p className="text-xs text-gray-500 font-medium">
                        {selectedTeam} • Franchise Blueprint Evaluation
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                      Squad Rating
                    </span>
                    <span className="text-2xl font-black text-amber-500 tabular-nums">
                      {squadEvaluation.grade}
                    </span>
                  </div>
                </div>

                {/* Big Launch Tournament Action Button */}
                <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border border-amber-500/30 text-left flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-extrabold text-gray-900">
                      Take Your Squad to the 2026 Season!
                    </h3>
                    <p className="text-xs text-gray-600 font-medium mt-0.5">
                      Compete across 14 league matches, climb the Points Table, and lift the Championship Trophy.
                    </p>
                  </div>
                  <button
                    onClick={startTournamentMode}
                    className="w-full sm:w-auto px-6 py-3.5 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white rounded-2xl font-bold text-sm shadow-xl hover:scale-105 transition-all shrink-0 flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-white" /> Launch Tournament
                  </button>
                </div>

                {/* Squad Validation Badge */}
                {!isSquadValid ? (
                  <div className="bg-red-50 border border-red-200 p-3 rounded-2xl text-red-700 text-xs font-semibold flex items-center justify-center gap-2">
                    <span>⚠️</span>
                    <span>
                      Squad Incomplete: Required (5 Bat, 2 WK, 4 All, 4 Bowl).
                      Current: {userCounts.Batsman}B, {userCounts.Wicketkeeper}WK,{" "}
                      {userCounts["All-rounder"]}A, {userCounts.Bowler}B
                    </span>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl text-emerald-700 text-xs font-semibold flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>
                      Championship Compliant Squad: 15 Players Locked & Loaded!
                    </span>
                  </div>
                )}

                {/* Stat Highlights Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3.5 rounded-2xl bg-black/[0.03] border border-black/[0.05] text-left">
                    <span className="text-[9px] font-bold uppercase text-gray-400 block mb-0.5">
                      Purse Left
                    </span>
                    <span className="text-[18px] font-extrabold text-emerald-600 tabular-nums">
                      ₹{userTeam?.purse} Cr
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-black/[0.03] border border-black/[0.05] text-left">
                    <span className="text-[9px] font-bold uppercase text-gray-400 block mb-0.5">
                      Avg XI Rating
                    </span>
                    <span className="text-[18px] font-extrabold text-amber-600 tabular-nums">
                      ★ {squadEvaluation.avgRating}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-black/[0.03] border border-black/[0.05] text-left">
                    <span className="text-[9px] font-bold uppercase text-gray-400 block mb-0.5">
                      Top Steal
                    </span>
                    <span className="text-[12px] font-bold text-gray-800 truncate block">
                      {squadEvaluation.bestBuy?.name || "None"}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-semibold">
                      ₹{squadEvaluation.bestBuy?.price} Cr
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-black/[0.03] border border-black/[0.05] text-left">
                    <span className="text-[9px] font-bold uppercase text-gray-400 block mb-0.5">
                      Marquee Buy
                    </span>
                    <span className="text-[12px] font-bold text-gray-800 truncate block">
                      {squadEvaluation.marqueeBuy?.name || "None"}
                    </span>
                    <span className="text-[10px] text-red-600 font-semibold">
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
                    className={`${glass} flex-1 py-3.5 rounded-2xl font-bold text-sm text-gray-800 hover:scale-[1.02] transition`}
                  >
                    View All 10 Teams
                  </button>
                  <button
                    onClick={() => setShowProfileModal(true)}
                    className={`${glass} flex-1 py-3.5 rounded-2xl font-bold text-sm text-gray-800 hover:scale-[1.02] transition`}
                  >
                    Career History
                  </button>
                  <button
                    onClick={() => window.location.reload()}
                    className="flex-1 bg-gray-900 text-white py-3.5 rounded-2xl font-bold hover:scale-[1.02] transition text-sm flex items-center justify-center gap-2 shadow-lg"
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
                  <div className="w-full max-w-lg rounded-2xl bg-gradient-to-r from-red-500 via-amber-500 to-red-500 p-0.5 shadow-lg animate-war">
                    <div className="bg-white/95 rounded-[14px] px-4 py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-red-500 animate-bounce" />
                        <span className="text-[11px] font-black uppercase tracking-wider text-red-600">
                          Bidding War: {biddingWar.team1} vs {biddingWar.team2}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">
                        HIGH STAKES
                      </span>
                    </div>
                  </div>
                )}

                {/* Holographic Player Card */}
                <div
                  className={`w-full max-w-lg rounded-[32px] p-6 sm:p-8 text-center transition-all duration-500 relative overflow-hidden ${glass}`}
                  style={{
                    boxShadow: isFavoriteActive
                      ? `0 0 0 3px #fef3c7, 0 20px 60px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.9)`
                      : currentBidder
                        ? `0 0 0 2px ${teamColors[currentBidder]}30, 0 20px 60px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.9)`
                        : `0 20px 60px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.9)`,
                  }}
                >
                  {/* Top Bar inside Card */}
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`text-[9px] uppercase font-bold tracking-[0.18em] px-3 py-1 rounded-full ${roleBadgeClass}`}
                    >
                      {player?.role}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {player?.overseas && (
                        <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Plane className="w-2.5 h-2.5" /> Overseas
                        </span>
                      )}
                      <button
                        onClick={() => player && toggleFavorite(player.name)}
                        className="p-1.5 rounded-full hover:bg-black/5 transition active:scale-125"
                      >
                        <Star
                          className={`w-4 h-4 ${isFavoriteActive
                            ? "text-amber-500 fill-amber-500 animate-pulse"
                            : "text-gray-300 hover:text-gray-500"
                            }`}
                        />
                      </button>
                    </div>
                  </div>

                  <h1 className="text-[28px] sm:text-[36px] font-extrabold tracking-[-0.04em] text-gray-900 leading-tight mb-2">
                    {player?.name}
                  </h1>

                  <div className="flex items-center justify-center gap-2 flex-wrap mb-5">
                    <span className="bg-black/[0.05] border border-black/[0.07] px-3 py-1 rounded-full text-[10px] text-gray-700 font-semibold">
                      ⭐ {player?.rating} Rating
                    </span>
                    <span className="bg-black/[0.05] border border-black/[0.07] px-3 py-1 rounded-full text-[10px] text-gray-600 font-medium">
                      {player?.style}
                    </span>
                    <span className="bg-black/[0.05] border border-black/[0.07] px-3 py-1 rounded-full text-[10px] text-gray-700 font-semibold uppercase tracking-wider">
                      {player?.country}
                    </span>
                  </div>

                  {/* Rating Meter Bar */}
                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-widest">
                        Player Overall Rating
                      </span>
                      <span
                        className="text-[11px] font-bold tabular-nums"
                        style={{ color: ratingBarColor }}
                      >
                        {player?.rating} / 99
                      </span>
                    </div>
                    <div className="w-full h-[4px] bg-black/[0.07] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${player?.rating ?? 0}%`,
                          backgroundColor: ratingBarColor,
                        }}
                      />
                    </div>
                  </div>

                  <div className="h-px bg-black/[0.06] mb-4" />

                  {/* Valuation Display */}
                  <div className="flex items-center justify-between px-2 mb-1">
                    <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-[0.12em]">
                      Base: ₹{player?.base} Cr
                    </span>
                    <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-[0.12em]">
                      Current Valuation
                    </span>
                  </div>

                  <div className="text-[48px] sm:text-[60px] font-black text-emerald-600 tabular-nums tracking-[-0.05em] leading-none mb-4 drop-shadow-sm">
                    ₹{bid} Cr
                  </div>

                  {/* Current Leader Pill */}
                  <div
                    className="flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-2xl mb-5 transition-all duration-300"
                    style={{
                      background: currentBidder
                        ? `${teamColors[currentBidder]}0f`
                        : "rgba(0,0,0,0.03)",
                      border: `1px solid ${currentBidder
                        ? `${teamColors[currentBidder]}30`
                        : "rgba(0,0,0,0.06)"
                        }`,
                    }}
                  >
                    {currentBidder && (
                      <img
                        src={teamLogos[currentBidder]}
                        className="w-6 h-6 object-contain"
                        alt=""
                      />
                    )}
                    <span
                      className="text-[13px] font-bold"
                      style={{
                        color: currentBidder
                          ? teamColors[currentBidder]
                          : "#9ca3af",
                      }}
                    >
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
                      className="w-full py-4 rounded-2xl font-bold text-[15px] transition-all duration-300 active:scale-[0.98] shadow-lg flex items-center justify-center gap-2"
                      style={{
                        background:
                          currentBidder === userTeam?.name
                            ? "linear-gradient(135deg, #d1fae5, #a7f3d0)"
                            : currentBidder
                              ? `linear-gradient(135deg, ${teamColors[currentBidder]}, ${teamColors[currentBidder]}cc)`
                              : "linear-gradient(135deg, #f59e0b, #ea580c)",
                        color:
                          currentBidder === userTeam?.name ? "#065f46" : "#fff",
                        cursor:
                          currentBidder === userTeam?.name
                            ? "not-allowed"
                            : "pointer",
                        opacity: currentBidder === userTeam?.name ? 0.9 : 1,
                      }}
                    >
                      {currentBidder === userTeam?.name ? (
                        <>
                          <CheckCircle2 className="w-5 h-5" /> You're Winning
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4 animate-bounce" />
                          Raise Bid (₹
                          {(
                            bid + (bid >= 20 ? 1 : bid >= 10 ? 0.5 : 0.25)
                          ).toFixed(2)}{" "}
                          Cr)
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
                              className="flex-1 py-2 rounded-xl bg-black/[0.04] hover:bg-black/[0.08] text-[11px] font-bold text-gray-700 transition"
                              title="Jump by ₹50 Lakhs"
                            >
                              +₹50L
                            </button>
                            <button
                              onClick={() => increaseBid(1.0)}
                              className="flex-1 py-2 rounded-xl bg-black/[0.04] hover:bg-black/[0.08] text-[11px] font-bold text-gray-700 transition"
                              title="Jump by ₹1.00 Crore"
                            >
                              +₹1.0Cr
                            </button>
                            <button
                              onClick={() => increaseBid(2.0)}
                              className="flex-1 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold text-amber-800 transition"
                              title="Power Jump by ₹2.00 Crore"
                            >
                              +₹2.0Cr 💥
                            </button>
                          </>
                        )}
                        <button
                          onClick={skipPlayer}
                          className="flex-1 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-[11px] font-bold text-red-600 transition flex items-center justify-center gap-1 shadow-sm active:scale-95"
                          title="Skip player: AI franchises will bid realistically and win at market valuation"
                        >
                          Skip ⏭️
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Commentary Feed */}
                <div
                  className={`w-full max-w-lg rounded-2xl p-4 text-left relative overflow-hidden ${glass}`}
                  style={{ height: "112px" }}
                >
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/30 to-transparent" />
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      <span className="text-[8px] uppercase font-black tracking-[0.15em] text-gray-500">
                        Live Auction Desk Feed
                      </span>
                    </div>
                    <span className="text-[8px] text-gray-400 font-mono tracking-wider">
                      Season 2026
                    </span>
                  </div>
                  <div className="space-y-1.5 overflow-y-auto h-[65px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {commentary.map((line, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start gap-2 transition-all duration-300 ${idx === 0 ? "" : "opacity-40"
                          }`}
                      >
                        <span
                          className={`text-[8px] mt-0.5 flex-shrink-0 ${idx === 0 ? "text-amber-600" : "text-gray-400"
                            }`}
                        >
                          {idx === 0 ? "▶" : "•"}
                        </span>
                        <p
                          className={`leading-[1.4] flex-1 ${idx === 0
                            ? "text-[11px] font-medium text-gray-800"
                            : "text-[10px] text-gray-500"
                            }`}
                        >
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
            className={`w-[220px] overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-2xl hidden lg:block ${mobileTab === "squad"
              ? "!block fixed inset-0 z-40 w-full rounded-none border-0 pb-20 overflow-y-auto"
              : ""
              } ${glass}`}
            style={{
              height: mobileTab === "squad" ? "100dvh" : "79vh",
              padding: "16px",
            }}
          >
            <button
              className="lg:hidden flex items-center gap-1 text-gray-500 text-xs font-bold uppercase mb-4"
              onClick={() => setMobileTab("auction")}
            >
              <ChevronLeft className="w-4 h-4" /> Back to Auction
            </button>
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-black/[0.04] border border-black/[0.06] mb-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center overflow-hidden bg-white border border-black/[0.08] flex-shrink-0"
                style={{
                  boxShadow: userTeam?.name
                    ? `0 0 12px ${teamColors[userTeam.name]}44`
                    : undefined,
                }}
              >
                {userTeam?.name && (
                  <img
                    src={teamLogos[userTeam.name]}
                    className="w-6 h-6 object-contain"
                    alt="team"
                  />
                )}
              </div>
              <div className="min-w-0 text-left">
                <p className="text-[12px] font-semibold text-gray-900 truncate">
                  {playerName || "Team Owner"}
                </p>
                <p className="text-[10px] text-gray-400 truncate">
                  {userTeam?.name}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 mb-3">
              <span className="text-[10px] font-semibold text-emerald-700">
                Purse left
              </span>
              <span className="text-[14px] font-bold text-emerald-600">
                ₹{userTeam?.purse} Cr
              </span>
            </div>

            <div className="flex items-center justify-between pb-2 mb-2 border-b border-black/[0.06]">
              <div className="flex items-center gap-1.5">
                {userTeam?.name && (
                  <img
                    src={teamLogos[userTeam.name]}
                    className="w-3.5 h-3.5 object-contain"
                    alt=""
                  />
                )}
                <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                  Squad {userTeam?.squad.length || 0}/15
                </span>
              </div>
              <span className="text-[9px] font-bold text-gray-400">
                ✈ {userTeam?.squad.filter((p: any) => p.overseas).length || 0}/4
              </span>
            </div>

            <div className="space-y-1">
              {userTeam?.squad.map((p: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 px-2 rounded-xl hover:bg-black/[0.03] transition border border-transparent hover:border-black/[0.05]"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${p.role === "Batsman"
                        ? "bg-blue-500"
                        : p.role === "Bowler"
                          ? "bg-red-500"
                          : p.role === "All-rounder"
                            ? "bg-emerald-500"
                            : "bg-amber-500"
                        }`}
                    />
                    <span className="text-[10px] text-gray-700 truncate font-medium">
                      {p.name}
                    </span>
                    {p.overseas && (
                      <Plane className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 tabular-nums flex-shrink-0 ml-1">
                    ₹{p.price}Cr
                  </span>
                </div>
              ))}

              {userTeam?.squad.length === 0 && (
                <p className="text-center text-gray-400 py-10 text-xs italic">
                  No players signed yet. Raise your paddle!
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <div
          className={`fixed bottom-0 left-0 right-0 z-30 lg:hidden ${glass} rounded-none border-x-0 border-b-0`}
        >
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
                className={`flex-1 flex flex-col items-center gap-1 py-3 text-[9px] font-bold uppercase tracking-widest transition-colors ${mobileTab === id ? "text-amber-600" : "text-gray-400"
                  }`}
              >
                <Icon
                  className={`w-5 h-5 ${mobileTab === id ? "text-amber-500" : "text-gray-400"
                    }`}
                />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Footer */}
        <footer
          className="max-w-[1400px] mx-auto mt-8 px-2 hidden lg:block"
          style={fontStyle}
        >
          <div className="pt-5 border-t border-black/[0.06] flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex flex-col items-center md:items-start">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-gray-800 font-bold text-sm uppercase tracking-widest">
                  AuctionArena. 2026
                </span>
              </div>
              <p className="text-gray-400 text-xs font-medium">
                Made by{" "}
                <span className="text-gray-700 font-semibold">Laksh Dave</span>
              </p>
            </div>
            <div className="flex items-center gap-6">
              <a
                href="https://github.com/Laksh63dave"
                target="_blank"
                rel="noreferrer"
                className="text-gray-400 hover:text-gray-900 transition-all text-xs font-bold uppercase tracking-widest"
              >
                Github
              </a>
              <a
                href="https://www.instagram.com/lakshhh_63/"
                target="_blank"
                rel="noreferrer"
                className="text-gray-400 hover:text-pink-500 transition-all text-xs font-bold uppercase tracking-widest"
              >
                Instagram
              </a>
              <a
                href="https://www.linkedin.com/in/laksh63dave"
                target="_blank"
                rel="noreferrer"
                className="text-gray-400 hover:text-blue-500 transition-all text-xs font-bold uppercase tracking-widest"
              >
                LinkedIn
              </a>
            </div>
            <div className="text-[10px] text-gray-300 font-medium">
              © 2026 Laksh Dave. All rights reserved.
            </div>
          </div>
        </footer>
      </div>

      {/* Sold / Unsold Hammer Presentation Modal */}
      {sold && soldPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-2xl px-4"
          style={fontStyle}
        >
          <div
            className={`${glass} px-10 py-10 rounded-[32px] text-center w-full max-w-sm shadow-2xl animate-hammer`}
          >
            <p className="text-[9px] font-black text-gray-400 mb-4 uppercase tracking-[0.35em]">
              {soldPlayer.price === "UNSOLD" ? "hammer down." : "sold to."}
            </p>
            {currentBidder && soldPlayer.price !== "UNSOLD" && (
              <img
                src={teamLogos[currentBidder]}
                className="w-16 h-16 mx-auto mb-4 object-contain drop-shadow-md"
                alt=""
              />
            )}
            <p className="text-[26px] font-bold tracking-[-0.03em] text-gray-900 mb-1">
              {soldPlayer.name}
            </p>
            <p className="text-sm text-gray-500 mb-5 font-semibold uppercase tracking-wide">
              {currentBidder || "No Bids Placed"}
            </p>
            <div
              className={`text-[32px] font-black tabular-nums ${soldPlayer.price === "UNSOLD"
                ? "text-red-500"
                : "text-emerald-600"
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
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white/70 backdrop-blur-3xl px-4"
          style={fontStyle}
        >
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="p-5 sm:p-6 rounded-full bg-amber-50 border border-amber-200 shadow-xl">
                <Zap className="w-12 h-12 sm:w-16 sm:h-16 text-amber-500 animate-pulse" />
              </div>
            </div>
            <h2 className="text-gray-400 text-sm font-bold uppercase tracking-[0.5em] mb-2">
              Set Complete
            </h2>
            <h1 className="text-[42px] sm:text-[64px] md:text-[88px] font-black text-gray-900 tracking-[-0.05em] mb-4 uppercase leading-none">
              UP NEXT: <span className="text-amber-500">{currentSet}s</span>
            </h1>
            <p className="text-gray-500 text-sm font-medium">
              Specialist round beginning. Recalibrate your budget...
            </p>
            <div className="mt-8 flex justify-center gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-amber-400 animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Unsold Players Modal */}
      {showUnsoldModal && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/20 backdrop-blur-md px-4 pb-4 sm:pb-0"
          style={fontStyle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUnsoldModal(false);
          }}
        >
          <div
            className={`${glass} w-full max-w-md rounded-[28px] overflow-hidden flex flex-col`}
            style={{ maxHeight: "75vh" }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06]">
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
                Unsold Players ({unsoldPlayers.length})
              </h2>
              <button
                onClick={() => setShowUnsoldModal(false)}
                className="w-7 h-7 rounded-full bg-black/[0.06] flex items-center justify-center text-gray-500 hover:text-gray-800 transition text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div className="overflow-y-auto flex-1 px-6 py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {unsoldPlayers.length > 0 ? (
                unsoldPlayers.map((p, i) => (
                  <div
                    key={i}
                    className="py-3 border-b border-black/[0.05] flex justify-between items-center"
                  >
                    <span className="text-[13px] font-medium text-gray-800">
                      {p.name}
                    </span>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">
                      {p.role} • {p.country}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center text-gray-400 py-10 text-sm italic">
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/20 backdrop-blur-md px-4 pb-4 sm:pb-0"
          style={fontStyle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowTeamsModal(false);
          }}
        >
          <div
            className={`${glass} w-full max-w-md rounded-[28px] overflow-hidden flex flex-col`}
            style={{ maxHeight: "75vh" }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06]">
              {viewingTeam ? (
                <button
                  onClick={() => setViewingTeam(null)}
                  className="flex items-center gap-1 text-gray-500 hover:text-gray-800 transition text-xs font-bold uppercase"
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
              ) : (
                <div className="w-16" />
              )}
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
                {viewingTeam ? "Squad Details" : "All Franchises"}
              </h2>
              <button
                onClick={() => setShowTeamsModal(false)}
                className="w-7 h-7 rounded-full bg-black/[0.06] flex items-center justify-center text-gray-500 hover:text-gray-800 transition text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <div className="overflow-y-auto flex-1 px-6 py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {!viewingTeam ? (
                <div className="space-y-2">
                  {teams
                    .sort((a, b) => b.purse - a.purse)
                    .map((team, i) => (
                      <div
                        key={i}
                        onClick={() => setViewingTeam(team)}
                        className="flex items-center justify-between gap-4 bg-black/[0.03] hover:bg-black/[0.06] px-4 py-3 rounded-2xl border border-black/[0.05] transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={teamLogos[team.name]}
                            className="w-7 h-7 object-contain"
                            alt=""
                          />
                          <div>
                            <span
                              className={`text-[12px] font-semibold block ${team.isUser ? "text-amber-600" : "text-gray-800"
                                }`}
                            >
                              {team.name}
                            </span>
                            <span className="text-[10px] text-gray-400 font-medium">
                              {team.squad.length}/15 players
                            </span>
                          </div>
                        </div>
                        <span className="text-emerald-600 font-bold text-[12px] tabular-nums">
                          ₹{team.purse} Cr
                        </span>
                      </div>
                    ))}
                </div>
              ) : (
                <div>
                  <div className="flex flex-col items-center py-5 mb-4 bg-black/[0.03] rounded-2xl border border-black/[0.05]">
                    <img
                      src={teamLogos[viewingTeam.name]}
                      className="w-10 h-10 object-contain mb-2"
                      alt=""
                    />
                    <h3 className="text-[15px] font-bold text-gray-900">
                      {viewingTeam.name}
                    </h3>
                    <p className="text-emerald-600 font-bold text-sm">
                      ₹{viewingTeam.purse} Cr remaining ({viewingTeam.squad.length}/15)
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {viewingTeam.squad.length > 0 ? (
                      viewingTeam.squad.map((p: any, idx: number) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center bg-black/[0.03] px-4 py-2.5 rounded-xl border border-black/[0.05]"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] text-gray-800 font-medium">
                              {p.name}
                            </span>
                            <span className="text-[9px] text-gray-400 uppercase">
                              {p.role}
                            </span>
                          </div>
                          <span className="text-emerald-600 font-bold text-[11px] tabular-nums">
                            ₹{p.price} Cr
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-center text-gray-400 py-8 text-xs italic">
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/20 backdrop-blur-md px-4 pb-4 sm:pb-0"
          style={fontStyle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowReq(false);
          }}
        >
          <div
            className={`${glass} w-full max-w-sm rounded-[28px] overflow-hidden`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06]">
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
                Squad Blueprint (Min 15)
              </h2>
              <button
                onClick={() => setShowReq(false)}
                className="w-7 h-7 rounded-full bg-black/[0.06] flex items-center justify-center text-gray-500 hover:text-gray-800 transition text-sm font-bold"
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
                    className={`flex justify-between items-center px-4 py-3 rounded-2xl border transition-all ${met
                      ? "bg-emerald-50 border-emerald-200"
                      : "bg-black/[0.03] border-black/[0.06]"
                      }`}
                  >
                    <span className="text-[12px] font-medium text-gray-700">
                      {item.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[20px] font-black tabular-nums ${met ? "text-emerald-600" : "text-amber-500"
                          }`}
                      >
                        {item.count}
                      </span>
                      <span className="text-[11px] text-gray-300 font-bold">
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