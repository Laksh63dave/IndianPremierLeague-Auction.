"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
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
  Crown,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  Send,
  Eye,
  Download,
  ArrowLeftRight,
  Shield,
  Check,
  X,
} from "lucide-react";
import playersData from "@/players";
import { useAuth, seededShuffle, type GameSession, type GameHistory } from "@/useAuth";
import ProfileModal from "./ProfileModal";
import { getSocket, getClientId } from "@/lib/socket";
import { GlowingCards, GlowingCard } from "@/components/lightswind/glowing-cards";
import {
  ClaimPhaseOverlay,
  RtmModal,
  TradeWindowModal,
} from "@/components/MultiplayerPhases";

const MultiplayerModal = dynamic(() => import("@/components/MultiplayerModal"), {
  ssr: false,
});
const TournamentModal = dynamic(() => import("@/components/TournamentModal"), {
  ssr: false,
});
const SquadCardModal = dynamic(() => import("@/components/SquadCardModal"), {
  ssr: false,
});

function hapticPulse(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported devices
    }
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => { });
  }
  return sharedAudioCtx;
}

function playAuctionSound(kind: "tick" | "gavel" | "bid", muted: boolean) {
  if (muted || typeof window === "undefined") return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === "tick") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === "bid") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.07);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === "gavel") {
      [0, 0.14].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(190, now + offset);
        osc.frequency.exponentialRampToValueAtTime(85, now + offset + 0.11);
        gain.gain.setValueAtTime(0.14, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.13);
      });
    }
  } catch {
    // Ignore autoplay blocks
  }
}

function getNextIncrement(currentBid: number) {
  if (currentBid >= 20) return 1;
  if (currentBid >= 10) return 0.5;
  return 0.25;
}

function getMaxSafeBid(team: { purse: number; squad: any[] } | undefined | null) {
  if (!team) return 0;
  const slotsAfterThis = Math.max(0, 11 - ((team.squad?.length || 0) + 1));
  return +(Math.max(0, team.purse - slotsAfterThis * 0.2)).toFixed(2);
}

function formatCr(val: number | undefined | null) {
  const num = Number(val ?? 0);
  return Number.isFinite(num) ? +num.toFixed(2) : 0;
}

const fontStyle = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Helvetica Neue", sans-serif',
  WebkitFontSmoothing: "antialiased",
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
            transition:
              timer >= maxTime
                ? "none"
                : "stroke-dashoffset 1s linear, stroke 0.3s ease",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`text-[11px] font-bold tabular-nums leading-none ${isDanger ? "text-red-500" : "text-gray-800"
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
  const legends = seededShuffle(
    playersData.filter((p) => (p.style || "").includes("(Legend)")),
    seed + "Legends"
  ).map((p) => ({ ...p, set: "Legends" }));
  const activePool = playersData.filter((p) => !(p.style || "").includes("(Legend)"));

  const marqueeAll = seededShuffle(
    activePool.filter((p) => p.rating >= 95 && p.base >= 2),
    seed + "Marquee"
  ).slice(0, 12);
  const marquee1 = marqueeAll.slice(0, 6).map((p) => ({ ...p, set: "Marquee 1" }));
  const marquee2 = marqueeAll.slice(6).map((p) => ({ ...p, set: "Marquee 2" }));
  const marqueeNames = new Set(marqueeAll.map((p) => p.name));

  const remaining = activePool.filter((p) => !marqueeNames.has(p.name));
  const roleOrder = ["Batsman", "Wicketkeeper", "All-rounder", "Bowler"];
  const rest = roleOrder.flatMap((role) => {
    const byRole = remaining.filter((p) => p.role === role);
    const elite = seededShuffle(byRole.filter((p) => p.rating >= 90), seed + role + "E");
    const mid = seededShuffle(
      byRole.filter((p) => p.rating >= 82 && p.rating < 90),
      seed + role + "M"
    );
    const value = seededShuffle(byRole.filter((p) => p.rating < 82), seed + role + "V");
    return [...elite, ...mid, ...value].map((p) => ({ ...p, set: role }));
  });
  return [...marquee1, ...marquee2, ...rest, ...legends];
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
    updateLocalName,
    createGameSession,
    saveMultiplayerSession,
    updateGameSession,
    fetchSessionById,
  } = useAuth();

  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [selectedTeamUI, setSelectedTeamUI] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [hoveredTeamUI, setHoveredTeamUI] = useState<string | null>(null);
  const [showBriefing, setShowBriefing] = useState(false);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [countdownNum, setCountdownNum] = useState(3);
  const [auctionStarted, setAuctionStarted] = useState(false);
  const [showMultiplayerAlert, setShowMultiplayerAlert] = useState(false);
  const [showMultiplayerModal, setShowMultiplayerModal] = useState(false);
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [multiplayerRoom, setMultiplayerRoom] = useState<any | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [inviteRoomCode, setInviteRoomCode] = useState("");
  const [isHost, setIsHost] = useState(false);
  const [isSpectator, setIsSpectator] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [roomMaxTimer, setRoomMaxTimer] = useState(10);
  const [passedTeams, setPassedTeams] = useState<string[]>([]);
  const [auctionHighlights, setAuctionHighlights] = useState<any>(null);
  const [isAcceleratedRound, setIsAcceleratedRound] = useState(false);
  const [feedTab, setFeedTab] = useState<"feed" | "chat">("feed");
  const [chatMessages, setChatMessages] = useState<
    { id: string; senderName: string; teamCode: string; text: string; timestamp: number }[]
  >([]);
  const [chatInput, setChatInput] = useState("");
  const [soundMuted, setSoundMuted] = useState(false);
  const [activeReactions, setActiveReactions] = useState<
    { id: string; senderName: string; teamCode: string; reaction: string }[]
  >([]);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showTournamentModal, setShowTournamentModal] = useState(false);
  const [showSquadCardModal, setShowSquadCardModal] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimTimer, setClaimTimer] = useState(60);
  const [claims, setClaims] = useState<Record<string, string>>({});
  const [rtmState, setRtmState] = useState<any | null>(null);
  const [isTrading, setIsTrading] = useState(false);
  const [tradeTimer, setTradeTimer] = useState(300);
  const [trades, setTrades] = useState<any[]>([]);
  const [historyTournamentOverride, setHistoryTournamentOverride] = useState<{
    userTeam: any;
    allTeams: any[];
  } | null>(null);
  const [isResuming, setIsResuming] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sellingRef = useRef(false);
  const bidInFlightRef = useRef(false);
  const singlePlayerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setIntroTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const myTeamCodeRef = useRef("");
  const myTeamNameRef = useRef<string | null>(null);
  const isSpectatorRef = useRef(false);
  const multiplayerRoomRef = useRef<any | null>(null);
  const playerNameRef = useRef("");

  const handleProfileNameChange = (newName: string) => {
    setPlayerName(newName);
    playerNameRef.current = newName;
  };

  const handleOpenTournamentFromHistory = (game: GameHistory) => {
    const savedTeams =
      game.teams_json && game.teams_json.length > 0
        ? game.teams_json.map((t: any) => ({
          ...t,
          isUser: t.name === game.team_name,
        }))
        : [
          {
            name: game.team_name,
            color: teamColors[game.team_name],
            purse: game.final_purse,
            squad: game.squad_json || [],
            isUser: true,
          },
        ];
    const savedUserTeam =
      savedTeams.find((t: any) => t.name === game.team_name) || {
        name: game.team_name,
        color: teamColors[game.team_name],
        purse: game.final_purse,
        squad: game.squad_json || [],
        isUser: true,
      };
    setHistoryTournamentOverride({ userTeam: savedUserTeam, allTeams: savedTeams });
    setShowProfileModal(false);
    setShowTournamentModal(true);
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastMsg(null), 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      if (singlePlayerTimeoutRef.current) clearTimeout(singlePlayerTimeoutRef.current);
      if (setIntroTimeoutRef.current) clearTimeout(setIntroTimeoutRef.current);
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, []);

  const [, setSeed] = useState<string>("");
  const [players, setPlayers] = useState<any[]>([]);

  const [index, setIndex] = useState(0);
  const [bid, setBid] = useState(2);
  const [timer, setTimer] = useState(10);
  const [sold, setSold] = useState(false);
  const [soldPlayer, setSoldPlayer] = useState<any>(null);
  const [unsoldPlayers, setUnsoldPlayers] = useState<any[]>([]);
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
  const [showUnsoldModal, setShowUnsoldModal] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [mobileTab, setMobileTab] = useState<"scout" | "auction" | "squad">(
    "auction"
  );
  const [commentary, setCommentary] = useState<string[]>([
    "Welcome to the IPL 2026 Mega Auction room. The auctioneer has taken the podium.",
  ]);

  const [sessionId, setSessionId] = useState<string | null>(null);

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
      "OH! A massive tactical snipe by {bidder} right on the clock!",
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
    setCommentary((prev) => [newLine, ...prev].slice(0, 4));
  };

  const toggleFavorite = (name: string) => {
    setFavorites((prev) => {
      const next = prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name];
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("auction_favorites_v1", JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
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
    const sourcePool = isMultiplayer && players.length > 0 ? players : playersData;
    const filtered = sourcePool.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    return {
      Batsmen: filtered.filter((p) => p.role === "Batsman"),
      Wicketkeepers: filtered.filter((p) => p.role === "Wicketkeeper"),
      AllRounders: filtered.filter((p) => p.role === "All-rounder"),
      Bowlers: filtered.filter((p) => p.role === "Bowler"),
    };
  }, [searchTerm, isMultiplayer, players]);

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
    if (!selectedTeam || isResuming || isMultiplayer) return;
    const initTeams = iplTeams.map((t) => ({
      name: t,
      purse: 120,
      squad: [],
      isUser: t === selectedTeam,
    }));
    setTeams(initTeams);
  }, [selectedTeam, isMultiplayer]);

  const soundMutedRef = useRef(false);
  useEffect(() => {
    soundMutedRef.current = soundMuted;
  }, [soundMuted]);

  useEffect(() => {
    myTeamCodeRef.current = selectedTeamUI;
    myTeamNameRef.current = selectedTeam;
    isSpectatorRef.current = isSpectator;
    multiplayerRoomRef.current = multiplayerRoom;
    playerNameRef.current = playerName;
  }, [selectedTeamUI, selectedTeam, isSpectator, multiplayerRoom, playerName]);

  const attachUserFlag = (rawTeams: any[]) =>
    rawTeams.map((t: any) => ({
      ...t,
      purse: formatCr(t.purse),
      isUser:
        !isSpectatorRef.current &&
        (t.code === myTeamCodeRef.current ||
          (myTeamNameRef.current !== null && t.name === myTeamNameRef.current)),
    }));

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedName = localStorage.getItem("auction_captain_name");
      if (savedName) setPlayerName(savedName);
      const savedMute = localStorage.getItem("auction_sound_muted");
      if (savedMute === "true") setSoundMuted(true);
      const savedFavs = localStorage.getItem("auction_favorites_v1");
      if (savedFavs) {
        const parsed = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) setFavorites(parsed);
      }
    } catch {
      // Ignore storage errors
    }

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get("room");
    if (roomParam) {
      setInviteRoomCode(roomParam.toUpperCase());
      setGuestMode(true);
      setShowMultiplayerModal(true);
      return;
    }

    const savedRoomRaw = sessionStorage.getItem("auction_active_room");
    if (savedRoomRaw) {
      try {
        const saved = JSON.parse(savedRoomRaw);
        if (saved?.roomCode && saved?.clientId) {
          const socket = getSocket();
          socket.emit(
            "room:rejoin",
            { roomCode: saved.roomCode, clientId: saved.clientId },
            (res: any) => {
              if (res?.success && res.liveState && res.room?.status !== "lobby") {
                setGuestMode(true);
                handleMultiplayerAuctionStart({
                  ...res.liveState,
                  roomCode: res.room.code,
                  settings: res.room.settings,
                  hostClientId: res.room.hostClientId,
                  myTeamCode: res.player?.teamCode || saved.teamCode,
                  myPlayerName: res.player?.playerName || saved.playerName,
                  isHost: res.room.hostClientId === saved.clientId,
                  isSpectator: !!res.isSpectator,
                  clientId: saved.clientId,
                });
              } else if (!res?.success) {
                sessionStorage.removeItem("auction_active_room");
              }
            }
          );
        }
      } catch {
        sessionStorage.removeItem("auction_active_room");
      }
    }
  }, []);

  const handleMultiplayerAuctionStart = (payload: any) => {
    const roomCode = payload.roomCode || payload.code || "";
    const myCode = payload.myTeamCode || selectedTeamUI || "MI";
    const myName = payload.myPlayerName || playerName || "Captain";
    const maxSec = payload.settings?.timerSeconds || 10;

    setIsMultiplayer(true);
    setMultiplayerRoom({ code: roomCode, settings: payload.settings });
    setIsHost(!!payload.isHost);
    setIsSpectator(!!payload.isSpectator);
    setIsPaused(!!payload.paused);
    setRoomMaxTimer(maxSec);
    setPassedTeams(payload.passedTeams || []);
    setAuctionHighlights(payload.highlights || null);
    setIsAcceleratedRound(!!payload.isAcceleratedRound);
    if (payload.chatMessages) setChatMessages(payload.chatMessages);

    setPlayers(payload.playerPool || []);
    setIndex(payload.currentIndex || 0);
    setBid(payload.bid || payload.player?.base || 2);
    setCurrentBidder(payload.currentBidder || null);
    setHasBid(!!payload.hasBid || !!payload.currentBidder);
    if (payload.unsoldPlayers) setUnsoldPlayers(payload.unsoldPlayers);
    if (payload.commentary) setCommentary(payload.commentary);

    setSelectedTeamUI(myCode);
    setPlayerName(myName);
    const teamObj = teamsUI.find((t) => t.code === myCode);
    const resolvedTeamName = teamObj ? teamObj.name : "Mumbai Indians";
    setSelectedTeam(resolvedTeamName);
    myTeamCodeRef.current = myCode;
    myTeamNameRef.current = resolvedTeamName;
    isSpectatorRef.current = !!payload.isSpectator;

    const updatedTeams = (payload.teams || []).map((t: any) => ({
      ...t,
      purse: formatCr(t.purse),
      isUser: !payload.isSpectator && (t.code === myCode || t.name === resolvedTeamName),
    }));
    setTeams(updatedTeams);

    setTimer(typeof payload.timer === "number" ? payload.timer : maxSec);
    setClaims(payload.claims || {});
    setClaimTimer(payload.claimTimer || 0);
    setIsClaiming(
      payload.status === "claiming" ||
        (typeof payload.claimTimer === "number" &&
          payload.claimTimer > 0 &&
          !payload.player)
    );
    setRtmState(payload.rtmState || null);
    setTrades(payload.trades || []);
    setTradeTimer(payload.tradeTimer || 0);
    setIsTrading(payload.status === "trading");
    setSold(false);
    setSoldPlayer(null);
    setShowSetIntro(false);
    setShowBriefing(false);
    setIsCountingDown(false);
    setAuctionEnded(payload.status === "auction_ended" || payload.status === "playing_xi");
    setShowMultiplayerModal(false);
    setAuctionStarted(true);
  };

  const sendReaction = (reaction: string) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    const socket = getSocket();
    socket.emit("chat:reaction", {
      roomCode: multiplayerRoom.code,
      reaction,
    });
  };

  const handlePassBid = () => {
    if (!isMultiplayer || !multiplayerRoom || sold || isPaused || isSpectator) return;
    const socket = getSocket();
    socket.emit("auction:pass", { roomCode: multiplayerRoom.code }, (res: any) => {
      if (res?.error) showToast(res.error);
    });
  };

  const handleTogglePause = () => {
    if (!isMultiplayer || !multiplayerRoom || !isHost) return;
    const socket = getSocket();
    socket.emit("auction:toggle_pause", { roomCode: multiplayerRoom.code });
  };

  const handleSkipLot = () => {
    if (!isMultiplayer || !multiplayerRoom || !isHost) return;
    const socket = getSocket();
    socket.emit("auction:skip", { roomCode: multiplayerRoom.code });
  };

  const handleStartUnsoldRound = () => {
    if (!isMultiplayer || !multiplayerRoom || !isHost) return;
    const socket = getSocket();
    socket.emit("auction:start_unsold", { roomCode: multiplayerRoom.code }, (res: any) => {
      if (res?.error) showToast(res.error);
    });
  };

  const handleToggleClaim = (targetName: string) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    getSocket().emit(
      "claim:toggle",
      { roomCode: multiplayerRoom.code, playerName: targetName },
      (res: any) => {
        if (res?.error) showToast(res.error);
      }
    );
  };

  const handleStartBiddingFromClaim = () => {
    if (!isMultiplayer || !multiplayerRoom || !isHost) return;
    getSocket().emit("claim:finish", { roomCode: multiplayerRoom.code });
  };

  const handleRtmRespond = (useRtm: boolean) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    getSocket().emit("rtm:respond", { roomCode: multiplayerRoom.code, useRtm });
  };

  const handleRtmHike = (hikeAmount: number | null) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    getSocket().emit(
      "rtm:hike",
      { roomCode: multiplayerRoom.code, hikeAmount },
      (res: any) => {
        if (res?.error) showToast(res.error);
      }
    );
  };

  const handleRtmMatch = (match: boolean) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    getSocket().emit("rtm:match", { roomCode: multiplayerRoom.code, match });
  };

  const handleStartTradeWindow = () => {
    if (!isMultiplayer || !multiplayerRoom || !isHost) return;
    getSocket().emit("trade:start_window", { roomCode: multiplayerRoom.code });
  };

  const handleProposeTrade = (payload: any) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    getSocket().emit(
      "trade:propose",
      { roomCode: multiplayerRoom.code, ...payload },
      (res: any) => {
        if (res?.error) showToast(res.error);
      }
    );
  };

  const handleCounterTrade = (payload: any) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    getSocket().emit(
      "trade:counter",
      { roomCode: multiplayerRoom.code, ...payload },
      (res: any) => {
        if (res?.error) showToast(res.error);
      }
    );
  };

  const handleRespondTrade = (tradeId: string, accept: boolean) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    getSocket().emit(
      "trade:respond",
      { roomCode: multiplayerRoom.code, tradeId, accept },
      (res: any) => {
        if (res?.error) showToast(res.error);
      }
    );
  };

  const handleExtendTrade = () => {
    if (!isMultiplayer || !multiplayerRoom || !isHost) return;
    getSocket().emit("trade:extend", { roomCode: multiplayerRoom.code });
  };

  const handleFinishTrade = () => {
    if (!isMultiplayer || !multiplayerRoom || !isHost) return;
    getSocket().emit("trade:finish_window", { roomCode: multiplayerRoom.code });
  };

  const handleSavePlayingXI = (xiPayload: {
    xi: string[];
    captain: string;
    wicketkeeper: string;
    impactPlayer: string;
  }) => {
    if (!isMultiplayer || !multiplayerRoom) return;
    getSocket().emit("xi:submit", {
      roomCode: multiplayerRoom.code,
      ...xiPayload,
    });
  };

  const handleSendChat = () => {
    if (!isMultiplayer || !multiplayerRoom || !chatInput.trim()) return;
    const socket = getSocket();
    socket.emit(
      "chat:message",
      { roomCode: multiplayerRoom.code, text: chatInput.trim() },
      (res: any) => {
        if (res?.success) setChatInput("");
      }
    );
  };

  useEffect(() => {
    if (!isMultiplayer || !multiplayerRoom) return;
    const socket = getSocket();

    const handleTimerTick = ({ timer: serverTimer }: { timer: number }) => {
      setTimer(serverTimer);
      if (serverTimer > 0 && serverTimer <= 3) {
        playAuctionSound("tick", soundMutedRef.current);
      }
    };

    const handleBidUpdated = (data: {
      bid: number;
      bidder: string;
      bidderName: string;
      timer: number;
      commentary: string[];
      passedTeams?: string[];
    }) => {
      setBid(data.bid);
      setCurrentBidder(data.bidder);
      setTimer(data.timer);
      setHasBid(true);
      if (data.passedTeams) setPassedTeams(data.passedTeams);
      if (data.commentary) setCommentary(data.commentary);
      playAuctionSound("bid", soundMutedRef.current);
      if (data.bidder === myTeamNameRef.current) hapticPulse(12);
    };

    const handlePlayerSold = (data: {
      player: any;
      price: number;
      winnerTeam: string;
      winnerName: string;
      teams: any[];
      commentary: string[];
      highlights?: any;
    }) => {
      setSold(true);
      setRtmState(null);
      setIsPaused(false);
      setSoldPlayer({ ...data.player, price: data.price });
      setCurrentBidder(data.winnerTeam);
      if (data.teams) setTeams(attachUserFlag(data.teams));
      if (data.commentary) setCommentary(data.commentary);
      if (data.highlights) setAuctionHighlights(data.highlights);
      playAuctionSound("gavel", soundMutedRef.current);
      hapticPulse([25, 35, 25]);
    };

    const handlePlayerUnsold = (data: {
      player: any;
      unsoldPlayers: any[];
      commentary: string[];
    }) => {
      setSold(true);
      setRtmState(null);
      setIsPaused(false);
      setSoldPlayer({ ...data.player, price: "UNSOLD" });
      setCurrentBidder(null);
      if (data.unsoldPlayers) setUnsoldPlayers(data.unsoldPlayers);
      if (data.commentary) setCommentary(data.commentary);
    };

    const handleSetIntro = (data: { nextSet: string }) => {
      setSold(false);
      setSoldPlayer(null);
      setCurrentSet(data.nextSet);
      setShowSetIntro(true);
      if (setIntroTimeoutRef.current) clearTimeout(setIntroTimeoutRef.current);
      setIntroTimeoutRef.current = setTimeout(() => {
        setShowSetIntro(false);
      }, 3100);
    };

    const handleNextPlayer = (data: {
      currentIndex: number;
      player: any;
      bid: number;
      teams: any[];
      passedTeams?: string[];
    }) => {
      if (setIntroTimeoutRef.current) {
        clearTimeout(setIntroTimeoutRef.current);
        setIntroTimeoutRef.current = null;
      }
      setShowSetIntro(false);
      setSold(false);
      setSoldPlayer(null);
      setIsPaused(false);
      setIndex(data.currentIndex);
      setBid(formatCr(data.bid));
      setCurrentBidder(null);
      setHasBid(false);
      setPassedTeams(data.passedTeams || []);
      setTimer(roomMaxTimer);
      bidInFlightRef.current = false;
      if (data.teams) setTeams(attachUserFlag(data.teams));
    };

    const handlePassedUpdated = (data: { passedTeams: string[] }) => {
      setPassedTeams(data.passedTeams || []);
    };

    const handlePausedState = (data: { paused: boolean; commentary?: string[] }) => {
      setIsPaused(!!data.paused);
      if (data.commentary) setCommentary(data.commentary);
    };

    const handleAcceleratedStarted = (data: {
      playerPool: any[];
      currentIndex: number;
      player: any;
      bid: number;
      teams: any[];
      commentary: string[];
      unsoldPlayers: any[];
    }) => {
      if (setIntroTimeoutRef.current) {
        clearTimeout(setIntroTimeoutRef.current);
        setIntroTimeoutRef.current = null;
      }
      setShowSetIntro(false);
      setAuctionEnded(false);
      setSold(false);
      setSoldPlayer(null);
      setIsPaused(false);
      setIsAcceleratedRound(true);
      setPlayers(data.playerPool || []);
      setIndex(data.currentIndex || 0);
      setBid(formatCr(data.bid));
      setCurrentBidder(null);
      setHasBid(false);
      setPassedTeams([]);
      setTimer(roomMaxTimer);
      bidInFlightRef.current = false;
      if (data.teams) setTeams(attachUserFlag(data.teams));
      if (data.unsoldPlayers) setUnsoldPlayers(data.unsoldPlayers);
      if (data.commentary) setCommentary(data.commentary);
    };

    const handleAuctionCompleted = (data: {
      teams: any[];
      unsoldPlayers: any[];
      highlights?: any;
      isAcceleratedRound?: boolean;
    }) => {
      if (setIntroTimeoutRef.current) {
        clearTimeout(setIntroTimeoutRef.current);
        setIntroTimeoutRef.current = null;
      }
      setShowSetIntro(false);
      setSold(false);
      setSoldPlayer(null);
      setIsPaused(false);
      setAuctionEnded(true);
      if (data.teams) {
        const normalized = attachUserFlag(data.teams);
        setTeams(normalized);
        if (!isSpectatorRef.current && multiplayerRoomRef.current?.code) {
          const myFinishedTeam = normalized.find((t: any) => t.isUser);
          if (myFinishedTeam) {
            saveMultiplayerSession({
              roomCode: multiplayerRoomRef.current.code,
              teamName: myFinishedTeam.name,
              finalPurse: formatCr(myFinishedTeam.purse),
              startingPurse: multiplayerRoomRef.current?.settings?.purse ?? 120,
              squad: myFinishedTeam.squad || [],
              teamsData: normalized,
            });
          }
        }
      }
      if (data.unsoldPlayers) setUnsoldPlayers(data.unsoldPlayers);
      if (data.highlights) setAuctionHighlights(data.highlights);
      if (typeof data.isAcceleratedRound === "boolean") {
        setIsAcceleratedRound(data.isAcceleratedRound);
      }
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("auction_active_room");
      }
    };

    const handleRoomUpdated = (updatedRoom: any) => {
      const cid = getClientId();
      if (updatedRoom?.hostClientId) {
        setIsHost(updatedRoom.hostClientId === cid);
      }
    };

    const handleChatMessage = (msg: any) => {
      setChatMessages((prev) => [...prev.slice(-49), msg]);
    };

    const handleReactionReceived = (reactionData: any) => {
      setActiveReactions((prev) => [...prev.slice(-3), reactionData]);
      setTimeout(() => {
        setActiveReactions((prev) =>
          prev.filter((r) => r.id !== reactionData.id)
        );
      }, 3000);
    };

    const handleDisconnect = () => {
      bidInFlightRef.current = false;
    };

    const handleClaimTick = ({ claimTimer: ct }: { claimTimer: number }) => {
      setClaimTimer(ct);
    };

    const handleClaimsUpdated = (data: {
      claims: Record<string, string>;
      teams: any[];
    }) => {
      setClaims(data.claims || {});
      if (data.teams) setTeams(attachUserFlag(data.teams));
    };

    const handleAuctionStartedLive = (data: any) => {
      setIsClaiming(false);
      setRtmState(null);
      if (data.playerPool) setPlayers(data.playerPool);
      setIndex(data.currentIndex || 0);
      setBid(formatCr(data.bid));
      setCurrentBidder(null);
      setHasBid(false);
      setPassedTeams(data.passedTeams || []);
      if (data.claims) setClaims(data.claims);
      if (data.teams) setTeams(attachUserFlag(data.teams));
      if (data.commentary) setCommentary(data.commentary);
      setTimer(roomMaxTimer);
    };

    const handleRtmState = (state: any) => {
      setRtmState(state || null);
    };

    const handleTradeStarted = (data: {
      tradeTimer: number;
      trades: any[];
      teams: any[];
    }) => {
      setIsTrading(true);
      setTradeTimer(data.tradeTimer ?? 300);
      if (data.trades) setTrades(data.trades);
      if (data.teams) setTeams(attachUserFlag(data.teams));
    };

    const handleTradeTick = ({ tradeTimer: tt }: { tradeTimer: number }) => {
      setTradeTimer(tt);
    };

    const handleTradeUpdated = (data: {
      trades: any[];
      teams: any[];
      acceptedTrade?: any;
      commentary?: string[];
    }) => {
      if (data.trades) setTrades(data.trades);
      if (data.teams) setTeams(attachUserFlag(data.teams));
      if (data.commentary) setCommentary(data.commentary);
      if (data.acceptedTrade) {
        showToast(
          `Trade completed: ${data.acceptedTrade.fromTeam} and ${data.acceptedTrade.toTeam}`
        );
      }
    };

    const handleTradeEnded = (data: { teams: any[]; trades: any[] }) => {
      setIsTrading(false);
      if (data.teams) setTeams(attachUserFlag(data.teams));
      if (data.trades) setTrades(data.trades);
      if (!isSpectatorRef.current) {
        setShowTournamentModal(true);
      }
    };

    const handleXiUpdated = (data: { teams: any[] }) => {
      if (data.teams) setTeams(attachUserFlag(data.teams));
    };

    socket.on("disconnect", handleDisconnect);
    socket.on("auction:claim_tick", handleClaimTick);
    socket.on("auction:claims_updated", handleClaimsUpdated);
    socket.on("auction:started", handleAuctionStartedLive);
    socket.on("auction:rtm_state", handleRtmState);
    socket.on("trade:window_started", handleTradeStarted);
    socket.on("trade:tick", handleTradeTick);
    socket.on("trade:updated", handleTradeUpdated);
    socket.on("trade:window_ended", handleTradeEnded);
    socket.on("xi:updated", handleXiUpdated);
    socket.on("auction:timer_tick", handleTimerTick);
    socket.on("auction:bid_updated", handleBidUpdated);
    socket.on("auction:player_sold", handlePlayerSold);
    socket.on("auction:player_unsold", handlePlayerUnsold);
    socket.on("auction:set_intro", handleSetIntro);
    socket.on("auction:next_player", handleNextPlayer);
    socket.on("auction:passed_updated", handlePassedUpdated);
    socket.on("auction:paused_state", handlePausedState);
    socket.on("auction:accelerated_started", handleAcceleratedStarted);
    socket.on("auction:completed", handleAuctionCompleted);
    socket.on("room:updated", handleRoomUpdated);
    socket.on("chat:message_received", handleChatMessage);
    socket.on("chat:reaction_received", handleReactionReceived);

    return () => {
      socket.off("disconnect", handleDisconnect);
      socket.off("auction:claim_tick", handleClaimTick);
      socket.off("auction:claims_updated", handleClaimsUpdated);
      socket.off("auction:started", handleAuctionStartedLive);
      socket.off("auction:rtm_state", handleRtmState);
      socket.off("trade:window_started", handleTradeStarted);
      socket.off("trade:tick", handleTradeTick);
      socket.off("trade:updated", handleTradeUpdated);
      socket.off("trade:window_ended", handleTradeEnded);
      socket.off("xi:updated", handleXiUpdated);
      socket.off("auction:timer_tick", handleTimerTick);
      socket.off("auction:bid_updated", handleBidUpdated);
      socket.off("auction:player_sold", handlePlayerSold);
      socket.off("auction:player_unsold", handlePlayerUnsold);
      socket.off("auction:set_intro", handleSetIntro);
      socket.off("auction:next_player", handleNextPlayer);
      socket.off("auction:passed_updated", handlePassedUpdated);
      socket.off("auction:paused_state", handlePausedState);
      socket.off("auction:accelerated_started", handleAcceleratedStarted);
      socket.off("auction:completed", handleAuctionCompleted);
      socket.off("room:updated", handleRoomUpdated);
      socket.off("chat:message_received", handleChatMessage);
      socket.off("chat:reaction_received", handleReactionReceived);
    };
  }, [isMultiplayer, multiplayerRoom, roomMaxTimer]);

  useEffect(() => {
    if (!auctionStarted || auctionEnded || showSetIntro || sold || isMultiplayer) return;
    if (timer <= 0) {
      sellPlayer();
      return;
    }
    const interval = setInterval(() => {
      setTimer((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timer, auctionStarted, auctionEnded, showSetIntro, sold, isMultiplayer]);

  useEffect(() => {
    if (
      !auctionStarted ||
      teams.length === 0 ||
      auctionEnded ||
      showSetIntro ||
      sold ||
      players.length === 0 ||
      isMultiplayer
    )
      return;
    const player = players[index];
    if (!player) return;
    const aiTeams = teams.filter((t) => !t.isUser);
    const ai = aiTeams[Math.floor(Math.random() * aiTeams.length)];
    if (!ai || !canAddPlayer(ai, player)) return;
    if (currentBidder === ai.name) return;

    const increment = hasBid ? getNextIncrement(bid) : 0;
    const nextBidValue = +(bid + increment).toFixed(2);
    if (getMaxSafeBid(ai) < nextBidValue) return;

    let maxLimit = player.base * 2;
    if (player.rating >= 95) {
      maxLimit =
        player.base >= 10 ? 24 + Math.random() * 5 : 14 + Math.random() * 3;
    } else if (player.rating >= 92) {
      maxLimit =
        player.base >= 8 ? 16 + Math.random() * 4 : 11 + Math.random() * 2;
    } else if (player.rating >= 88) {
      maxLimit = 9 + Math.random() * 2;
    } else if (player.rating >= 85) {
      maxLimit = 7 + Math.random() * 2;
    } else {
      maxLimit = player.base * 3.5;
    }

    let chance = 0.25;
    if (player.base === 2) chance += 0.2;
    else if (player.base === 1) chance += 0.1;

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
      chance += 0.35;
      maxLimit += 1.5;
    }

    const highSpentPlayersInRoom = teams
      .flatMap((t) => t.squad)
      .filter((p: any) => p.price >= 18).length;
    if (highSpentPlayersInRoom >= 3 && index < players.length * 0.4) {
      maxLimit *= 0.75;
      chance -= 0.15;
    }

    const totalAuctionProgress = index / players.length;
    let isPanicMode = false;
    if (totalAuctionProgress >= 0.65) {
      const isShortOnRole =
        (player.role === "Batsman" && count < 5) ||
        (player.role === "Bowler" && count < 4) ||
        (player.role === "All-rounder" && count < 4) ||
        (player.role === "Wicketkeeper" && count < 2);
      if (isShortOnRole) {
        isPanicMode = true;
        chance += 0.5;
        maxLimit = Math.min(ai.purse - neededPlayers * 0.5, maxLimit + 5);
      }
    }

    const sortedPurses = [...teams].sort((a, b) => b.purse - a.purse);
    const top3Teams = sortedPurses.slice(0, 3).map((t) => t.name);
    const isAmirAI = top3Teams.includes(ai.name);
    const isRoomGareeb =
      sortedPurses.filter((t: any) => t.name !== ai.name)[0]?.purse < 35;
    if (isAmirAI && isRoomGareeb && ai.purse > 65 && !isPanicMode) {
      maxLimit += 3.5;
      chance += 0.2;
    }

    if (bid >= maxLimit) return;
    if (Math.random() < 0.2) return;

    const delay = timer <= 3 ? Math.random() * 400 : 700 + Math.random() * 800;
    const timeout = setTimeout(() => {
      if (sold || sellingRef.current) return;
      const willBid = Math.random() < chance;
      if (willBid && getMaxSafeBid(ai) >= nextBidValue) {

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

        setBid(nextBidValue);
        setCurrentBidder(ai.name);
        setTimer(10);
        setHasBid(true);
        playAuctionSound("bid", soundMutedRef.current);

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
  }, [bid, index, timer, currentBidder, hasBid, sold, showSetIntro, auctionStarted, teams, players, isMultiplayer]);

  const increaseBid = () => {
    if (isMultiplayer && multiplayerRoom) {
      if (sold || showSetIntro || isPaused || isSpectator || bidInFlightRef.current) return;
      bidInFlightRef.current = true;
      const safetyTimer = setTimeout(() => {
        bidInFlightRef.current = false;
      }, 2500);
      const socket = getSocket();
      socket.emit(
        "auction:place_bid",
        {
          roomCode: multiplayerRoom.code,
        },
        (res: any) => {
          clearTimeout(safetyTimer);
          bidInFlightRef.current = false;
          if (!res?.success && res?.error) {
            showToast(res.error);
          }
        }
      );
      return;
    }

    const myTeam = teams.find((t) => t.isUser);
    if (!myTeam || showSetIntro || sold || sellingRef.current) return;
    if (currentBidder === myTeam.name) return;

    const currentPlayer = players[index];
    if (!currentPlayer) return;
    if (!canAddPlayer(myTeam, currentPlayer)) {
      showToast("Squad limit (15) or overseas limit (4 max) reached!");
      return;
    }

    const increment = hasBid ? getNextIncrement(bid) : 0;
    const nextBidValue = +(bid + increment).toFixed(2);
    const maxSafe = getMaxSafeBid(myTeam);

    if (myTeam.purse < nextBidValue || maxSafe < nextBidValue) {
      showToast(`Max safe bid is ₹${maxSafe} Cr (reserving ₹0.2 Cr/XI slot)`);
      return;
    }

    let userTemplate =
      "{bidder} steps up to the challenge with a bid of ₹{bid} Cr!";
    if (timer <= 3)
      userTemplate =
        "LAST SECOND PADDLE! {bidder} strikes back at ₹{bid} Cr!";
    else if (nextBidValue >= currentPlayer.base * 2.5)
      userTemplate =
        "The {bidder} isn't backing down! Bid raised to ₹{bid} Cr!";

    logCommentary(
      parseTemplate(userTemplate, { bidder: myTeam.name, bid: nextBidValue })
    );

    setBid(nextBidValue);
    setCurrentBidder(myTeam.name);
    setTimer(10);
    setHasBid(true);
    playAuctionSound("bid", soundMutedRef.current);
    hapticPulse(12);

    saveSnapshot({
      bidOverride: nextBidValue,
      bidderOverride: myTeam.name,
      timerOverride: 10,
    });
  };

  const sellPlayer = () => {
    if (sellingRef.current || sold) return;
    const current = players[index];
    if (!current) return;
    sellingRef.current = true;
    setSold(true);

    let nextTeamsSnapshot = teams;
    let nextUnsold = unsoldPlayers;

    if (hasBid && currentBidder) {
      setSoldPlayer({ ...current, price: bid });
      playAuctionSound("gavel", soundMutedRef.current);
      hapticPulse([25, 35, 25]);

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

    const nextIndex = index + 1;
    const isEnding = nextIndex >= players.length;

    saveSnapshot({
      teamsSnapshot: nextTeamsSnapshot,
      indexOverride: nextIndex,
      unsoldOverride: nextUnsold,
      bidOverride: players[nextIndex]?.base || 2,
      bidderOverride: null,
      timerOverride: 10,
      statusOverride: isEnding ? "completed" : "active",
    });

    const updatePlayerState = (targetIndex: number) => {
      sellingRef.current = false;
      setIndex(targetIndex);
      setBid(formatCr(players[targetIndex]?.base || 2));
      setSold(false);
      setSoldPlayer(null);
      setTimer(10);
      setHasBid(false);
      setCurrentBidder(null);
    };

    if (singlePlayerTimeoutRef.current) clearTimeout(singlePlayerTimeoutRef.current);
    singlePlayerTimeoutRef.current = setTimeout(() => {
      if (isEnding) {
        sellingRef.current = false;
        setAuctionEnded(true);
        setSold(false);
        setSoldPlayer(null);
        return;
      }

      const nextPlayer = players[nextIndex];
      const prevPlayer = players[index];

      const nextSetLabel = nextPlayer.set || nextPlayer.role;
      const prevSetLabel = prevPlayer.set || prevPlayer.role;

      if (nextSetLabel !== prevSetLabel) {
        setCurrentSet(nextSetLabel);
        setShowSetIntro(true);
        setSold(false);
        setSoldPlayer(null);

        if (setIntroTimeoutRef.current) clearTimeout(setIntroTimeoutRef.current);
        setIntroTimeoutRef.current = setTimeout(() => {
          setShowSetIntro(false);
          updatePlayerState(nextIndex);
          logCommentary(
            `A brand new set is underway! Up next: ${nextSetLabel}.`
          );
        }, 3200);
      } else {
        updatePlayerState(nextIndex);
      }
    }, 2000);
  };

  const startBriefingFlow = () => {
    const team = teamsUI.find((t) => t.code === selectedTeamUI);
    if (team) {
      setSelectedTeam(team.name);
      setShowBriefing(true);
    }
  };

  const commenceAuction = async () => {
    setShowBriefing(false);
    setIsCountingDown(true);
    setCountdownNum(3);

    const newSeed =
      Date.now().toString(36) + Math.random().toString(36).slice(2);
    const pool = buildPlayerPool(newSeed);
    setSeed(newSeed);
    setPlayers(pool);
    setIndex(0);
    setBid(formatCr(pool[0]?.base || 2));
    setHasBid(false);
    setCurrentBidder(null);
    setTimer(10);
    setSold(false);
    setSoldPlayer(null);
    setUnsoldPlayers([]);
    sellingRef.current = false;

    if (authUser && selectedTeam) {
      // FIX 2: Pass 'teams' array so the database is populated accurately from the start
      const id = await createGameSession(
        selectedTeam,
        pool.map((p) => p.name),
        teams
      );
      setSessionId(id);
    }

    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    let remaining = 3;
    countdownIntervalRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (countdownIntervalRef.current) {
          clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }
        setIsCountingDown(false);
        setAuctionStarted(true);
        setCountdownNum(3);
      } else {
        setCountdownNum(remaining);
      }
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

    const clampedIndex = Math.max(0, sess.player_index || 0);
    const restoredEnded = clampedIndex >= reconstructedPool.length;
    setIndex(Math.min(clampedIndex, Math.max(0, reconstructedPool.length - 1)));
    setBid(
      formatCr(
        sess.current_bid && sess.current_bid > 0
          ? sess.current_bid
          : reconstructedPool[clampedIndex]?.base || 2
      )
    );
    setCurrentBidder(sess.current_bidder || null);
    setHasBid(!!sess.current_bidder);
    setTimer(sess.timer_value || 10);
    setUnsoldPlayers(sess.unsold_players || []);
    setCurrentSet(reconstructedPool[clampedIndex]?.role || "");
    setSold(false);
    setSoldPlayer(null);
    sellingRef.current = false;
    setAuctionEnded(restoredEnded);
    setShowSetIntro(false);
    setShowBriefing(false);
    setIsCountingDown(false);
    setCommentary([
      `Resumed your auction — player ${clampedIndex + 1} of ${reconstructedPool.length}.`,
    ]);
    setAuctionStarted(true);
    setIsResuming(false);
  };

  const userTeam = isSpectator
    ? undefined
    : teams.find(
      (t) =>
        t.isUser ||
        (isMultiplayer && (t.name === selectedTeam || t.code === selectedTeamUI))
    );

  const maxSafeBid = getMaxSafeBid(userTeam);

  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => { });
  useEffect(() => {
    keyHandlerRef.current = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable ||
        showTeamsModal ||
        showUnsoldModal ||
        showReq ||
        showProfileModal ||
        showTournamentModal ||
        showSquadCardModal ||
        showMultiplayerModal
      ) {
        return;
      }
      if (!auctionStarted || auctionEnded || showSetIntro) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!sold && !isPaused && !isSpectator && currentBidder !== userTeam?.name) {
          increaseBid();
        }
      } else if ((e.key === "p" || e.key === "P") && isMultiplayer) {
        if (!sold && !isPaused && !isSpectator && currentBidder !== userTeam?.name) {
          handlePassBid();
        }
      }
    };
  });

  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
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

  const glass =
    "bg-white/60 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]";
  const glassDim = "bg-white/40 backdrop-blur-xl border border-white/60";
  const pageBg =
    "min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30";

  if (authLoading || isResuming) {
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 flex items-center justify-center"
        style={fontStyle}
      >
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!selectedTeam) {
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 text-gray-900 flex items-center justify-center p-4 sm:p-5 relative overflow-hidden"
        style={fontStyle}
      >
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-amber-200/25 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-blue-200/25 blur-[120px]" />
          <div
            className="absolute top-1/3 left-1/3 w-[400px] h-[400px] rounded-full blur-[100px] transition-all duration-700"
            style={{
              backgroundColor: hoveredTeamUI
                ? `${teamColors[
                teamsUI.find((t) => t.code === hoveredTeamUI)?.name ||
                ""
                ]
                }18`
                : `${activeColor}18`,
            }}
          />
        </div>

        <div className="relative z-10 w-full max-w-xl">
          <div className="absolute -top-2 right-0">
            <button
              onClick={() => setShowProfileModal(true)}
              className={`${glass} rounded-2xl px-3 py-2 flex items-center gap-2 text-[11px] font-semibold text-gray-600 hover:text-gray-900 transition-all hover:scale-[1.02] active:scale-[0.98]`}
            >
              <div
                className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden"
                style={{
                  background: authUser.user_metadata?.avatar_team
                    ? "#fff"
                    : "linear-gradient(135deg, #fbbf24, #f97316)",
                }}
              >
                {authUser.user_metadata?.avatar_team &&
                  teamLogos[authUser.user_metadata.avatar_team] ? (
                  <img
                    src={teamLogos[authUser.user_metadata.avatar_team]}
                    className="w-4 h-4 object-contain"
                    alt=""
                  />
                ) : (
                  <span className="text-white font-bold text-[8px] uppercase">
                    {(playerName.trim() || authUser.user_metadata?.username || "C")[0]}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline max-w-[80px] truncate">
                {playerName.trim() || authUser.user_metadata?.username || "Captain"}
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
              IPL Auction 2026
            </p>
            <h1 className="text-[28px] sm:text-[38px] font-bold text-gray-900 leading-[1.05] tracking-[-0.04em] mb-2">
              Pick your franchise.
            </h1>
            <p className="text-[14px] sm:text-[15px] text-gray-500 font-normal">
              Build your dream squad. Rule the auction.
            </p>
          </div>

          <div className="mb-6 sm:mb-8 text-left relative">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-[12px] font-semibold uppercase tracking-[0.04em]">
                Your name
              </label>
              {playerName.trim() !== "" && (
                <span className="text-[9px] font-black text-gray-400 tracking-widest uppercase">
                  Welcome Captain.
                </span>
              )}
            </div>
            <input
              placeholder="Enter your name"
              value={playerName}
              onChange={(e) => {
                const val = e.target.value;
                setPlayerName(val);
                if (typeof window !== "undefined") {
                  try {
                    localStorage.setItem("auction_captain_name", val);
                  } catch {
                    // Ignore storage errors
                  }
                }
                updateLocalName(val);
              }}
              className="w-full bg-white/60 backdrop-blur-xl border border-white/80 rounded-2xl px-5 py-4 text-[15px] text-gray-900 placeholder-gray-400 outline-none transition-all shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
              style={{
                ...fontStyle,
                borderColor:
                  playerName.trim() !== "" ? `${activeColor}44` : "",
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
                    onClick={() => setSelectedTeamUI(team.code)}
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
                      className={`absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 transition-opacity duration-300 ${isHovered || active ? "opacity-[0.06]" : ""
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
              {isFormValid ? "Start Auction." : "Awaiting Signatures"}
            </button>
            <button
              onClick={() => setShowMultiplayerModal(true)}
              className={`${glass} rounded-2xl px-4 sm:px-5 py-4 text-[13px] sm:text-[14px] text-gray-500 hover:text-gray-800 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]`}
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Multiplayer</span>
            </button>
          </div>
        </div>

        {showMultiplayerModal && (
          <MultiplayerModal
            defaultPlayerName={playerName}
            initialRoomCode={inviteRoomCode}
            initialTeamCode={selectedTeamUI || "MI"}
            onClose={() => setShowMultiplayerModal(false)}
            onAuctionStart={handleMultiplayerAuctionStart}
          />
        )}

        {showProfileModal && (
          <ProfileModal
            onClose={() => setShowProfileModal(false)}
            onResume={resumeSession}
            onNameChange={handleProfileNameChange}
            onOpenTournamentFromHistory={handleOpenTournamentFromHistory}
          />
        )}
        {showTournamentModal && historyTournamentOverride && (
          <TournamentModal
            userTeam={historyTournamentOverride.userTeam}
            allTeams={historyTournamentOverride.allTeams}
            onClose={() => {
              setShowTournamentModal(false);
              setHistoryTournamentOverride(null);
            }}
          />
        )}
      </div>
    );
  }

  if (showBriefing) {
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50/40 to-emerald-50/30 text-gray-900 p-4 sm:p-6 md:p-12 overflow-y-auto selection:bg-amber-500/20 flex flex-col justify-between"
        style={fontStyle}
      >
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
                welcome captain.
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
                desc: "9 intelligent AI bots are programmed to steal your players. Beware of the Last-Second Snatch in the final 2 seconds.",
              },
              {
                icon: Laptop,
                color: "blue",
                glow: "#3b82f6",
                title: "Dev Note",
                desc: "Built by a fan, for the fans. Your progress now saves automatically — close the tab anytime and resume later from your profile.",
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
                <span className="flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-amber-500" />
                  Marquee → Bat → Wk → All → Bowl
                </span>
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

  const roleBadgeClass =
    player?.role === "Batsman"
      ? "bg-blue-50 text-blue-700 border border-blue-200/80"
      : player?.role === "Bowler"
        ? "bg-red-50 text-red-700 border border-red-200/80"
        : player?.role === "All-rounder"
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
          : "bg-amber-50 text-amber-800 border border-amber-200/80";

  const ratingBarColor =
    player?.rating >= 92
      ? "#22c55e"
      : player?.rating >= 85
        ? "#f59e0b"
        : "#ef4444";

  return (
    <>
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

        <div className="max-w-[1400px] mx-auto mb-3 sm:mb-4">
          <div className="hidden lg:flex items-center justify-between">
            <div
              className={`${glass} rounded-2xl flex items-stretch overflow-hidden`}
            >
              <div className="px-5 py-2.5 border-r border-black/[0.06]">
                <span className="text-[9px] text-gray-400 font-bold uppercase tracking-[0.12em] block mb-0.5">
                  {isSpectator ? "Mode" : "Purse"}
                </span>
                <span className="text-emerald-600 font-bold text-lg leading-tight">
                  {isSpectator ? "Spectator" : `₹${userTeam?.purse} Cr`}
                </span>
              </div>
              <div className="px-5 py-2 border-r border-black/[0.06] flex items-center">
                <CircularTimerSm timer={timer} maxTime={roomMaxTimer} />
              </div>
              {[
                {
                  label: "Requirements",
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
            <div className="flex items-center gap-2">
              {isMultiplayer && multiplayerRoom && (
                <div className={`${glass} h-10 pl-3 pr-1.5 rounded-xl flex items-center gap-2`}>
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${isPaused ? "bg-amber-500" : "bg-emerald-500"}`}
                  />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-400 leading-none">
                    Room
                  </span>
                  <span className="text-[12px] font-bold tracking-[0.08em] text-gray-900 leading-none">
                    {multiplayerRoom.code}
                  </span>
                  {isHost && !auctionEnded && (
                    <div className="ml-0.5 pl-1 h-6 border-l border-black/[0.08] flex items-center">
                      <button
                        onClick={handleTogglePause}
                        title={isPaused ? "Resume Auction" : "Pause Auction"}
                        className="w-7 h-7 rounded-lg text-gray-500 hover:bg-black/[0.05] hover:text-gray-900 flex items-center justify-center transition"
                      >
                        {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={handleSkipLot}
                        title="Hammer / Skip Lot Now"
                        className="w-7 h-7 rounded-lg text-gray-500 hover:bg-black/[0.05] hover:text-gray-900 flex items-center justify-center transition"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
              <button
                onClick={() =>
                  setSoundMuted((m) => {
                    const next = !m;
                    if (typeof window !== "undefined") {
                      try {
                        localStorage.setItem("auction_sound_muted", String(next));
                      } catch {
                        // Ignore storage errors
                      }
                    }
                    return next;
                  })
                }
                title={soundMuted ? "Unmute Audio Cues" : "Mute Audio Cues"}
                className={`${glass} h-10 w-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-900 transition`}
              >
                {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <div className={`${glass} h-10 px-3 rounded-xl flex items-center gap-2`}>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-400 leading-none">
                  Set
                </span>
                <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-gray-900 leading-none">
                  {player?.set || player?.role}
                </span>
              </div>
              {authUser && (
                <button
                  onClick={() => setShowProfileModal(true)}
                  className={`${glass} h-10 rounded-xl px-3 flex items-center gap-2 text-[11px] font-semibold text-gray-600 hover:text-gray-900 transition-all hover:scale-[1.02] active:scale-[0.98]`}
                >
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden"
                    style={{
                      background: authUser.user_metadata?.avatar_team
                        ? "#fff"
                        : "linear-gradient(135deg, #fbbf24, #f97316)",
                    }}
                  >
                    {authUser.user_metadata?.avatar_team &&
                      teamLogos[authUser.user_metadata.avatar_team] ? (
                      <img
                        src={teamLogos[authUser.user_metadata.avatar_team]}
                        className="w-4 h-4 object-contain"
                        alt=""
                      />
                    ) : (
                      <span className="text-white font-bold text-[8px] uppercase">
                        {(playerName.trim() || authUser.user_metadata?.username || "C")[0]}
                      </span>
                    )}
                  </div>
                  <User className="w-3.5 h-3.5 opacity-50" />
                </button>
              )}
            </div>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <div className={`${glass} rounded-xl flex flex-1 overflow-hidden`}>
              <div className="px-3 py-2 border-r border-black/[0.06] flex-1">
                <span className="text-[8px] text-gray-400 font-bold uppercase tracking-widest block">
                  {isSpectator ? "Mode" : "Purse"}
                </span>
                <span className="text-emerald-600 font-bold text-sm leading-tight">
                  {isSpectator ? "Spectator" : `₹${userTeam?.purse} Cr`}
                </span>
              </div>
              <div className="px-2 py-1.5 border-r border-black/[0.06] flex items-center justify-center">
                <CircularTimerSm timer={timer} maxTime={roomMaxTimer} />
              </div>
            </div>
            <div className="flex gap-1.5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                onClick={() => setShowReq(true)}
                className={`${glassDim} flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-800 transition`}
              >
                <ClipboardList className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setShowTeamsModal(true);
                  setViewingTeam(null);
                }}
                className={`${glassDim} flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-800 transition`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowUnsoldModal(true)}
                className={`${glassDim} flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-800 transition`}
              >
                <Zap className="w-4 h-4" />
              </button>
              <button
                onClick={() =>
                  setSoundMuted((m) => {
                    const next = !m;
                    if (typeof window !== "undefined") {
                      try {
                        localStorage.setItem("auction_sound_muted", String(next));
                      } catch {
                        // Ignore storage errors
                      }
                    }
                    return next;
                  })
                }
                className={`${glassDim} flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-800 transition`}
              >
                {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              {authUser && (
                <button
                  onClick={() => setShowProfileModal(true)}
                  className={`${glassDim} flex-shrink-0 h-10 w-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-800 transition`}
                >
                  <User className="w-4 h-4" />
                </button>
              )}
              {isMultiplayer && multiplayerRoom && (
                <div className={`${glass} flex-shrink-0 h-10 pl-2.5 pr-1 rounded-xl flex items-center gap-1.5`}>
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isPaused ? "bg-amber-500" : "bg-emerald-500"}`} />
                  <span className="text-gray-900 text-[11px] font-bold tracking-[0.08em] leading-none">
                    {multiplayerRoom.code}
                  </span>
                  {isHost && !auctionEnded && (
                    <div className="pl-1 h-6 border-l border-black/[0.08] flex items-center">
                      <button
                        onClick={handleTogglePause}
                        className="w-7 h-7 rounded-lg text-gray-500 hover:bg-black/[0.05] flex items-center justify-center"
                      >
                        {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={handleSkipLot}
                        className="w-7 h-7 rounded-lg text-gray-500 hover:bg-black/[0.05] flex items-center justify-center"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
              <div className={`${glass} flex-shrink-0 h-10 px-2.5 rounded-xl flex items-center gap-1.5`}>
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                <span className="text-gray-900 text-[11px] font-bold uppercase tracking-[0.06em] leading-none whitespace-nowrap">
                  {player?.set || player?.role}
                </span>
              </div>
            </div>
          </div>

          <div className="flex lg:hidden items-center gap-2 mt-2">
            <span className="text-[9px] text-gray-500 font-semibold whitespace-nowrap">
              player no. {index + 1}/{players.length}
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

        <div className="max-w-[1400px] mx-auto flex gap-3">
          {/* Scout sidebar */}
          <div
            className={`w-[200px] flex-col overflow-hidden rounded-2xl hidden lg:flex ${mobileTab === "scout"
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
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
            <div className="relative mb-3">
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
            <div className="flex-1 overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden space-y-3">
              {Object.entries(filteredPool).map(
                ([role, list]) =>
                  list.length > 0 && (
                    <div key={role}>
                      <h3 className="text-[9px] text-amber-600 font-black uppercase tracking-widest mb-1.5 border-l-2 border-amber-400 pl-2">
                        {role}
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
                          return (
                            <div
                              key={i}
                              className={`flex items-center justify-between py-1.5 border-b border-black/[0.05] ${isPlayerSold ? "opacity-40" : ""
                                }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[10px] text-gray-600 font-medium truncate">
                                  {p.name}
                                </span>
                                {isPlayerSold && (
                                  <span className="text-[9px] font-bold text-red-500 flex-shrink-0">
                                    ₹{soldPrice}Cr
                                  </span>
                                )}
                              </div>
                              {!isPlayerSold ? (
                                <button
                                  onClick={() => toggleFavorite(p.name)}
                                  className="transition-transform active:scale-125 flex-shrink-0 ml-1"
                                >
                                  <Star
                                    className={`w-3 h-3 ${favorites.includes(p.name)
                                      ? "text-amber-500 fill-amber-500"
                                      : "text-gray-300 hover:text-gray-500"
                                      }`}
                                  />
                                </button>
                              ) : (
                                <div className="w-3 h-3 flex-shrink-0" />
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

          <div
            className={`flex-1 flex-col items-center justify-center gap-3 hidden lg:flex ${mobileTab === "auction" ? "!flex" : ""
              }`}
          >
            {auctionEnded ? (
              <div
                className={`${glass} w-full max-w-lg p-8 sm:p-10 rounded-3xl text-center`}
              >
                <Trophy className="w-12 h-12 mx-auto mb-3 text-amber-500" />
                <h1 className="text-2xl font-bold mb-1.5 text-gray-900">
                  Auction Complete
                </h1>
                {!isSpectator && !isSquadValid && (
                  <div className="bg-red-50 border border-red-200 p-2.5 rounded-xl mb-4 text-red-600 text-xs font-medium">
                    Requirements Not Met
                  </div>
                )}
                <p className="text-[13px] text-gray-500 mb-5">
                  {isMultiplayer
                    ? "Compare squads or launch an Accelerated Round for unsold players."
                    : "Your squad has been saved to your profile."}
                </p>

                {isMultiplayer && auctionHighlights && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5 text-left">
                    {auctionHighlights.topBuy && (
                      <div className="bg-black/[0.03] border border-black/[0.06] rounded-2xl p-3">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                          Top Buy
                        </p>
                        <p className="text-xs font-bold text-gray-900 truncate mt-0.5">
                          {auctionHighlights.topBuy.playerName}
                        </p>
                        <p className="text-[11px] font-bold text-emerald-600">
                          ₹{auctionHighlights.topBuy.price} Cr
                        </p>
                      </div>
                    )}
                    {auctionHighlights.bestBargain && (
                      <div className="bg-black/[0.03] border border-black/[0.06] rounded-2xl p-3">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                          Best Value
                        </p>
                        <p className="text-xs font-bold text-gray-900 truncate mt-0.5">
                          {auctionHighlights.bestBargain.playerName}
                        </p>
                        <p className="text-[11px] font-bold text-amber-600">
                          {auctionHighlights.bestBargain.rating} ★ · ₹{auctionHighlights.bestBargain.price} Cr
                        </p>
                      </div>
                    )}
                    {auctionHighlights.longestWar && (
                      <div className="bg-black/[0.03] border border-black/[0.06] rounded-2xl p-3">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                          Biggest Bid War
                        </p>
                        <p className="text-xs font-bold text-gray-900 truncate mt-0.5">
                          {auctionHighlights.longestWar.playerName}
                        </p>
                        <p className="text-[11px] font-bold text-blue-600">
                          {auctionHighlights.longestWar.bidCount} bids
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-2.5">
                  {isMultiplayer && isHost && (
                    <button
                      onClick={handleStartTradeWindow}
                      className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs uppercase tracking-wider shadow-lg transition active:scale-95 flex items-center justify-center gap-2"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      Open 5-Min Trade Window
                    </button>
                  )}
                  {isMultiplayer && isHost && unsoldPlayers.length > 0 && !isAcceleratedRound && (
                    <button
                      onClick={handleStartUnsoldRound}
                      className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider shadow-lg transition active:scale-95 flex items-center justify-center gap-2"
                    >
                      <Zap className="w-4 h-4" />
                      Run Accelerated Unsold Round ({unsoldPlayers.length} players · 50% Base)
                    </button>
                  )}
                  {userTeam && userTeam.squad.length >= 11 && (
                    <button
                      onClick={() => setShowTournamentModal(true)}
                      className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:brightness-110 text-white font-black text-sm uppercase tracking-wider shadow-xl shadow-amber-500/30 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                    >
                      <Trophy className="w-5 h-5 fill-white" />
                      Take Squad to IPL Tournament!
                    </button>
                  )}
                  {userTeam && userTeam.squad.length > 0 && (
                    <button
                      onClick={() => setShowSquadCardModal(true)}
                      className="w-full py-3 rounded-2xl bg-[#0052ff] hover:bg-[#0043d1] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition active:scale-95"
                    >
                      <Download className="w-4 h-4" />
                      Download Squad Card
                    </button>
                  )}
                  <div className="flex gap-2">
                    {isMultiplayer ? (
                      <button
                        onClick={() => {
                          setShowTeamsModal(true);
                          setViewingTeam(null);
                        }}
                        className={`flex-1 ${glass} py-3 rounded-xl font-semibold text-xs text-gray-700 hover:scale-[1.02] transition`}
                      >
                        Compare All Squads
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowTournamentModal(true)}
                        className={`flex-1 ${glass} py-3 rounded-xl font-semibold text-xs text-amber-700 hover:scale-[1.02] transition flex items-center justify-center gap-1.5`}
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-600" />
                        Radar & Poster
                      </button>
                    )}
                    {authUser && (
                      <button
                        onClick={() => setShowProfileModal(true)}
                        className={`flex-1 ${glass} py-3 rounded-xl font-semibold text-xs text-gray-700 hover:scale-[1.02] transition`}
                      >
                        View Profile
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (typeof window !== "undefined") {
                          sessionStorage.removeItem("auction_active_room");
                          window.location.href = window.location.pathname;
                        }
                      }}
                      className="flex-1 bg-gray-900 text-white px-3 py-3 rounded-xl font-bold hover:scale-105 transition text-xs"
                    >
                      New Auction
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {teams.length > 0 && (
                  <div className={`${glass} w-full max-w-lg rounded-2xl px-3 py-2 flex items-center gap-1.5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}>
                    {teams.map((t: any) => {
                      const isLeading = currentBidder === t.name;
                      const isOut =
                        (isMultiplayer && passedTeams.includes(t.name)) ||
                        (player && !canAddPlayer(t, player));
                      const teamCode =
                        t.code ||
                        teamsUI.find((u) => u.name === t.name)?.code ||
                        t.name.slice(0, 3).toUpperCase();
                      return (
                        <div
                          key={t.name}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[10px] font-bold shrink-0 transition-all ${isLeading
                            ? "shadow-sm scale-[1.03]"
                            : isOut
                              ? "opacity-40 bg-black/[0.02] border-black/[0.04]"
                              : t.isUser
                                ? "bg-white/85 border-amber-300/80"
                                : "bg-white/60 border-white/80"
                            }`}
                          style={{
                            borderColor: isLeading ? teamColors[t.name] : undefined,
                            backgroundColor: isLeading ? `${teamColors[t.name]}15` : undefined,
                            color: isLeading ? teamColors[t.name] : "#374151",
                          }}
                          title={`${t.ownerName || t.name} · ${t.squad?.length || 0}/15 players · Safe max ₹${getMaxSafeBid(t)} Cr`}
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: teamColors[t.name] || "#9ca3af" }}
                          />
                          <span>{teamCode}</span>
                          <span className={`tabular-nums ${isOut ? "line-through" : "text-emerald-600"}`}>
                            ₹{formatCr(t.purse)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div
                  className={`w-full max-w-lg rounded-[32px] p-7 sm:p-9 text-center transition-all duration-500 ${glass}`}
                  style={{
                    boxShadow: isFavoriteActive
                      ? `0 0 0 3px #fef3c7, 0 20px 60px rgba(0,0,0,0.1), inset 0 1px 0 rgba(255,255,255,0.9)`
                      : currentBidder
                        ? `0 0 0 2px ${teamColors[currentBidder]}30, 0 20px 60px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.9)`
                        : `0 20px 60px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.9)`,
                  }}
                >
                  <div className="flex items-center justify-center gap-2 mb-4 flex-wrap">
                    {isFavoriteActive && (
                      <span className="h-7 w-7 inline-flex items-center justify-center rounded-lg bg-amber-50 border border-amber-200/80">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      </span>
                    )}
                    {isPaused && (
                      <span className="h-7 inline-flex items-center gap-1.5 px-2.5 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-semibold uppercase tracking-[0.12em] leading-none">
                        <Pause className="w-3 h-3 shrink-0" />
                        Paused by host
                      </span>
                    )}
                    {claims[player?.name] && (
                      <span className="h-7 inline-flex items-center gap-1 px-2.5 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-800 text-[10px] font-semibold uppercase tracking-[0.1em] leading-none">
                        <Shield className="w-3 h-3 shrink-0" />
                        RTM: {teams.find((t: any) => t.name === claims[player?.name])?.code || claims[player?.name]}
                      </span>
                    )}
                    <span
                      className={`h-7 inline-flex items-center px-2.5 rounded-lg text-[10px] font-semibold uppercase tracking-[0.12em] leading-none ${roleBadgeClass}`}
                    >
                      {player?.role}
                    </span>
                  </div>
                  <h1 className="text-[28px] sm:text-[38px] font-bold tracking-[-0.04em] text-gray-900 leading-tight mb-3">
                    {player?.name}
                  </h1>
                  <div className="flex items-center justify-center gap-2 flex-wrap mb-6">
                    <span className="bg-black/[0.05] border border-black/[0.07] px-3 py-1 rounded-full text-[10px] text-gray-600 font-semibold inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      {player?.rating} Rating
                    </span>
                    <span className="bg-black/[0.05] border border-black/[0.07] px-3 py-1 rounded-full text-[10px] text-gray-600 font-medium">
                      {player?.style}
                    </span>
                    <span className="bg-black/[0.05] border border-black/[0.07] px-3 py-1 rounded-full text-[10px] text-gray-700 font-semibold">
                      {player?.country}
                    </span>
                  </div>
                  <div className="mb-5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[9px] text-gray-400 font-semibold uppercase tracking-widest">
                        Player Rating
                      </span>
                      <span
                        className="text-[11px] font-bold tabular-nums"
                        style={{ color: ratingBarColor }}
                      >
                        {player?.rating}
                      </span>
                    </div>
                    <div className="w-full h-[3px] bg-black/[0.07] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${player?.rating ?? 0}%`,
                          backgroundColor: ratingBarColor,
                        }}
                      />
                    </div>
                  </div>
                  <div className="h-px bg-black/[0.06] mb-5" />
                  <div className="text-[10px] text-gray-400 font-semibold uppercase tracking-[0.12em] mb-1">
                    Current Bid
                  </div>
                  <div className="text-[52px] sm:text-[64px] font-bold text-emerald-600 tabular-nums tracking-[-0.05em] leading-none mb-5">
                    ₹{bid} Cr
                  </div>
                  <div
                    className="flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-2xl mb-6 transition-all duration-300"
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
                      className="text-[13px] font-semibold"
                      style={{
                        color: currentBidder
                          ? teamColors[currentBidder]
                          : "#9ca3af",
                      }}
                    >
                      {currentBidder
                        ? `${currentBidder} is leading`
                        : "Awaiting first bid…"}
                    </span>
                  </div>
                  {isMultiplayer && isSpectator ? (
                    <div className="w-full py-3.5 rounded-2xl bg-black/[0.04] border border-black/[0.06] text-gray-500 font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2">
                      <Eye className="w-4 h-4" /> Spectating Live
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={increaseBid}
                        disabled={currentBidder === userTeam?.name || sold || isPaused}
                        className="flex-1 py-4 rounded-2xl font-bold text-[15px] transition-all duration-300 active:scale-[0.98]"
                        style={{
                          background:
                            currentBidder === userTeam?.name
                              ? "linear-gradient(135deg, #d1fae5, #a7f3d0)"
                              : currentBidder
                                ? `linear-gradient(135deg, ${teamColors[currentBidder]}, ${teamColors[currentBidder]}cc)`
                                : "linear-gradient(135deg, #f59e0b, #ea580c)",
                          color:
                            currentBidder === userTeam?.name ? "#065f46" : "#fff",
                          boxShadow:
                            currentBidder === userTeam?.name
                              ? "none"
                              : currentBidder
                                ? `0 10px 30px ${teamColors[currentBidder]}44`
                                : "0 10px 30px rgba(245,158,11,0.45)",
                          cursor:
                            currentBidder === userTeam?.name || isPaused
                              ? "not-allowed"
                              : "pointer",
                          opacity: currentBidder === userTeam?.name || isPaused ? 0.8 : 1,
                        }}
                      >
                        {currentBidder === userTeam?.name
                          ? "Leading Bid"
                          : !hasBid
                            ? `Open Bid ₹${formatCr(bid)} Cr`
                            : `Bid ₹${(bid + getNextIncrement(bid)).toFixed(2)} Cr`}
                      </button>
                      {isMultiplayer && (
                        <button
                          onClick={handlePassBid}
                          disabled={
                            currentBidder === userTeam?.name ||
                            sold ||
                            isPaused ||
                            passedTeams.includes(userTeam?.name || "")
                          }
                          className={`px-5 py-4 rounded-2xl font-bold text-xs uppercase tracking-wider border transition active:scale-[0.98] ${passedTeams.includes(userTeam?.name || "")
                            ? "bg-black/[0.04] border-black/[0.06] text-gray-400 cursor-not-allowed"
                            : "bg-white/70 hover:bg-white border-black/[0.08] text-gray-600"
                            }`}
                        >
                          {passedTeams.includes(userTeam?.name || "") ? "Passed" : "Pass"}
                        </button>
                      )}
                    </div>
                  )}
                  {!isSpectator && (
                    <p className="text-[10px] text-gray-400 font-medium mt-2.5">
                      {isMultiplayer && passedTeams.length > 0
                        ? `Out: ${passedTeams.map((t) => teams.find((x) => x.name === t)?.code || t).join(", ")} · `
                        : ""}
                      Safe max: ₹{maxSafeBid} Cr · Space to Bid{isMultiplayer ? ", P to Pass" : ""}
                    </p>
                  )}
                </div>

                <div
                  className={`w-full max-w-lg rounded-2xl p-4 text-left relative overflow-hidden flex flex-col ${glass}`}
                  style={{ height: isMultiplayer && feedTab === "chat" ? "168px" : "112px" }}
                >
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/30 to-transparent" />
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      {isMultiplayer ? (
                        <div className="flex items-center gap-1 bg-black/[0.04] p-0.5 rounded-lg">
                          <button
                            onClick={() => setFeedTab("feed")}
                            className={`px-2 py-0.5 rounded-md text-[8px] uppercase font-black tracking-[0.12em] transition ${feedTab === "feed" ? "bg-white text-gray-800 shadow-sm" : "text-gray-400"
                              }`}
                          >
                            Live Feed
                          </button>
                          <button
                            onClick={() => setFeedTab("chat")}
                            className={`px-2 py-0.5 rounded-md text-[8px] uppercase font-black tracking-[0.12em] transition ${feedTab === "chat" ? "bg-white text-gray-800 shadow-sm" : "text-gray-400"
                              }`}
                          >
                            Room Chat {chatMessages.length > 0 ? `(${chatMessages.length})` : ""}
                          </button>
                        </div>
                      ) : (
                        <span className="text-[8px] uppercase font-black tracking-[0.15em] text-gray-500">
                          Live Feed
                        </span>
                      )}
                    </div>
                    <span className="text-[8px] text-gray-400 font-mono tracking-wider">
                      IPL 2026
                    </span>
                  </div>

                  {!isMultiplayer || feedTab === "feed" ? (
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
                  ) : (
                    <div className="flex flex-col flex-1 min-h-0">
                      <div className="flex-1 min-h-0 space-y-1 overflow-y-auto mb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {chatMessages.length === 0 ? (
                          <p className="text-[10px] text-gray-400 italic py-2">
                            No messages yet. Say hi to the table!
                          </p>
                        ) : (
                          chatMessages.map((m) => (
                            <div key={m.id} className="text-[11px] leading-snug">
                              <span className="font-bold text-gray-800">
                                {m.senderName} ({m.teamCode}):{" "}
                              </span>
                              <span className="text-gray-600">{m.text}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
                          placeholder="Message the table..."
                          maxLength={180}
                          className="flex-1 bg-black/[0.04] border border-black/[0.08] rounded-xl px-3 py-1.5 text-[11px] outline-none focus:border-amber-400"
                        />
                        <button
                          onClick={handleSendChat}
                          className="p-1.5 rounded-xl bg-gray-900 text-white hover:bg-gray-800 transition"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div
            className={`w-[200px] overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-2xl hidden lg:block ${mobileTab === "squad"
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
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
            {isSpectator ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-black/[0.04] border border-black/[0.06]">
                  <p className="text-[12px] font-semibold text-gray-900 truncate">
                    {playerName || "Spectator"}
                  </p>
                  <p className="text-[10px] text-gray-400">Watching Live</p>
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Live Table
                </p>
                <div className="space-y-1.5">
                  {teams.map((t: any) => (
                    <div
                      key={t.name}
                      className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-black/[0.03] border border-black/[0.05]"
                    >
                      <span className="text-[10px] font-bold text-gray-700 truncate">
                        {t.code || t.name} {t.ownerName ? `· ${t.ownerName}` : ""}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-600 tabular-nums">
                        ₹{t.purse}Cr
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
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
                <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-emerald-700">
                      Purse left
                    </span>
                    <span className="text-[14px] font-bold text-emerald-600">
                      ₹{userTeam?.purse} Cr
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-0.5 pt-0.5 border-t border-emerald-200/60">
                    <span className="text-[9px] font-medium text-emerald-600/80">
                      Safe max bid
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 tabular-nums">
                      ₹{maxSafeBid} Cr
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-black/[0.06]">
                  <div className="flex items-center gap-2 min-w-0">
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
                  {userTeam && userTeam.squad.length > 0 && (
                    <button
                      onClick={() => setShowSquadCardModal(true)}
                      title="Download Squad Card"
                      className="p-1 rounded-lg bg-[#0052ff]/10 hover:bg-[#0052ff] text-[#0052ff] hover:text-white transition"
                    >
                      <Download className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {userTeam?.squad.map((p: any, i: number) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-black/[0.03] transition mb-0.5 border border-transparent hover:border-black/[0.05]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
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
                      <span className="text-[10px] text-gray-700 truncate">
                        {p.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 tabular-nums flex-shrink-0 ml-1">
                      ₹{p.price}Cr
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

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

        <footer
          className="max-w-[1400px] mx-auto mt-8 px-2 hidden lg:block"
          style={fontStyle}
        >
          <div className="pt-5 border-t border-black/[0.06] flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex flex-col items-center md:items-start">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-gray-800 font-bold text-sm uppercase tracking-widest">
                  IPL Auction 2026
                </span>
              </div>
              <p className="text-gray-400 text-xs font-medium">
                Built by <span className="text-gray-700">Laksh Dave</span>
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

      {sold && soldPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-white/60 backdrop-blur-2xl px-4"
          style={fontStyle}
        >
          <div
            className={`${glass} px-10 py-10 rounded-[32px] text-center w-full max-w-sm`}
          >
            <p className="text-[9px] font-bold text-gray-400 mb-4 uppercase tracking-[0.35em]">
              {soldPlayer.price === "UNSOLD" ? "unsold." : "sold."}
            </p>
            {currentBidder && (
              <img
                src={teamLogos[currentBidder]}
                className="w-14 h-14 mx-auto mb-4 object-contain drop-shadow-md"
                alt=""
              />
            )}
            <p className="text-[26px] font-bold tracking-[-0.03em] text-gray-900 mb-1">
              {soldPlayer.name}
            </p>
            <p className="text-sm text-gray-500 mb-6 font-semibold uppercase tracking-wide">
              {currentBidder || "Unsold"}
            </p>
            <div
              className={`text-[28px] font-black tabular-nums ${soldPlayer.price === "UNSOLD"
                ? "text-red-500"
                : "text-emerald-600"
                }`}
            >
              {soldPlayer.price === "UNSOLD"
                ? "UNSOLD"
                : `₹${soldPlayer.price} Cr`}
            </div>
          </div>
        </div>
      )}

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
              UP NEXT: <span className="text-amber-500">{currentSet === "Marquee" ? "Marquee" : `${currentSet}s`}</span>
            </h1>
            <p className="text-gray-500 text-sm font-medium">
              Strategy badalne ka waqt hai. Specialists are coming up...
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
                Unsold Players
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
                      {p.country}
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
                {viewingTeam ? "Squad" : "All Teams"}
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
                  {[...teams]
                    .sort((a, b) => b.purse - a.purse)
                    .map((team, i) => (
                      <div
                        key={i}
                        onClick={() => setViewingTeam(team)}
                        className="flex items-center justify-between gap-4 bg-black/[0.03] hover:bg-black/[0.06] px-4 py-3 rounded-xl border border-black/[0.05] transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={teamLogos[team.name]}
                            className="w-7 h-7 object-contain shrink-0"
                            alt=""
                          />
                          <div className="min-w-0">
                            <span
                              className={`text-[12px] font-semibold block truncate ${team.isUser ? "text-amber-600" : "text-gray-800"
                                }`}
                            >
                              {team.name}
                            </span>
                            <span className="text-[10px] text-gray-400 font-medium">
                              {team.ownerName ? `${team.ownerName} · ` : ""}{team.squad?.length || 0}/15 players
                            </span>
                          </div>
                        </div>
                        <span className="text-emerald-600 font-bold text-[12px] tabular-nums shrink-0">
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
                      ₹{viewingTeam.purse} Cr remaining
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    {viewingTeam.squad.length > 0 ? (
                      viewingTeam.squad.map((p: any, idx: number) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center bg-black/[0.03] px-4 py-2.5 rounded-xl border border-black/[0.05]"
                        >
                          <span className="text-[12px] text-gray-700 font-medium">
                            {p.name}
                          </span>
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
                Requirements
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

      {/* Non-blocking Toast */}
      {toastMsg && (
        <div
          className="fixed top-5 left-1/2 -translate-x-1/2 z-[120] px-4 py-2.5 rounded-2xl bg-gray-900/90 backdrop-blur-md text-white text-xs font-semibold shadow-2xl border border-white/10 pointer-events-none"
          style={fontStyle}
        >
          {toastMsg}
        </div>
      )}

      {/* Floating Reactions Toast */}
      {isMultiplayer && activeReactions.length > 0 && (
        <div className="fixed bottom-24 right-5 z-50 flex flex-col gap-2 pointer-events-none">
          {activeReactions.map((r) => (
            <div
              key={r.id}
              className="bg-black/85 backdrop-blur-md text-white px-4 py-2 rounded-2xl text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-bounceIn border border-white/10"
            >
              <span className="text-amber-400 font-black">
                {r.senderName} ({r.teamCode}):
              </span>
              <span className="text-xl">{r.reaction}</span>
            </div>
          ))}
        </div>
      )}

      {showProfileModal && (
        <ProfileModal
          onClose={() => setShowProfileModal(false)}
          onResume={resumeSession}
          onNameChange={handleProfileNameChange}
          onOpenTournamentFromHistory={handleOpenTournamentFromHistory}
        />
      )}

      {showSquadCardModal && userTeam && userTeam.squad.length > 0 && (
        <SquadCardModal
          ownerName={playerName.trim() || authUser.user_metadata?.username || "Captain"}
          teamName={userTeam.name}
          purseLeft={formatCr(userTeam.purse)}
          startingPurse={
            isMultiplayer ? (multiplayerRoom?.settings?.purse ?? 120) : 120
          }
          squad={userTeam.squad}
          captainName={userTeam.playingXI?.captain}
          wicketkeeperName={userTeam.playingXI?.wicketkeeper}
          impactPlayerName={userTeam.playingXI?.impactPlayer}
          onClose={() => setShowSquadCardModal(false)}
        />
      )}

      {isMultiplayer && isClaiming && (
        <ClaimPhaseOverlay
          playerPool={players}
          claims={claims}
          claimTimer={claimTimer}
          myTeamName={userTeam?.name || selectedTeam || null}
          teams={teams}
          isHost={isHost}
          isSpectator={isSpectator}
          onToggleClaim={handleToggleClaim}
          onStartBiddingNow={handleStartBiddingFromClaim}
        />
      )}

      {isMultiplayer && rtmState && (
        <RtmModal
          rtmState={rtmState}
          myTeam={userTeam}
          onRespond={handleRtmRespond}
          onHike={handleRtmHike}
          onMatch={handleRtmMatch}
        />
      )}

      {isMultiplayer && isTrading && (
        <TradeWindowModal
          tradeTimer={tradeTimer}
          teams={teams}
          myTeam={userTeam}
          trades={trades}
          isHost={isHost}
          isSpectator={isSpectator}
          onPropose={handleProposeTrade}
          onCounter={handleCounterTrade}
          onRespond={handleRespondTrade}
          onExtend={handleExtendTrade}
          onFinish={handleFinishTrade}
        />
      )}

      {showTournamentModal && (historyTournamentOverride || userTeam) && (
        <TournamentModal
          userTeam={historyTournamentOverride?.userTeam || userTeam}
          allTeams={historyTournamentOverride?.allTeams || teams}
          onSavePlayingXI={
            historyTournamentOverride ? undefined : handleSavePlayingXI
          }
          onClose={() => {
            setShowTournamentModal(false);
            setHistoryTournamentOverride(null);
          }}
        />
      )}
    </>
  );
}