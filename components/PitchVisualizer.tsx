"use client";
import React from "react";
import { Shield, Star, Zap, Plane } from "lucide-react";

interface Player {
  name: string;
  role: string;
  price: number | string;
  rating: number;
  overseas?: boolean;
  style?: string;
  country?: string;
}

interface PitchVisualizerProps {
  squad: Player[];
  teamName: string;
  teamColor: string;
}

export default function PitchVisualizer({
  squad,
  teamName,
  teamColor,
}: PitchVisualizerProps) {
  // Sort squad into best Playing XI based on rating and IPL composition rules
  const sortedSquad = [...squad].sort((a, b) => (b.rating || 0) - (a.rating || 0));

  const batsmen = sortedSquad.filter((p) => p.role === "Batsman");
  const keepers = sortedSquad.filter((p) => p.role === "Wicketkeeper");
  const allRounders = sortedSquad.filter((p) => p.role === "All-rounder");
  const bowlers = sortedSquad.filter((p) => p.role === "Bowler");

  // Pick balanced 11: 1 Wicketkeeper, 3-4 Batsmen, 2-3 All-rounders, 3-4 Bowlers (Max 4 Overseas)
  const xi: (Player & { positionLabel: string; slot: number })[] = [];
  let overseasCount = 0;

  const tryAddPlayer = (p: Player | undefined, slotLabel: string, slotNum: number) => {
    if (!p) return false;
    if (xi.some((item) => item.name === p.name)) return false;
    if (p.overseas && overseasCount >= 4) return false;

    if (p.overseas) overseasCount++;
    xi.push({ ...p, positionLabel: slotLabel, slot: slotNum });
    return true;
  };

  // 1 & 2: Openers
  const opener1 = batsmen[0] || sortedSquad[0];
  tryAddPlayer(opener1, "Opener (1)", 1);

  const opener2 = batsmen.find((p) => p.name !== opener1?.name) || sortedSquad[1];
  tryAddPlayer(opener2, "Opener (2)", 2);

  // 3: #3 Anchor
  const num3 = batsmen.find((p) => !xi.some((x) => x.name === p.name)) || sortedSquad[2];
  tryAddPlayer(num3, "Top Order (3)", 3);

  // 4: Wicketkeeper
  const wk = keepers[0] || sortedSquad.find((p) => !xi.some((x) => x.name === p.name));
  tryAddPlayer(wk, "Wicketkeeper (4)", 4);

  // 5 & 6: Middle Order / All-Rounders
  const mid1 =
    allRounders[0] ||
    batsmen.find((p) => !xi.some((x) => x.name === p.name)) ||
    sortedSquad[4];
  tryAddPlayer(mid1, "Middle Order (5)", 5);

  const mid2 =
    allRounders.find((p) => !xi.some((x) => x.name === p.name)) ||
    batsmen.find((p) => !xi.some((x) => x.name === p.name)) ||
    sortedSquad[5];
  tryAddPlayer(mid2, "Finisher (6)", 6);

  // 7: All-Rounder
  const all1 =
    allRounders.find((p) => !xi.some((x) => x.name === p.name)) ||
    sortedSquad.find((p) => !xi.some((x) => x.name === p.name));
  tryAddPlayer(all1, "All-Rounder (7)", 7);

  // 8, 9, 10, 11: Bowlers
  const b1 =
    bowlers[0] || sortedSquad.find((p) => !xi.some((x) => x.name === p.name));
  tryAddPlayer(b1, "Strike Pacer (8)", 8);

  const b2 =
    bowlers.find((p) => !xi.some((x) => x.name === p.name)) ||
    sortedSquad.find((p) => !xi.some((x) => x.name === p.name));
  tryAddPlayer(b2, "Spinner (9)", 9);

  const b3 =
    bowlers.find((p) => !xi.some((x) => x.name === p.name)) ||
    sortedSquad.find((p) => !xi.some((x) => x.name === p.name));
  tryAddPlayer(b3, "Pacer (10)", 10);

  const b4 =
    bowlers.find((p) => !xi.some((x) => x.name === p.name)) ||
    sortedSquad.find((p) => !xi.some((x) => x.name === p.name));
  tryAddPlayer(b4, "Death Specialist (11)", 11);

  // Fill up if squad was smaller than 11
  sortedSquad.forEach((p, idx) => {
    if (xi.length < 11 && !xi.some((x) => x.name === p.name)) {
      xi.push({ ...p, positionLabel: `Player (${xi.length + 1})`, slot: xi.length + 1 });
    }
  });

  const avgRating =
    xi.length > 0
      ? (xi.reduce((acc, curr) => acc + (curr.rating || 80), 0) / xi.length).toFixed(1)
      : "0";

  return (
    <div className="w-full">
      {/* Field Stadium Header */}
      <div className="flex items-center justify-between mb-3 px-2">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-500" />
          <h3 className="text-[13px] font-bold text-gray-900 uppercase tracking-wider">
            Simulated Playing XI Lineup
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase font-bold text-gray-400">
            XI Avg Rating:
          </span>
          <span className="text-emerald-600 font-extrabold text-[13px] tabular-nums">
            ⭐ {avgRating}
          </span>
        </div>
      </div>

      {/* 2D Stadium Cricket Pitch Graphic */}
      <div className="relative w-full rounded-2xl overflow-hidden bg-gradient-to-b from-emerald-800 via-emerald-700 to-emerald-900 p-4 border-2 border-emerald-600/40 shadow-inner">
        {/* Inner Pitch Lines */}
        <div className="absolute inset-4 rounded-xl border border-white/20 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-72 bg-amber-100/15 border border-amber-200/20 rounded-md pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border border-white/15 pointer-events-none" />

        {/* 11 Players Grid in Field Position */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {xi.map((player, i) => {
            const isCaptain = i === 0;
            return (
              <div
                key={i}
                className="bg-black/40 backdrop-blur-md border border-white/20 rounded-xl p-2.5 text-left text-white shadow-md hover:bg-black/50 transition-all hover:scale-[1.02]"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] font-black text-amber-300 uppercase tracking-widest flex items-center gap-1">
                    #{i + 1} {player.positionLabel.split(" ")[0]}
                  </span>
                  <div className="flex items-center gap-1">
                    {player.overseas && (
                      <span className="text-[8px] bg-blue-500/80 px-1 py-0.5 rounded text-white flex items-center gap-0.5">
                        <Plane className="w-2 h-2" /> OS
                      </span>
                    )}
                    <span className="text-[10px] font-bold text-amber-400">
                      ★{player.rating}
                    </span>
                  </div>
                </div>
                <div className="font-bold text-[12px] text-white truncate leading-tight">
                  {player.name} {isCaptain && <span className="text-amber-400 font-black">(C)</span>}
                </div>
                <div className="flex items-center justify-between mt-1 text-[10px] text-gray-300">
                  <span className="truncate text-gray-300 text-[9px]">{player.role}</span>
                  <span className="font-bold text-emerald-300 text-[10px]">
                    ₹{player.price}Cr
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
