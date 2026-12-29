"use client";
import { useState, useEffect, useMemo } from "react";
import {
  X,
  Trophy,
  LogOut,
  ChevronRight,
  Pencil,
  Check,
  Trash2,
  Download,
  Search,
  Play,
  Award,
  Plane,
  Star,
} from "lucide-react";
import { useAuth, GameHistory } from "@/useAuth";
import SquadCardModal from "@/components/SquadCardModal";

const fontStyle = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Helvetica Neue", sans-serif',
  WebkitFontSmoothing: "antialiased" as const,
  letterSpacing: "-0.02em",
};

const glass =
  "bg-white/60 backdrop-blur-2xl border border-white/80 shadow-[0_8px_32px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]";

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

const teamCodes: Record<string, string> = {
  "Mumbai Indians": "MI",
  "Chennai Super Kings": "CSK",
  "Royal Challengers Bangalore": "RCB",
  "Kolkata Knight Riders": "KKR",
  "Delhi Capitals": "DC",
  "Punjab Kings": "PBKS",
  "Rajasthan Royals": "RR",
  "Sunrisers Hyderabad": "SRH",
  "Gujarat Titans": "GT",
  "Lucknow Super Giants": "LSG",
};

const ALL_TEAM_NAMES = Object.keys(teamLogos);

interface ProfileModalProps {
  onClose: () => void;
  onResume: (sessionIdToResume: string) => Promise<void>;
  onNameChange?: (name: string) => void;
  onOpenTournamentFromHistory?: (game: GameHistory) => void;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getSquadStats(squad: any[]) {
  const counts = {
    Batsman: 0,
    Wicketkeeper: 0,
    "All-rounder": 0,
    Bowler: 0,
  };
  let overseas = 0;
  let ratingSum = 0;
  let ratingCount = 0;
  let biggestBuy: any = null;
  let bestSteal: any = null;
  let bestValueScore = -1;

  for (const p of squad) {
    if (p.role in counts) counts[p.role as keyof typeof counts] += 1;
    if (p.overseas) overseas += 1;
    if (typeof p.rating === "number") {
      ratingSum += p.rating;
      ratingCount += 1;
    }
    const price = Number(p.price || 0);
    if (!biggestBuy || price > Number(biggestBuy.price || 0)) {
      biggestBuy = p;
    }
    if (typeof p.rating === "number" && price > 0) {
      const valueScore = p.rating / Math.max(price, 0.2);
      if (valueScore > bestValueScore) {
        bestValueScore = valueScore;
        bestSteal = p;
      }
    }
  }

  const avgRating = ratingCount > 0 ? Math.round(ratingSum / ratingCount) : 0;
  const isValid =
    counts.Batsman >= 5 &&
    counts.Bowler >= 4 &&
    counts["All-rounder"] >= 4 &&
    counts.Wicketkeeper >= 2 &&
    overseas <= 4;

  return { counts, overseas, avgRating, biggestBuy, bestSteal, isValid };
}

export default function ProfileModal({
  onClose,
  onResume,
  onNameChange,
  onOpenTournamentFromHistory,
}: ProfileModalProps) {
  const {
    user,
    updateLocalName,
    updateAvatarTeam,
    deleteGameSession,
    clearGameHistory,
    fetchGameHistory,
  } = useAuth();

  const [history, setHistory] = useState<GameHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [expandedGame, setExpandedGame] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  // Editable captain name
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  // Avatar team picker
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  // Filters / search / sort
  const [filterMode, setFilterMode] = useState<"all" | "active" | "completed" | "mp">("all");
  const [sortBy, setSortBy] = useState<"newest" | "purse" | "spent">("newest");
  const [searchQuery, setSearchQuery] = useState("");

  // Squad Card preview modal (any team in history)
  const [cardTarget, setCardTarget] = useState<{
    ownerName: string;
    teamName: string;
    purseLeft: number;
    startingPurse: number;
    squad: any[];
    captainName?: string;
    wicketkeeperName?: string;
    impactPlayerName?: string;
  } | null>(null);

  const username =
    user?.user_metadata?.username ||
    (typeof window !== "undefined" && localStorage.getItem("auction_captain_name")?.trim()) ||
    "Captain";
  const avatarTeam = user?.user_metadata?.avatar_team ?? null;
  const memberSince = user?.created_at ? formatDate(user.created_at) : "";

  useEffect(() => {
    fetchGameHistory().then((data) => {
      setHistory(data);
      setLoadingHistory(false);
    });
  }, [fetchGameHistory]);

  const startEditName = () => {
    setNameDraft(username);
    setEditingName(true);
  };

  const commitName = () => {
    const clean = nameDraft.trim().slice(0, 32) || "Captain";
    updateLocalName(clean);
    onNameChange?.(clean);
    setEditingName(false);
  };

  const handleDeleteGame = async (id: string) => {
    await deleteGameSession(id);
    setHistory((prev) => prev.filter((g) => g.id !== id));
    if (expandedGame === id) setExpandedGame(null);
  };

  const handleClearHistory = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    await clearGameHistory();
    setHistory([]);
    setExpandedGame(null);
    setConfirmClear(false);
  };

  // Career Stats & Achievements
  const career = useMemo(() => {
    const completed = history.filter((g) => g.status === "completed");
    const withPlayers = history.filter((g) => g.squad_json?.length > 0);
    const totalPlayers = history.reduce((sum, g) => sum + (g.squad_json?.length || 0), 0);
    const totalSpent = completed.reduce(
      (sum, g) => sum + Math.max(0, (g.starting_purse ?? 120) - g.final_purse),
      0
    );
    const avgSpend = completed.length > 0 ? +(totalSpent / completed.length).toFixed(1) : 0;
    const bestPurse =
      completed.length > 0 ? Math.max(...completed.map((g) => g.final_purse)) : null;

    let topBuy: { name: string; price: number } | null = null;
    let ratingSum = 0;
    let ratingCount = 0;
    const teamFreq: Record<string, number> = {};
    let hasBalancedXI = false;
    let hasPennyPincher = false;
    let hasGalacticos = false;

    for (const g of history) {
      teamFreq[g.team_name] = (teamFreq[g.team_name] || 0) + 1;
      if (g.status === "completed" && g.final_purse >= 20) hasPennyPincher = true;
      const stats = getSquadStats(g.squad_json || []);
      if (g.status === "completed" && stats.isValid) hasBalancedXI = true;
      for (const p of g.squad_json || []) {
        const price = Number(p.price || 0);
        if (price >= 20) hasGalacticos = true;
        if (!topBuy || price > topBuy.price) topBuy = { name: p.name, price };
        if (typeof p.rating === "number") {
          ratingSum += p.rating;
          ratingCount += 1;
        }
      }
    }

    const favTeamEntry = Object.entries(teamFreq).sort((a, b) => b[1] - a[1])[0];
    const favTeam = favTeamEntry ? teamCodes[favTeamEntry[0]] || favTeamEntry[0] : "—";
    const avgRating = ratingCount > 0 ? Math.round(ratingSum / ratingCount) : 0;
    const uniqueTeams = Object.keys(teamFreq).length;

    const badges = [
      { id: "penny", label: "Penny Pincher", hint: "Finished with ₹20+ Cr", unlocked: hasPennyPincher },
      { id: "galacticos", label: "Galácticos", hint: "Bought a ₹20+ Cr star", unlocked: hasGalacticos },
      { id: "balanced", label: "Balanced XI", hint: "Met full 5/4/4/2 rule", unlocked: hasBalancedXI },
      { id: "hop", label: "Franchise Hop", hint: "Played 5+ teams", unlocked: uniqueTeams >= 5 },
      { id: "centurion", label: "Centurion", hint: "3+ completed auctions", unlocked: completed.length >= 3 },
    ];

    return {
      completedCount: completed.length,
      activeCount: history.filter((g) => g.status === "active" && g.mode === "single").length,
      mpCount: history.filter((g) => g.mode === "multiplayer").length,
      totalPlayers,
      avgSpend,
      bestPurse,
      topBuy,
      favTeam,
      avgRating,
      badges,
      unlockedBadges: badges.filter((b) => b.unlocked),
      hasAnySquad: withPlayers.length > 0,
    };
  }, [history]);

  // Filtered + sorted history
  const visibleHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = history.filter((g) => {
      if (filterMode === "active" && !(g.status === "active" && g.mode === "single")) {
        return false;
      }
      if (filterMode === "completed" && g.status !== "completed") return false;
      if (filterMode === "mp" && g.mode !== "multiplayer") return false;
      if (q) {
        const matchTeam = g.team_name.toLowerCase().includes(q);
        const matchCode = (teamCodes[g.team_name] || "").toLowerCase().includes(q);
        const matchRoom = (g.room_code || "").toLowerCase().includes(q);
        const matchPlayer = (g.squad_json || []).some((p) =>
          p.name?.toLowerCase().includes(q)
        );
        return matchTeam || matchCode || matchRoom || matchPlayer;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "purse") return b.final_purse - a.final_purse;
      if (sortBy === "spent") {
        const spentA = (a.starting_purse ?? 120) - a.final_purse;
        const spentB = (b.starting_purse ?? 120) - b.final_purse;
        return spentB - spentA;
      }
      return (
        new Date(b.updated_at || b.created_at).getTime() -
        new Date(a.updated_at || a.created_at).getTime()
      );
    });
  }, [history, filterMode, sortBy, searchQuery]);

  return (
    <>
      <div
        className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/20 backdrop-blur-md px-4 pb-4 sm:pb-0"
        style={fontStyle}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={`${glass} w-full max-w-md rounded-[28px] overflow-hidden flex flex-col`}
          style={{ maxHeight: "88vh" }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06]">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-widest">
              Profile
            </h2>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-black/[0.06] flex items-center justify-center text-gray-500 hover:text-gray-800 transition text-sm font-bold"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-y-auto flex-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {/* User Info */}
            <div className="px-6 py-5 border-b border-black/[0.06]">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker((v) => !v)}
                  title="Change avatar"
                  className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg flex-shrink-0 overflow-hidden transition-transform hover:scale-105 active:scale-95 relative border border-white/80"
                  style={{
                    background: avatarTeam
                      ? "#ffffff"
                      : "linear-gradient(135deg, #fbbf24, #f97316)",
                  }}
                >
                  {avatarTeam && teamLogos[avatarTeam] ? (
                    <img
                      src={teamLogos[avatarTeam]}
                      className="w-10 h-10 object-contain"
                      alt={avatarTeam}
                    />
                  ) : (
                    <span className="text-white font-bold text-xl uppercase">
                      {username[0]}
                    </span>
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  {editingName ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        autoFocus
                        type="text"
                        maxLength={32}
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitName();
                          if (e.key === "Escape") setEditingName(false);
                        }}
                        className="flex-1 min-w-0 bg-white/80 border border-amber-400 rounded-xl px-2.5 py-1 text-[14px] font-bold text-gray-900 outline-none"
                      />
                      <button
                        onClick={commitName}
                        className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 hover:bg-amber-600 transition"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={startEditName}
                      className="group flex items-center gap-1.5 text-left max-w-full"
                    >
                      <p className="text-[16px] font-bold text-gray-900 truncate">
                        {username}
                      </p>
                      <Pencil className="w-3 h-3 text-gray-400 group-hover:text-amber-600 transition shrink-0" />
                    </button>
                  )}
                  <p className="text-[11px] text-gray-400 truncate">
                    Stored locally on this device
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400 bg-black/[0.04] border border-black/[0.06] px-2 py-0.5 rounded-full">
                      Local
                    </span>
                    {memberSince && (
                      <span className="text-[9px] font-semibold text-gray-400">
                        Since {memberSince}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Avatar team picker */}
              {showAvatarPicker && (
                <div className="mt-3 p-2.5 rounded-2xl bg-black/[0.03] border border-black/[0.06]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                      Pick Avatar
                    </span>
                    <button
                      onClick={() => {
                        updateAvatarTeam(null);
                        setShowAvatarPicker(false);
                      }}
                      className="text-[9px] font-bold text-gray-500 hover:text-gray-800"
                    >
                      Default
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {ALL_TEAM_NAMES.map((tName) => {
                      const active = avatarTeam === tName;
                      return (
                        <button
                          key={tName}
                          onClick={() => {
                            updateAvatarTeam(tName);
                            setShowAvatarPicker(false);
                          }}
                          className={`p-1.5 rounded-xl bg-white/80 border flex items-center justify-center transition ${
                            active
                              ? "border-amber-500 ring-1 ring-amber-400"
                              : "border-black/[0.06] hover:border-black/[0.15]"
                          }`}
                          title={tName}
                        >
                          <img
                            src={teamLogos[tName]}
                            className="w-6 h-6 object-contain"
                            alt={teamCodes[tName]}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Stats Row */}
            <div className="px-6 py-4 border-b border-black/[0.06]">
              <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                Career Stats
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: "Auctions", value: career.completedCount },
                  { label: "Avg Spend", value: `₹${career.avgSpend}Cr` },
                  {
                    label: "Best Purse",
                    value: career.bestPurse !== null ? `₹${career.bestPurse}Cr` : "—",
                  },
                  { label: "Players", value: career.totalPlayers },
                  { label: "Fav Team", value: career.favTeam },
                  {
                    label: "Avg Rating",
                    value: career.avgRating > 0 ? `${career.avgRating} OVR` : "—",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-black/[0.03] border border-black/[0.06] rounded-2xl px-2.5 py-2.5 text-center"
                  >
                    <p className="text-[15px] font-bold text-gray-900 leading-tight truncate">
                      {stat.value}
                    </p>
                    <p className="text-[8px] font-semibold uppercase tracking-widest text-gray-400 mt-0.5">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              {career.topBuy && (
                <div className="mt-2.5 flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200/70">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-amber-700">
                    Top Buy
                  </span>
                  <span className="text-[11px] font-bold text-gray-900 truncate ml-2">
                    {career.topBuy.name}{" "}
                    <span className="text-emerald-600">₹{career.topBuy.price}Cr</span>
                  </span>
                </div>
              )}

              {/* Unlocked Achievements */}
              {career.badges.length > 0 && (
                <div className="mt-3">
                  <div className="flex items-center gap-1 mb-2">
                    <Award className="w-3 h-3 text-amber-500" />
                    <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                      Badges ({career.unlockedBadges.length}/{career.badges.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {career.badges.map((b) => (
                      <span
                        key={b.id}
                        title={b.hint}
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full border transition ${
                          b.unlocked
                            ? "bg-amber-50 border-amber-200 text-amber-800"
                            : "bg-black/[0.02] border-black/[0.05] text-gray-300"
                        }`}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Game History */}
            <div className="px-6 py-4 border-b border-black/[0.06]">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                  All Auctions ({history.length})
                </p>
                {history.length > 1 && (
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "newest" | "purse" | "spent")}
                    className="bg-black/[0.04] border border-black/[0.06] rounded-lg px-2 py-1 text-[9px] font-bold text-gray-600 outline-none"
                  >
                    <option value="newest">Newest</option>
                    <option value="purse">Purse Left</option>
                    <option value="spent">Most Spent</option>
                  </select>
                )}
              </div>

              {/* Filter pills */}
              {history.length > 0 && (
                <div className="space-y-2 mb-3">
                  <div className="flex gap-1 bg-black/[0.04] p-1 rounded-xl">
                    {([
                      { id: "all", label: `All (${history.length})` },
                      { id: "active", label: `Active (${career.activeCount})` },
                      { id: "completed", label: `Done (${career.completedCount})` },
                      { id: "mp", label: `MP (${career.mpCount})` },
                    ] as const).map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setFilterMode(tab.id)}
                        className={`flex-1 py-1 rounded-lg text-[9px] font-bold transition ${
                          filterMode === tab.id
                            ? "bg-white text-gray-900 shadow-sm"
                            : "text-gray-400 hover:text-gray-700"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {history.length >= 3 && (
                    <div className="relative">
                      <Search className="w-3 h-3 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search team, room or player..."
                        className="w-full bg-black/[0.03] border border-black/[0.06] rounded-xl py-1.5 pl-8 pr-3 text-[11px] outline-none focus:border-amber-400 text-gray-800 placeholder-gray-400"
                      />
                    </div>
                  )}
                </div>
              )}

              {loadingHistory ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : visibleHistory.length === 0 ? (
                <div className="text-center py-8">
                  <Trophy className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-[12px] text-gray-400 italic">
                    {history.length === 0
                      ? "No auctions yet. Start bidding!"
                      : "No auctions match this filter."}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {visibleHistory.map((game) => {
                    const isExpanded = expandedGame === game.id;
                    const color = teamColors[game.team_name] || "#f59e0b";
                    const logo = teamLogos[game.team_name];
                    const spent = +Math.max(
                      0,
                      (game.starting_purse ?? 120) - game.final_purse
                    ).toFixed(2);
                    const isSingleActive =
                      game.status === "active" && game.mode === "single";
                    const progressPct =
                      game.total_players > 0
                        ? Math.min(
                            100,
                            Math.round((game.player_index / game.total_players) * 100)
                          )
                        : 0;
                    const squadStats = getSquadStats(game.squad_json || []);

                    return (
                      <div
                        key={game.id}
                        className="bg-black/[0.03] border border-black/[0.06] rounded-2xl overflow-hidden"
                      >
                        {/* Row */}
                        <div className="w-full flex items-center gap-2.5 px-3.5 py-3 hover:bg-black/[0.03] transition text-left relative">
                          <button
                            onClick={() =>
                              setExpandedGame(isExpanded ? null : game.id)
                            }
                            className="absolute inset-0 w-full h-full z-0"
                          />
                          <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden bg-white border border-black/[0.06] shadow-sm relative z-10 pointer-events-none">
                            {logo ? (
                              <img
                                src={logo}
                                className="w-6 h-6 object-contain"
                                alt=""
                              />
                            ) : (
                              <Trophy className="w-4 h-4 text-amber-500" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 relative z-10 pointer-events-none">
                            <p
                              className="text-[12px] font-semibold truncate"
                              style={{ color }}
                            >
                              {game.team_name}
                            </p>
                            <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                              <span className="text-[9px] font-semibold text-gray-400">
                                {formatDate(game.created_at)}
                              </span>
                              <span
                                className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                                  game.mode === "multiplayer"
                                    ? "bg-blue-100 text-blue-700"
                                    : game.status === "completed"
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {game.mode === "multiplayer"
                                  ? `MP${game.room_code ? ` · ${game.room_code}` : ""}`
                                  : game.status}
                              </span>
                            </div>
                            {isSingleActive && game.total_players > 0 && (
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <div className="flex-1 h-1 bg-black/[0.08] rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-amber-500 rounded-full"
                                    style={{ width: `${progressPct}%` }}
                                  />
                                </div>
                                <span className="text-[8px] font-bold text-amber-700 tabular-nums shrink-0">
                                  {game.player_index}/{game.total_players} ({progressPct}%)
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="text-right flex-shrink-0 relative z-10 pointer-events-none">
                            <p className="text-[12px] font-bold text-emerald-600 tabular-nums">
                              ₹{game.final_purse}Cr
                            </p>
                            <p className="text-[9px] text-gray-400">
                              {game.squad_json?.length || 0} players
                            </p>
                          </div>

                          {/* Resume button ONLY for unfinished single-player auctions */}
                          {isSingleActive && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onResume(game.id);
                              }}
                              className="relative z-20 px-2 py-1 text-[9px] font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition shrink-0"
                            >
                              Resume
                            </button>
                          )}

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteGame(game.id);
                            }}
                            title="Delete auction"
                            className="relative z-20 p-1 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>

                          <ChevronRight
                            className={`w-3.5 h-3.5 text-gray-400 flex-shrink-0 transition-transform relative z-10 pointer-events-none ${
                              isExpanded ? "rotate-90" : ""
                            }`}
                          />
                        </div>

                        {/* Expanded squad */}
                        {isExpanded && (
                          <div className="border-t border-black/[0.06] px-4 py-3 space-y-2.5">
                            {game.squad_json?.length > 0 ? (
                              <>
                                {/* Mini role breakdown + validity */}
                                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9px] font-bold">
                                  <span className="text-gray-500">
                                    BAT {squadStats.counts.Batsman} · WK {squadStats.counts.Wicketkeeper} · AR {squadStats.counts["All-rounder"]} · BOWL {squadStats.counts.Bowler}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-gray-500 flex items-center gap-0.5">
                                      <Plane className="w-2.5 h-2.5" /> {squadStats.overseas}/4
                                    </span>
                                    {squadStats.avgRating > 0 && (
                                      <span className="text-emerald-600 flex items-center gap-0.5">
                                        <Star className="w-2.5 h-2.5 fill-emerald-500 text-emerald-500" />
                                        {squadStats.avgRating}
                                      </span>
                                    )}
                                    <span
                                      className={`px-1.5 py-0.5 rounded-full uppercase text-[8px] ${
                                        squadStats.isValid
                                          ? "bg-emerald-100 text-emerald-700"
                                          : "bg-amber-100 text-amber-700"
                                      }`}
                                    >
                                      {squadStats.isValid ? "Valid" : "Incomplete"}
                                    </span>
                                  </div>
                                </div>

                                {/* Biggest buy & best steal */}
                                {(squadStats.biggestBuy || squadStats.bestSteal) && (
                                  <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                                    {squadStats.biggestBuy && (
                                      <div className="px-2.5 py-1.5 rounded-xl bg-white/70 border border-black/[0.05]">
                                        <span className="uppercase font-bold text-gray-400 block text-[8px]">
                                          Biggest Buy
                                        </span>
                                        <span className="font-bold text-gray-800 truncate block">
                                          {squadStats.biggestBuy.name} · ₹{squadStats.biggestBuy.price}Cr
                                        </span>
                                      </div>
                                    )}
                                    {squadStats.bestSteal && (
                                      <div className="px-2.5 py-1.5 rounded-xl bg-white/70 border border-black/[0.05]">
                                        <span className="uppercase font-bold text-gray-400 block text-[8px]">
                                          Best Steal
                                        </span>
                                        <span className="font-bold text-gray-800 truncate block">
                                          {squadStats.bestSteal.name} · ₹{squadStats.bestSteal.price}Cr
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Action buttons: Download Squad Card & Tournament */}
                                <div className="flex gap-1.5">
                                  <button
                                    onClick={() =>
                                      setCardTarget({
                                        ownerName: username,
                                        teamName: game.team_name,
                                        purseLeft: game.final_purse,
                                        startingPurse: game.starting_purse ?? 120,
                                        squad: game.squad_json || [],
                                      })
                                    }
                                    className="flex-1 py-2 rounded-xl bg-[#0052ff] hover:bg-[#0043d1] text-white text-[10px] font-bold flex items-center justify-center gap-1.5 transition"
                                  >
                                    <Download className="w-3 h-3" /> Squad Card
                                  </button>
                                  {game.status === "completed" && onOpenTournamentFromHistory && (
                                    <button
                                      onClick={() => onOpenTournamentFromHistory(game)}
                                      className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center gap-1.5 transition"
                                    >
                                      <Play className="w-3 h-3 fill-white" /> Tournament
                                    </button>
                                  )}
                                </div>

                                {/* Multiplayer Room Friends Breakdown (read-only) */}
                                {game.mode === "multiplayer" && game.teams_json?.length > 0 && (
                                  <div className="pt-1 space-y-1.5">
                                    <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                                      Friends in Room (Best Rating First)
                                    </p>
                                    {[...game.teams_json]
                                      .map((t: any) => ({
                                        ...t,
                                        avgOvr: getSquadStats(t.squad || []).avgRating,
                                      }))
                                      .sort((a: any, b: any) => b.avgOvr - a.avgOvr)
                                      .map((t: any) => (
                                        <div
                                          key={t.name}
                                          className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/70 border border-black/[0.05] text-[10px]"
                                        >
                                          <div className="min-w-0">
                                            <span className="font-bold text-gray-800 truncate block">
                                              {teamCodes[t.name] || t.code || t.name}
                                              {t.ownerName ? ` · ${t.ownerName}` : ""}
                                            </span>
                                            <span className="text-[9px] text-gray-400">
                                              {t.squad?.length || 0} players · {t.avgOvr || 0} OVR · ₹{t.purse}Cr left
                                            </span>
                                          </div>
                                          {t.squad?.length > 0 && (
                                            <button
                                              onClick={() =>
                                                setCardTarget({
                                                  ownerName: t.ownerName || t.name,
                                                  teamName: t.name,
                                                  purseLeft: t.purse,
                                                  startingPurse: game.starting_purse ?? 120,
                                                  squad: t.squad,
                                                  captainName: t.playingXI?.captain,
                                                  wicketkeeperName: t.playingXI?.wicketkeeper,
                                                  impactPlayerName: t.playingXI?.impactPlayer,
                                                })
                                              }
                                              className="px-2 py-1 rounded-lg bg-[#0052ff]/10 hover:bg-[#0052ff] text-[#0052ff] hover:text-white text-[9px] font-bold transition shrink-0 ml-2"
                                            >
                                              Card
                                            </button>
                                          )}
                                        </div>
                                      ))}
                                  </div>
                                )}

                                <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 pt-0.5">
                                  Squad (spent ₹{spent}Cr)
                                </p>
                                <div className="space-y-1 max-h-[180px] overflow-y-auto">
                                  {game.squad_json.map((p: any, i: number) => (
                                    <div
                                      key={i}
                                      className="flex items-center justify-between"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                            p.role === "Batsman"
                                              ? "bg-blue-500"
                                              : p.role === "Bowler"
                                                ? "bg-red-500"
                                                : p.role === "All-rounder"
                                                  ? "bg-emerald-500"
                                                  : "bg-amber-500"
                                          }`}
                                        />
                                        <span className="text-[10px] text-gray-700 truncate">
                                          {p.name}{p.overseas ? " *" : ""}
                                        </span>
                                      </div>
                                      <span className="text-[10px] font-bold text-emerald-600 flex-shrink-0 ml-2 tabular-nums">
                                        ₹{p.price}Cr
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </>
                            ) : (
                              <p className="text-[11px] text-gray-400 italic text-center py-2">
                                No players bought yet in this auction.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Clear local history */}
            <div className="px-6 py-4">
              <button
                onClick={handleClearHistory}
                disabled={history.length === 0}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-red-200 bg-red-50 text-red-600 text-[13px] font-semibold transition-all active:scale-[0.98] ${
                  history.length === 0
                    ? "opacity-40 cursor-not-allowed"
                    : "hover:bg-red-100"
                }`}
              >
                <LogOut className="w-4 h-4" />
                {confirmClear ? "Tap again to clear history" : "Clear local history"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Downloadable Squad Card Modal */}
      {cardTarget && (
        <SquadCardModal
          ownerName={cardTarget.ownerName}
          teamName={cardTarget.teamName}
          purseLeft={cardTarget.purseLeft}
          startingPurse={cardTarget.startingPurse}
          squad={cardTarget.squad}
          captainName={cardTarget.captainName}
          wicketkeeperName={cardTarget.wicketkeeperName}
          impactPlayerName={cardTarget.impactPlayerName}
          onClose={() => setCardTarget(null)}
        />
      )}
    </>
  );
}
