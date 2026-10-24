"use client";
import React, { useState, useEffect } from "react";
import {
  Users,
  Shield,
  Plane,
  Flame,
  ArrowUpDown,
  Zap,
  Sparkles,
  AlertTriangle,
  X,
  Star,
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

  // Bench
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

  const handleDrop = (
    targetSource: "xi" | "subs" | "bench",
    targetIndex?: number
  ) => {
    if (!draggedItem) return;
    soundEngine.playPopSound(650);

    const { player, source, index: sourceIndex } = draggedItem;

    if (source === targetSource && targetIndex !== undefined) {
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
    pool.sort((a, b) => b.rating - a.rating);

    const xi: MatchPlayer[] = [];
    let overseasCount = 0;

    const bestKeeper = pool.find((p) => p.role === "Wicketkeeper");
    if (bestKeeper) {
      xi.push(bestKeeper);
      if (bestKeeper.overseas) overseasCount++;
    }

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

    for (const p of pool) {
      if (xi.length >= 11) break;
      if (xi.some((x) => x.name === p.name)) continue;
      if (p.overseas && overseasCount >= 4) continue;
      xi.push(p);
      if (p.overseas) overseasCount++;
    }

    xi.sort((a, b) => {
      const order = { Batsman: 1, Wicketkeeper: 2, "All-rounder": 3, Bowler: 4 };
      const roleA = order[a.role as keyof typeof order] || 5;
      const roleB = order[b.role as keyof typeof order] || 5;
      return roleA - roleB || b.rating - a.rating;
    });

    const remaining = pool.filter((p) => !xi.some((x) => x.name === p.name));
    const subs = remaining.slice(0, 4);

    setPlayingXI(xi.slice(0, 11));
    setImpactSubs(subs.slice(0, 4));
  };

  const [activeTab, setActiveTab] = useState<"xi" | "subs" | "bench">("xi");
  const [swapModalTarget, setSwapModalTarget] = useState<{
    player: MatchPlayer;
    source: "xi" | "subs";
    index: number;
  } | null>(null);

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
    <div className={`w-full text-left space-y-4 font-sans text-black ${isModal ? "p-4 sm:p-6" : ""}`}>
      {/* Header & Compliance Strip */}
      <div className="bg-white border-2.5 border-black p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[4px_4px_0px_#000]">
        {/* Compliance Status Badges */}
        <div className="flex items-center gap-2 flex-wrap text-xs font-black">
          <span
            className={`px-3 py-1.5 rounded-lg border-2 border-black flex items-center gap-1.5 shadow-[2px_2px_0px_#000] uppercase ${
              isXIComplete
                ? "bg-emerald-300 text-black"
                : "bg-red-300 text-black"
            }`}
          >
            <Users className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>XI: {playingXI.length}/11</span>
          </span>

          <span
            className={`px-3 py-1.5 rounded-lg border-2 border-black flex items-center gap-1.5 shadow-[2px_2px_0px_#000] uppercase ${
              isOverseasValid
                ? "bg-sky-200 text-black"
                : "bg-red-300 text-black"
            }`}
          >
            <Plane className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Overseas: {overseasInXI}/4 Max</span>
          </span>

          <span
            className={`px-3 py-1.5 rounded-lg border-2 border-black flex items-center gap-1.5 shadow-[2px_2px_0px_#000] uppercase ${
              isKeepersValid
                ? "bg-yellow-300 text-black"
                : "bg-red-300 text-black"
            }`}
          >
            <Shield className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>WK: {keepersInXI}</span>
          </span>

          <span
            className={`px-3 py-1.5 rounded-lg border-2 border-black flex items-center gap-1.5 shadow-[2px_2px_0px_#000] uppercase ${
              isBowlersValid
                ? "bg-orange-300 text-black"
                : "bg-red-300 text-black"
            }`}
          >
            <Flame className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Bowlers: {bowlersInXI}/5 Min</span>
          </span>
        </div>

        {/* Quick Auto-Pick Action */}
        <button
          onClick={handleAutoPickXI}
          className="nb-btn nb-btn-primary px-4 py-2 text-xs uppercase tracking-wider flex items-center justify-center cursor-pointer"
          title="Auto-pick balanced optimal XI and 4 subs"
        >
          <Sparkles className="w-3.5 h-3.5 mr-1.5 stroke-[2.5]" /> Auto-Pick Optimal XI
        </button>
      </div>

      {!isOverseasValid && (
        <div className="p-3.5 rounded-xl bg-red-100 border-2.5 border-black text-black text-xs font-bold flex items-center gap-2 shadow-[3px_3px_0px_#000]">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 stroke-[2.5]" />
          <span><strong>BCCI Rule:</strong> Maximum 4 Overseas players allowed in Playing XI ({overseasInXI} currently selected).</span>
        </div>
      )}

      {/* Clean Unified Section Tabs */}
      <div className="bg-white border-2.5 border-black p-1.5 rounded-xl flex gap-1.5 shadow-[3px_3px_0px_#000]">
        <button
          onClick={() => {
            soundEngine.playPopSound(500);
            setActiveTab("xi");
          }}
          className={`flex-1 py-2.5 text-xs font-black uppercase tracking-wider rounded-lg transition flex items-center justify-center gap-2 cursor-pointer border-2 ${
            activeTab === "xi"
              ? "bg-yellow-400 text-black border-black shadow-[2px_2px_0px_#000]"
              : "text-zinc-600 hover:text-black hover:bg-zinc-100 border-transparent"
          }`}
        >
          <Users className="w-3.5 h-3.5 stroke-[2.5]" />
          Starting XI ({playingXI.length}/11)
        </button>

        <button
          onClick={() => {
            soundEngine.playPopSound(500);
            setActiveTab("subs");
          }}
          className={`flex-1 py-2.5 text-xs font-black uppercase tracking-wider rounded-lg transition flex items-center justify-center gap-2 cursor-pointer border-2 ${
            activeTab === "subs"
              ? "bg-cyan-300 text-black border-black shadow-[2px_2px_0px_#000]"
              : "text-zinc-600 hover:text-black hover:bg-zinc-100 border-transparent"
          }`}
        >
          <Zap className="w-3.5 h-3.5 stroke-[2.5]" />
          4 Impact Subs ({impactSubs.length}/4)
        </button>

        <button
          onClick={() => {
            soundEngine.playPopSound(500);
            setActiveTab("bench");
          }}
          className={`flex-1 py-2.5 text-xs font-black uppercase tracking-wider rounded-lg transition flex items-center justify-center gap-2 cursor-pointer border-2 ${
            activeTab === "bench"
              ? "bg-emerald-300 text-black border-black shadow-[2px_2px_0px_#000]"
              : "text-zinc-600 hover:text-black hover:bg-zinc-100 border-transparent"
          }`}
        >
          <Users className="w-3.5 h-3.5 stroke-[2.5]" />
          Squad Bench ({benchPlayers.length})
        </button>
      </div>

      {/* TAB 1: STARTING XI (1 to 11) */}
      {activeTab === "xi" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-black" />
              Batting Order (1 to 11)
            </span>
            <span className="text-[11px] font-bold text-zinc-500">
              Drag or tap Swap to replace
            </span>
          </div>

          <div
            onDragOver={(e) => handleDragOver(e, "xi_container")}
            className="space-y-2"
          >
            {playingXI.map((player, idx) => {
              const roleBadge =
                player.role === "Batsman"
                  ? "bg-blue-100 text-black border-black"
                  : player.role === "Wicketkeeper"
                    ? "bg-yellow-200 text-black border-black"
                    : player.role === "All-rounder"
                      ? "bg-emerald-100 text-black border-black"
                      : "bg-red-100 text-black border-black";

              return (
                <div
                  key={player.name}
                  draggable
                  onDragStart={() => handleDragStart(player, "xi", idx)}
                  onDragOver={(e) => handleDragOver(e, `xi_${idx}`)}
                  onDrop={() => handleDrop("xi", idx)}
                  className={`py-2.5 px-3.5 rounded-xl border-2 border-black flex items-center justify-between gap-3 transition cursor-grab active:cursor-grabbing bg-white text-black shadow-[2px_2px_0px_#000] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000] ${
                    dragOverTarget === `xi_${idx}`
                      ? "bg-yellow-100 border-black"
                      : ""
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-7 h-7 rounded-lg bg-zinc-100 border-1.5 border-black text-[11px] font-black text-black flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>

                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="font-black text-xs sm:text-sm text-black truncate">
                        {player.name}
                      </span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md border ${roleBadge} uppercase`}>
                        {player.role === "Wicketkeeper" ? "WK" : player.role}
                      </span>
                      {player.overseas && (
                        <span className="text-[9px] font-bold text-black bg-sky-200 border border-black px-2 py-0.5 rounded-md shrink-0 flex items-center gap-1 uppercase">
                          <Plane className="w-2.5 h-2.5" /> OS
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono font-black text-black bg-yellow-200 border border-black px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Star className="w-3 h-3 fill-black text-black" />
                      {player.rating}
                    </span>

                    {/* Quick Swap Button */}
                    <button
                      onClick={() => handleOpenSwap(player, "xi", idx)}
                      className="px-2.5 py-1 rounded-md bg-white hover:bg-yellow-100 border border-black text-xs font-bold text-black flex items-center gap-1.5 transition cursor-pointer shadow-[1px_1px_0px_#000] active:translate-x-0.5 active:translate-y-0.5"
                      title="Swap this player"
                    >
                      <ArrowUpDown className="w-3 h-3 stroke-[2.5]" />
                      <span>Swap</span>
                    </button>

                    {/* Reorder Arrows */}
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleSwapXI(idx, idx - 1)}
                        disabled={idx === 0}
                        className={`w-7 h-7 rounded-md border border-black flex items-center justify-center text-[10px] font-black transition ${
                          idx === 0
                            ? "text-zinc-400 bg-zinc-100 opacity-40 cursor-not-allowed"
                            : "bg-white hover:bg-zinc-100 text-black cursor-pointer shadow-[1px_1px_0px_#000] active:translate-x-0.5 active:translate-y-0.5"
                        }`}
                        title="Move up"
                      >
                        ▲
                      </button>
                      <button
                        onClick={() => handleSwapXI(idx, idx + 1)}
                        disabled={idx === playingXI.length - 1}
                        className={`w-7 h-7 rounded-md border border-black flex items-center justify-center text-[10px] font-black transition ${
                          idx === playingXI.length - 1
                            ? "text-zinc-400 bg-zinc-100 opacity-40 cursor-not-allowed"
                            : "bg-white hover:bg-zinc-100 text-black cursor-pointer shadow-[1px_1px_0px_#000] active:translate-x-0.5 active:translate-y-0.5"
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
            <span className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-black stroke-[2.5]" />
              4 Designated Impact Substitutes
            </span>
            <span className="text-[11px] font-bold text-zinc-500">
              Activate 1 during the match
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {impactSubs.map((sub, idx) => (
              <div
                key={sub.name}
                className="p-3.5 rounded-xl bg-white border-2 border-black flex items-center justify-between gap-3 shadow-[3px_3px_0px_#000]"
              >
                <div className="min-w-0 flex-1">
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-600 block mb-0.5">
                    Impact Option #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-black text-xs sm:text-sm text-black truncate">
                      {sub.name}
                    </span>
                    {sub.overseas && (
                      <span className="text-[8px] font-bold text-black bg-sky-200 border border-black px-1.5 rounded shrink-0">
                        OS
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-zinc-500 font-bold uppercase">
                    {sub.role === "Wicketkeeper" ? "WK" : sub.role}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono font-black text-black bg-cyan-200 px-2 py-0.5 rounded-md border border-black flex items-center gap-1">
                    <Star className="w-3 h-3 fill-black text-black" />
                    {sub.rating}
                  </span>
                  <button
                    onClick={() => handleOpenSwap(sub, "subs", idx)}
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-cyan-100 border border-black text-black text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-[1px_1px_0px_#000] active:translate-x-0.5 active:translate-y-0.5"
                    title="Swap Impact Sub"
                  >
                    <ArrowUpDown className="w-3 h-3 stroke-[2.5]" />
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
            <span className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-black stroke-[2.5]" />
              Squad Bench ({benchPlayers.length} Available)
            </span>
            <span className="text-[11px] font-bold text-zinc-500">
              Tap any player to swap into Starting XI
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {benchPlayers.map((player) => (
              <div
                key={player.name}
                onClick={() => {
                  setSwapModalTarget({ player: playingXI[playingXI.length - 1], source: "xi", index: playingXI.length - 1 });
                }}
                className="py-3 px-3.5 rounded-xl border-2 border-black bg-white hover:bg-yellow-50 transition cursor-pointer flex items-center justify-between gap-3 text-black shadow-[2px_2px_0px_#000]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-black text-xs sm:text-sm text-black truncate">
                      {player.name}
                    </span>
                    {player.overseas && (
                      <span className="text-[8px] font-bold text-black bg-sky-200 border border-black px-1.5 rounded shrink-0">
                        OS
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-zinc-500 font-bold uppercase">
                    {player.role === "Wicketkeeper" ? "WK" : player.role}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono font-black text-black bg-zinc-100 px-2 py-0.5 rounded-md border border-black flex items-center gap-1">
                    <Star className="w-3 h-3 fill-black text-black" />
                    {player.rating}
                  </span>
                  <span className="text-[10px] font-black text-black bg-emerald-300 px-2.5 py-1 rounded-md border border-black uppercase shadow-[1px_1px_0px_#000]">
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
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white text-black rounded-t-2xl sm:rounded-2xl p-6 border-3 border-black space-y-4 max-h-[85vh] overflow-y-auto shadow-[6px_6px_0px_#000]">
            <div className="flex items-center justify-between border-b-2 border-black pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-black bg-yellow-300 border border-black px-2 py-0.5 rounded-md inline-block">
                  Select Replacement
                </span>
                <h3 className="text-base font-black text-black mt-1.5 uppercase">
                  Swap out {swapModalTarget.player.name}
                </h3>
              </div>
              <button
                onClick={() => setSwapModalTarget(null)}
                className="w-8 h-8 rounded-lg bg-zinc-100 hover:bg-zinc-200 border border-black flex items-center justify-center text-black font-bold text-sm transition cursor-pointer shadow-[1px_1px_0px_#000]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black text-zinc-700 uppercase tracking-wider">
                Available Players ({[...impactSubs, ...benchPlayers].filter((p) => p.name !== swapModalTarget.player.name).length}):
              </span>
              <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {[...impactSubs, ...benchPlayers]
                  .filter((p) => p.name !== swapModalTarget.player.name)
                  .map((candidate) => (
                    <button
                      key={candidate.name}
                      onClick={() => handleExecuteQuickSwap(candidate)}
                      className="w-full p-3 rounded-lg border-2 border-black bg-white hover:bg-yellow-100 transition flex items-center justify-between text-left cursor-pointer shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-black">
                            {candidate.name}
                          </span>
                          {candidate.overseas && (
                            <span className="text-[8px] font-bold text-black bg-sky-200 border border-black px-1 rounded">
                              OS
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-zinc-500 font-bold uppercase">
                          {candidate.role}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-black text-black bg-yellow-200 px-2.5 py-0.5 rounded-md border border-black flex items-center gap-1">
                        <Star className="w-3 h-3 fill-black text-black" />
                        {candidate.rating}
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
