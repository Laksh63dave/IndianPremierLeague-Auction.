"use client";
import React from "react";
import { Shield, Plane, Star } from "lucide-react";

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
  sortedSquad.forEach((p) => {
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
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-yellow-400 border-2 border-black flex items-center justify-center text-black shadow-[2px_2px_0px_#000]">
            <Shield className="w-4 h-4 stroke-[2.5]" />
          </div>
          <h3 className="text-xs sm:text-sm font-black text-black uppercase tracking-wider">
            Simulated Playing XI Lineup
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="nb-badge nb-badge-yellow flex items-center gap-1 font-mono">
            <Star className="w-3 h-3 fill-black text-black" />
            Avg {avgRating}
          </span>
        </div>
      </div>

      {/* 2D Stadium Cricket Pitch Graphic */}
      <div className="relative w-full rounded-2xl overflow-hidden bg-[#15803d] p-4 sm:p-5 border-3 border-black shadow-[6px_6px_0px_#000]">
        {/* Inner Pitch Lines */}
        <div className="absolute inset-3 rounded-xl border-2 border-white/40 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-60 bg-[#fef08a] border-2 border-black rounded-lg pointer-events-none shadow-[2px_2px_0px_#000]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full border-2 border-dashed border-white/50 pointer-events-none" />

        {/* 11 Players Grid in Field Position */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {xi.map((player, i) => {
            const isCaptain = i === 0;
            return (
              <div
                key={i}
                className="bg-white border-2 border-black rounded-lg p-3 text-left text-black transition-all shadow-[2px_2px_0px_#000] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[9px] font-black text-black bg-yellow-300 border border-black px-1.5 py-0.5 rounded uppercase tracking-wider flex items-center gap-1">
                    #{i + 1} {player.positionLabel.split(" ")[0]}
                  </span>
                  <div className="flex items-center gap-1">
                    {player.overseas && (
                      <span className="text-[8px] font-black bg-sky-200 border border-black px-1 py-0.2 rounded text-black flex items-center gap-0.5">
                        <Plane className="w-2.5 h-2.5" /> OS
                      </span>
                    )}
                    <span className="text-[10px] font-black text-black bg-zinc-100 border border-black px-1 rounded font-mono">
                      {player.rating}
                    </span>
                  </div>
                </div>
                <div className="font-black text-xs text-black truncate leading-tight">
                  {player.name} {isCaptain && <span className="text-amber-600 font-black">(C)</span>}
                </div>
                <div className="flex items-center justify-between mt-1.5 text-[10px] pt-1.5 border-t border-black/20">
                  <span className="truncate text-zinc-600 font-bold text-[9px] uppercase">{player.role}</span>
                  <span className="font-mono font-black text-black bg-emerald-200 border border-black px-1.5 py-0.2 rounded text-[9px]">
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
