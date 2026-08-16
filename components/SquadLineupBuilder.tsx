"use client";
import React, { useState, useEffect } from "react";
import {
  Users,
  Shield,
  Star,
  Plane,
  Flame,
  CheckCircle2,
  AlertTriangle,
  ArrowUpDown,
  Zap,
  RotateCcw,
  Sparkles,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import { MatchPlayer } from "@/lib/matchEngine";
import { soundEngine } from "@/lib/soundEngine";

interface SquadLineupBuilderProps {
  teamName: string;
  allSquadPlayers: MatchPlayer[];
  initialPlayingXI: MatchPlayer[];
  initialImpactSubs: MatchPlayer[];
  onSaveLineup: (playingXI: MatchPlayer[], impactSubs: MatchPlayer[]) => void;
  onCancel?: () => void;
  isModal?: boolean;
}

export default function SquadLineupBuilder({
  teamName,
  allSquadPlayers,
  initialPlayingXI,
  initialImpactSubs,
  onSaveLineup,
  onCancel,
  isModal = false,
}: SquadLineupBuilderProps) {
  // Normalize full squad with unique IDs or names
  const fullSquad = allSquadPlayers.length > 0 ? allSquadPlayers : [];

  const getValidXI = (candidates?: MatchPlayer[], squad: MatchPlayer[] = fullSquad) => {
    if (
      candidates &&
      candidates.length === 11 &&
      candidates.every((p) => squad.some((s) => s.name === p.name))
    ) {
      return candidates;
    }
    return squad.slice(0, 11);
  };

  const getValidSubs = (
    candidates?: MatchPlayer[],
    xi: MatchPlayer[] = [],
    squad: MatchPlayer[] = fullSquad
  ) => {
    if (
      candidates &&
      candidates.length === 4 &&
      candidates.every((p) => squad.some((s) => s.name === p.name))
    ) {
      return candidates;
    }
    const remaining = squad.filter((p) => !xi.some((x) => x.name === p.name));
    return remaining.slice(0, 4);
  };

  // Playing XI (11 players)
  const [playingXI, setPlayingXI] = useState<MatchPlayer[]>(() =>
    getValidXI(initialPlayingXI, fullSquad)
  );

  // 4 Designated Impact Subs
  const [impactSubs, setImpactSubs] = useState<MatchPlayer[]>(() => {
    const initialXI = getValidXI(initialPlayingXI, fullSquad);
    return getValidSubs(initialImpactSubs, initialXI, fullSquad);
  });

  // Sync state when team or squad changes
  useEffect(() => {
    if (allSquadPlayers && allSquadPlayers.length > 0) {
      const nextXI = getValidXI(initialPlayingXI, allSquadPlayers);
      const nextSubs = getValidSubs(initialImpactSubs, nextXI, allSquadPlayers);
      setPlayingXI(nextXI);
      setImpactSubs(nextSubs);
    }
  }, [teamName, allSquadPlayers, initialPlayingXI, initialImpactSubs]);

  // Drag & Drop State
  const [draggedItem, setDraggedItem] = useState<{
    player: MatchPlayer;
    source: "xi" | "subs" | "bench";
    index: number;
  } | null>(null);

  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  // Bench (all players not in Playing XI and not in Impact Subs)
  const benchPlayers = fullSquad.filter(
    (p) =>
      !playingXI.some((xi) => xi.name === p.name) &&
      !impactSubs.some((sub) => sub.name === p.name)
  );

  // Validation Metrics
  const overseasInXI = playingXI.filter((p) => p.overseas).length;
  const keepersInXI = playingXI.filter((p) => p.role === "Wicketkeeper").length;
  const bowlersInXI = playingXI.filter(
    (p) => p.role === "Bowler" || p.role === "All-rounder"
  ).length;

  const isOverseasValid = overseasInXI <= 4;
  const isKeepersValid = keepersInXI >= 1;
  const isBowlersValid = bowlersInXI >= 5;
  const isXIComplete = playingXI.length === 11;
  const isSubsComplete = impactSubs.length === 4;

  const isLineupValid =
    isOverseasValid &&
    isKeepersValid &&
    isBowlersValid &&
    isXIComplete &&
    isSubsComplete;

  // Swap / Move Handlers
  const handleSwapXI = (idx1: number, idx2: number) => {
    if (idx1 < 0 || idx2 < 0 || idx1 >= playingXI.length || idx2 >= playingXI.length) return;
    soundEngine.playPopSound(500);
    const updated = [...playingXI];
    const temp = updated[idx1];
    updated[idx1] = updated[idx2];
    updated[idx2] = temp;
    setPlayingXI(updated);
  };

  const handleSwapXISub = (xiIdx: number, subIdx: number) => {
    soundEngine.playPopSound(600);
    const newXI = [...playingXI];
    const newSubs = [...impactSubs];
    const temp = newXI[xiIdx];
    newXI[xiIdx] = newSubs[subIdx];
    newSubs[subIdx] = temp;
    setPlayingXI(newXI);
    setImpactSubs(newSubs);
  };

  const handleSwapXIBench = (xiIdx: number, benchPlayer: MatchPlayer) => {
    soundEngine.playPopSound(600);
    const newXI = [...playingXI];
    newXI[xiIdx] = benchPlayer;
    setPlayingXI(newXI);
  };

  const handleSwapSubBench = (subIdx: number, benchPlayer: MatchPlayer) => {
    soundEngine.playPopSound(600);
    const newSubs = [...impactSubs];
    newSubs[subIdx] = benchPlayer;
    setImpactSubs(newSubs);
  };

  // Drag and Drop Logic
  const handleDragStart = (
    player: MatchPlayer,
    source: "xi" | "subs" | "bench",
    index: number
  ) => {
    setDraggedItem({ player, source, index });
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    setDragOverTarget(targetId);
  };

  const handleDragLeave = () => {
    setDragOverTarget(null);
  };

  const handleDrop = (
    targetSource: "xi" | "subs" | "bench",
    targetIndex?: number
  ) => {
    if (!draggedItem) return;
    soundEngine.playPopSound(650);

    const { player, source, index: sourceIndex } = draggedItem;

    if (source === targetSource && targetIndex !== undefined) {
      // Reorder within the same container
      if (source === "xi") {
        handleSwapXI(sourceIndex, targetIndex);
      } else if (source === "subs") {
        const copy = [...impactSubs];
        const temp = copy[sourceIndex];
        copy[sourceIndex] = copy[targetIndex];
        copy[targetIndex] = temp;
        setImpactSubs(copy);
      }
    } else if (source === "xi" && targetSource === "subs" && targetIndex !== undefined) {
      handleSwapXISub(sourceIndex, targetIndex);
    } else if (source === "subs" && targetSource === "xi" && targetIndex !== undefined) {
      handleSwapXISub(targetIndex, sourceIndex);
    } else if (source === "bench" && targetSource === "xi" && targetIndex !== undefined) {
      handleSwapXIBench(targetIndex, player);
    } else if (source === "bench" && targetSource === "subs" && targetIndex !== undefined) {
      handleSwapSubBench(targetIndex, player);
    } else if (source === "xi" && targetSource === "bench") {
      // Swapping XI player with the first available bench player
      if (benchPlayers.length > 0) {
        handleSwapXIBench(sourceIndex, benchPlayers[0]);
      }
    }

    setDraggedItem(null);
    setDragOverTarget(null);
  };

  // Auto-Pick Balanced Best XI & 4 Subs
  const handleAutoPickXI = () => {
    soundEngine.playSoldFanfare(true);

    // If full squad has authentic pre-ordered 11 and 4 subs, use it
    const defaultXI = fullSquad.slice(0, 11);
    const defaultSubs = fullSquad.slice(11, 15);
    const defaultOverseas = defaultXI.filter((p) => p.overseas).length;
    const hasKeeper = defaultXI.some((p) => p.role === "Wicketkeeper");

    if (defaultXI.length === 11 && defaultOverseas <= 4 && hasKeeper) {
      setPlayingXI(defaultXI);
      setImpactSubs(defaultSubs);
      return;
    }

    const pool = [...fullSquad];
    // Sort pool by rating descending
    pool.sort((a, b) => b.rating - a.rating);

    const xi: MatchPlayer[] = [];
    let overseasCount = 0;

    // 1. Mandatory 1 Wicketkeeper
    const bestKeeper = pool.find((p) => p.role === "Wicketkeeper");
    if (bestKeeper) {
      xi.push(bestKeeper);
      if (bestKeeper.overseas) overseasCount++;
    }

    // 2. Minimum 5 Bowlers/All-rounders
    const bowlersAndAll = pool.filter(
      (p) =>
        (p.role === "Bowler" || p.role === "All-rounder") &&
        !xi.some((x) => x.name === p.name)
    );

    for (const b of bowlersAndAll) {
      if (xi.filter((p) => p.role === "Bowler" || p.role === "All-rounder").length >= 5) break;
      if (b.overseas && overseasCount >= 4) continue;
      xi.push(b);
      if (b.overseas) overseasCount++;
    }

    // 3. Fill remaining slots with top rated batsmen/all-rounders within 4 overseas limit
    for (const p of pool) {
      if (xi.length >= 11) break;
      if (xi.some((x) => x.name === p.name)) continue;
      if (p.overseas && overseasCount >= 4) continue;
      xi.push(p);
      if (p.overseas) overseasCount++;
    }

    // Sort XI into a natural batting order: Top Order Batsmen / Keepers first, All-rounders, Bowlers last
    xi.sort((a, b) => {
      const order = { Batsman: 1, Wicketkeeper: 2, "All-rounder": 3, Bowler: 4 };
      const roleA = order[a.role as keyof typeof order] || 5;
      const roleB = order[b.role as keyof typeof order] || 5;
      return roleA - roleB || b.rating - a.rating;
    });

    // 4. Select top 4 remaining as Impact Subs
    const remaining = pool.filter((p) => !xi.some((x) => x.name === p.name));
    const subs = remaining.slice(0, 4);

    setPlayingXI(xi.slice(0, 11));
    setImpactSubs(subs.slice(0, 4));
  };

  // Active Tab state: Playing XI vs Impact Subs vs Bench
  const [activeTab, setActiveTab] = useState<"xi" | "subs" | "bench">("xi");
  // Quick-Swap selection modal state
  const [swapModalTarget, setSwapModalTarget] = useState<{
    player: MatchPlayer;
    source: "xi" | "subs";
    index: number;
  } | null>(null);

  // Auto-sync lineup to parent whenever it changes
  useEffect(() => {
    if (isLineupValid) {
      onSaveLineup(playingXI, impactSubs);
    }
  }, [playingXI, impactSubs, isLineupValid]);

  const handleOpenSwap = (player: MatchPlayer, source: "xi" | "subs", index: number) => {
    soundEngine.playPopSound(500);
    setSwapModalTarget({ player, source, index });
  };

  const handleExecuteQuickSwap = (replacementPlayer: MatchPlayer) => {
    if (!swapModalTarget) return;
    soundEngine.playPopSound(600);

    const { source, index } = swapModalTarget;
    if (source === "xi") {
      const subIdx = impactSubs.findIndex((s) => s.name === replacementPlayer.name);
      if (subIdx !== -1) {
        handleSwapXISub(index, subIdx);
      } else {
        handleSwapXIBench(index, replacementPlayer);
      }
    } else if (source === "subs") {
      handleSwapSubBench(index, replacementPlayer);
    }

    setSwapModalTarget(null);
  };

  return (
    <div className={`w-full text-left space-y-4 font-sans ${isModal ? "p-4 sm:p-6" : ""}`}>
      {/* Sleek Header & Compliance Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/70 backdrop-blur-md p-3 rounded-2xl border border-black/[0.06] shadow-xs">
        {/* Compliance Status Pills */}
        <div className="flex items-center gap-2 flex-wrap text-xs font-semibold">
          <span
            className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 transition ${isXIComplete
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-700 border-red-200"
              }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>XI: <strong>{playingXI.length}/11</strong></span>
          </span>

          <span
            className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 transition ${isOverseasValid
                ? "bg-blue-50 text-blue-800 border-blue-200"
                : "bg-red-50 text-red-700 border-red-200"
              }`}
          >
            <Plane className="w-3.5 h-3.5" />
            <span>Overseas: <strong>{overseasInXI}/4 Max</strong></span>
          </span>

          <span
            className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 transition ${isKeepersValid
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-red-50 text-red-700 border-red-200"
              }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>WK: <strong>{keepersInXI}</strong></span>
          </span>

          <span
            className={`px-2.5 py-1 rounded-xl border flex items-center gap-1.5 transition ${isBowlersValid
                ? "bg-orange-50 text-orange-800 border-orange-200"
                : "bg-red-50 text-red-700 border-red-200"
              }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Bowlers: <strong>{bowlersInXI}/5 Min</strong></span>
          </span>
        </div>

        {/* Quick Auto-Pick Action */}
        <button
          onClick={handleAutoPickXI}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-md shadow-amber-500/20"
          title="Auto-pick balanced optimal XI and 4 subs"
        >
          <Sparkles className="w-3.5 h-3.5" /> Auto-Pick Optimal XI
        </button>
      </div>

      {!isOverseasValid && (
        <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 shadow-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
          <span><strong>BCCI Rule:</strong> Maximum 4 Overseas players allowed in Playing XI ({overseasInXI} currently selected).</span>
        </div>
      )}

      {/* Clean Unified Section Tabs */}
      <div className="flex p-1 rounded-2xl bg-gray-100/90 border border-black/[0.04]">
        <button
          onClick={() => {
            soundEngine.playPopSound(500);
            setActiveTab("xi");
          }}
          className={`flex-1 py-2.5 text-xs font-extrabold uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 ${activeTab === "xi"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500 hover:text-gray-800"
            }`}
        >
          <Users className="w-3.5 h-3.5 text-emerald-600" />
          Starting XI ({playingXI.length}/11)
        </button>

        <button
          onClick={() => {
            soundEngine.playPopSound(500);
            setActiveTab("subs");
          }}
          className={`flex-1 py-2.5 text-xs font-extrabold uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 ${activeTab === "subs"
              ? "bg-white text-purple-900 shadow-sm"
              : "text-gray-500 hover:text-gray-800"
            }`}
        >
          <Zap className="w-3.5 h-3.5 text-purple-600" />
          4 Impact Subs ({impactSubs.length}/4)
        </button>

        <button
          onClick={() => {
            soundEngine.playPopSound(500);
            setActiveTab("bench");
          }}
          className={`flex-1 py-2.5 text-xs font-extrabold uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 ${activeTab === "bench"
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-500 hover:text-gray-800"
            }`}
        >
          <Users className="w-3.5 h-3.5 text-gray-500" />
          Squad Bench ({benchPlayers.length})
        </button>
      </div>

      {/* TAB 1: STARTING XI (1 to 11) */}
      {activeTab === "xi" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Batting Order (1 to 11)
            </span>
            <span className="text-[10px] font-medium text-gray-400">
              Drag or tap Swap to replace
            </span>
          </div>

          <div
            onDragOver={(e) => handleDragOver(e, "xi_container")}
            className="space-y-1.5"
          >
            {playingXI.map((player, idx) => {
              const roleBadge =
                player.role === "Batsman"
                  ? "text-blue-700 bg-blue-50 border-blue-200"
                  : player.role === "Wicketkeeper"
                    ? "text-amber-700 bg-amber-50 border-amber-200"
                    : player.role === "All-rounder"
                      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
                      : "text-purple-700 bg-purple-50 border-purple-200";

              return (
                <div
                  key={player.name}
                  draggable
                  onDragStart={() => handleDragStart(player, "xi", idx)}
                  onDragOver={(e) => handleDragOver(e, `xi_${idx}`)}
                  onDrop={() => handleDrop("xi", idx)}
                  className={`py-2.5 px-3.5 rounded-2xl bg-white border transition-all cursor-grab active:cursor-grabbing shadow-xs flex items-center justify-between gap-3 ${dragOverTarget === `xi_${idx}`
                      ? "border-amber-400 ring-2 ring-amber-400/20 bg-amber-50/50 scale-[1.01]"
                      : "border-black/[0.06] hover:border-black/[0.15] hover:bg-gray-50/50"
                    }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-6 h-6 rounded-xl bg-gray-100 text-[11px] font-extrabold text-gray-600 flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>

                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                        {player.name}
                      </span>
                      <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${roleBadge}`}>
                        {player.role === "Wicketkeeper" ? "WK" : player.role}
                      </span>
                      {player.overseas && (
                        <span className="text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-md shrink-0 flex items-center gap-0.5">
                          <Plane className="w-2.5 h-2.5" /> OS
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-extrabold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200/80">
                      ★ {player.rating}
                    </span>

                    {/* Quick Swap Button */}
                    <button
                      onClick={() => handleOpenSwap(player, "xi", idx)}
                      className="px-2.5 py-1 rounded-xl bg-gray-100 hover:bg-gray-200 active:scale-95 text-xs font-bold text-gray-700 flex items-center gap-1 border border-black/[0.04] transition"
                      title="Swap this player"
                    >
                      <ArrowUpDown className="w-3 h-3 text-gray-500" />
                      <span>Swap</span>
                    </button>

                    {/* Reorder Arrows */}
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => handleSwapXI(idx, idx - 1)}
                        disabled={idx === 0}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-[9px] font-bold transition active:scale-90 ${idx === 0
                            ? "text-gray-300 bg-gray-50 cursor-not-allowed"
                            : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                          }`}
                        title="Move up"
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => handleSwapXI(idx, idx + 1)}
                        disabled={idx === playingXI.length - 1}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-[9px] font-bold transition active:scale-90 ${idx === playingXI.length - 1
                            ? "text-gray-300 bg-gray-50 cursor-not-allowed"
                            : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                          }`}
                        title="Move down"
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: 4 DESIGNATED IMPACT SUBSTITUTES */}
      {activeTab === "subs" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 fill-purple-600 text-purple-600" />
              4 Designated Impact Substitutes
            </span>
            <span className="text-[10px] text-gray-400 font-medium">
              Activate 1 during the match
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {impactSubs.map((sub, idx) => (
              <div
                key={sub.name}
                className="p-3.5 rounded-2xl bg-white border border-purple-200/90 shadow-xs flex items-center justify-between gap-2 hover:border-purple-400 transition"
              >
                <div className="min-w-0 flex-1">
                  <span className="text-[9px] font-bold uppercase text-purple-600 block mb-0.5">
                    Impact Option #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                      {sub.name}
                    </span>
                    {sub.overseas && (
                      <span className="text-[8px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded shrink-0">
                        OS
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium">
                    {sub.role === "Wicketkeeper" ? "WK" : sub.role}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-extrabold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-xl border border-purple-200">
                    ★ {sub.rating}
                  </span>
                  <button
                    onClick={() => handleOpenSwap(sub, "subs", idx)}
                    className="px-2.5 py-1 rounded-xl bg-purple-100/70 hover:bg-purple-200 active:scale-95 text-purple-800 text-xs font-bold flex items-center gap-1 transition"
                    title="Swap Impact Sub"
                  >
                    <ArrowUpDown className="w-3 h-3" />
                    <span>Swap</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: SQUAD BENCH */}
      {activeTab === "bench" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-800 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-gray-500" />
              Squad Bench ({benchPlayers.length} Available)
            </span>
            <span className="text-[10px] text-gray-400 font-medium">
              Tap any player to swap into Starting XI
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {benchPlayers.map((player, idx) => (
              <div
                key={player.name}
                onClick={() => {
                  setSwapModalTarget({ player: playingXI[playingXI.length - 1], source: "xi", index: playingXI.length - 1 });
                }}
                className="py-3 px-3.5 rounded-2xl bg-white border border-black/[0.06] hover:border-blue-400 active:scale-[0.99] transition cursor-pointer shadow-xs flex items-center justify-between gap-2 hover:bg-blue-50/20"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                      {player.name}
                    </span>
                    {player.overseas && (
                      <span className="text-[8px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded shrink-0">
                        OS
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 font-medium">
                    {player.role === "Wicketkeeper" ? "WK" : player.role}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-semibold text-gray-500">
                    ★ {player.rating}
                  </span>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-xl border border-blue-200">
                    + Swap in
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick-Swap Modal / Bottom Sheet */}
      {swapModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-black/[0.08] space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                  Select Replacement
                </span>
                <h3 className="text-base font-extrabold text-gray-900">
                  Swap out {swapModalTarget.player.name}
                </h3>
              </div>
              <button
                onClick={() => setSwapModalTarget(null)}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Available Players ({[...impactSubs, ...benchPlayers].filter((p) => p.name !== swapModalTarget.player.name).length}):
              </span>
              <div className="space-y-1.5 max-h-[50vh] overflow-y-auto pr-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {[...impactSubs, ...benchPlayers]
                  .filter((p) => p.name !== swapModalTarget.player.name)
                  .map((candidate) => (
                    <button
                      key={candidate.name}
                      onClick={() => handleExecuteQuickSwap(candidate)}
                      className="w-full p-3 rounded-2xl border border-black/[0.06] hover:border-blue-500 hover:bg-blue-50/50 active:scale-[0.99] transition flex items-center justify-between text-left shadow-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-gray-900">
                            {candidate.name}
                          </span>
                          {candidate.overseas && (
                            <span className="text-[8px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1 rounded">
                              OS
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-400">
                          {candidate.role}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
                        ★ {candidate.rating}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
