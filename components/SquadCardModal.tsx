"use client";
import { useEffect, useRef } from "react";
import { Download, X } from "lucide-react";

export interface SquadCardPlayer {
  name: string;
  role: string;
  price?: number;
  overseas?: boolean;
  rating?: number;
}

interface SquadCardModalProps {
  ownerName: string;
  teamName: string;
  purseLeft: number;
  startingPurse?: number;
  squad: SquadCardPlayer[];
  maxSquadSize?: number;
  captainName?: string;
  wicketkeeperName?: string;
  impactPlayerName?: string;
  onClose: () => void;
}

const TEAM_COLORS: Record<string, string> = {
  "Mumbai Indians": "#004BA0",
  "Chennai Super Kings": "#ffd000",
  "Royal Challengers Bangalore": "#e11d2a",
  "Kolkata Knight Riders": "#3b1c6e",
  "Delhi Capitals": "#0576ff",
  "Punjab Kings": "#ed1b1b",
  "Rajasthan Royals": "#d60e71",
  "Sunrisers Hyderabad": "#eb5d1b",
  "Gujarat Titans": "#0c2140",
  "Lucknow Super Giants": "#cb165e",
};

const TEAM_SHORT_NAMES: Record<string, string> = {
  "Mumbai Indians": "Mumbai",
  "Chennai Super Kings": "Chennai",
  "Royal Challengers Bangalore": "Bangalore",
  "Kolkata Knight Riders": "Kolkata",
  "Delhi Capitals": "Delhi",
  "Punjab Kings": "Punjab",
  "Rajasthan Royals": "Rajasthan",
  "Sunrisers Hyderabad": "Hyderabad",
  "Gujarat Titans": "Gujarat",
  "Lucknow Super Giants": "Lucknow",
};

function formatCrNum(value: number) {
  const rounded = +Number(value || 0).toFixed(2);
  return Number.isInteger(rounded) ? `${rounded}` : `${rounded}`;
}

function isLightHex(hex: string) {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 185;
}

const CARD_FONT =
  '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", "Helvetica Neue", Arial, sans-serif';

export default function SquadCardModal({
  ownerName,
  teamName,
  purseLeft,
  startingPurse = 120,
  squad,
  maxSquadSize = 15,
  captainName,
  wicketkeeperName,
  impactPlayerName,
  onClose,
}: SquadCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1080;
    const H = 1350;
    const HEADER_H = 344;
    const FOOTER_H = 102;
    const PAD_X = 64;
    const COL_GAP = 56;
    const COL_W = (W - PAD_X * 2 - COL_GAP) / 2;
    const LEFT_X = PAD_X;
    const RIGHT_X = PAD_X + COL_W + COL_GAP;

    canvas.width = W;
    canvas.height = H;

    const headerBg = TEAM_COLORS[teamName] || "#d60e71";
    const lightHeader = isLightHex(headerBg);
    const headerText = lightHeader ? "#111827" : "#ffffff";
    const headerSub = lightHeader ? "rgba(17,24,39,0.78)" : "rgba(255,255,255,0.94)";

    // White base background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // Top franchise color banner
    ctx.fillStyle = headerBg;
    ctx.fillRect(0, 0, W, HEADER_H);

    const safeOwner = (ownerName || "captain").trim();
    const shortCity = TEAM_SHORT_NAMES[teamName] || teamName.split(" ")[0] || teamName;
    const safePurse = +Math.max(0, purseLeft).toFixed(2);
    const spent = +Math.max(0, startingPurse - safePurse).toFixed(2);
    const placesLeft = Math.max(0, maxSquadSize - squad.length);

    // "{owner}'s squad"
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = headerSub;
    ctx.font = `800 38px ${CARD_FONT}`;
    ctx.fillText(`${safeOwner}'s squad`, PAD_X, 82);

    // Hero Franchise City Name (auto-fit width)
    ctx.fillStyle = headerText;
    let heroSize = 140;
    ctx.font = `900 ${heroSize}px ${CARD_FONT}`;
    const maxHeroW = W - PAD_X * 2;
    while (ctx.measureText(shortCity).width > maxHeroW && heroSize > 84) {
      heroSize -= 4;
      ctx.font = `900 ${heroSize}px ${CARD_FONT}`;
    }
    ctx.fillText(shortCity, PAD_X - 4, 200);

    // 4-column summary stats
    const stats = [
      { label: "Players", value: `${squad.length}`, x: PAD_X },
      { label: "Spent", value: `₹${formatCrNum(spent)} Cr`, x: PAD_X + 188 },
      { label: "Purse left", value: `₹${formatCrNum(safePurse)} Cr`, x: PAD_X + 474 },
      { label: "Places left", value: `${placesLeft}`, x: PAD_X + 754 },
    ];

    stats.forEach((s) => {
      ctx.fillStyle = headerSub;
      ctx.font = `700 22px ${CARD_FONT}`;
      ctx.fillText(s.label, s.x, 266);

      ctx.fillStyle = headerText;
      ctx.font = `900 38px ${CARD_FONT}`;
      ctx.fillText(s.value, s.x, 314);
    });

    // Group players matching reference layout
    const byPriceDesc = (a: SquadCardPlayer, b: SquadCardPlayer) =>
      Number(b.price || 0) - Number(a.price || 0);

    const batters = squad.filter((p) => p.role === "Batsman").sort(byPriceDesc);
    const keepers = squad.filter((p) => p.role === "Wicketkeeper").sort(byPriceDesc);
    const allRounders = squad.filter((p) => p.role === "All-rounder").sort(byPriceDesc);
    const bowlers = squad.filter((p) => p.role === "Bowler").sort(byPriceDesc);

    const leftTotalUnits = 2 + batters.length + keepers.length;
    const rightTotalUnits = 2 + allRounders.length + bowlers.length;
    const maxUnits = Math.max(leftTotalUnits, rightTotalUnits, 6);

    const bodyTop = HEADER_H + 58;
    const bodyBottom = H - FOOTER_H - 96;
    const availH = bodyBottom - bodyTop;

    // Scale row spacing smoothly so 11–15 players always fit cleanly
    const idealRowH = 60;
    const idealCatGap = 24;
    const estimatedNeeded =
      maxUnits * idealRowH + 2 * 56 + idealCatGap;
    const scale = estimatedNeeded > availH ? availH / estimatedNeeded : 1;

    const catFont = Math.round(Math.max(24, 34 * scale));
    const rowFont = Math.round(Math.max(20, 29 * scale));
    const rowStep = Math.round(Math.max(36, 56 * scale));
    const catHeaderStep = Math.round(Math.max(40, 58 * scale));
    const catGap = Math.round(Math.max(16, 26 * scale));

    const drawCategory = (
      title: string,
      list: SquadCardPlayer[],
      colX: number,
      startY: number
    ): number => {
      let y = startY;

      // Category title (left) + count (right)
      ctx.fillStyle = "#111827";
      ctx.font = `900 ${catFont}px ${CARD_FONT}`;
      ctx.textAlign = "left";
      ctx.fillText(title, colX, y);

      ctx.textAlign = "right";
      ctx.font = `800 ${catFont}px ${CARD_FONT}`;
      ctx.fillText(`${list.length}`, colX + COL_W, y);

      // Thick solid dark underline
      ctx.fillStyle = "#111827";
      ctx.fillRect(colX, y + 12, COL_W, 4);

      y += catHeaderStep;

      // Player rows
      list.forEach((p) => {
        const priceStr = `₹${formatCrNum(Number(p.price || 0))} Cr`;
        ctx.font = `800 ${rowFont}px ${CARD_FONT}`;
        const priceW = ctx.measureText(priceStr).width;
        const maxNameW = COL_W - priceW - 18;

        let badges = "";
        if (p.name === captainName) badges += " (C)";
        if (p.name === wicketkeeperName) badges += " (WK)";
        if (p.name === impactPlayerName) badges += " (IP)";
        if (p.overseas) badges += " *";
        let displayName = `${p.name}${badges}`;
        if (ctx.measureText(displayName).width > maxNameW) {
          const suffix = `…${badges}`;
          let trimmed = p.name;
          while (
            trimmed.length > 3 &&
            ctx.measureText(trimmed + suffix).width > maxNameW
          ) {
            trimmed = trimmed.slice(0, -1);
          }
          displayName = trimmed + suffix;
        }

        ctx.fillStyle = "#111827";
        ctx.textAlign = "left";
        ctx.fillText(displayName, colX, y);

        ctx.textAlign = "right";
        ctx.fillText(priceStr, colX + COL_W, y);

        y += rowStep;
      });

      return y + catGap;
    };

    // Left column: Batters, Wicket-keepers
    const afterBatters = drawCategory("Batters", batters, LEFT_X, bodyTop);
    drawCategory("Wicket-keepers", keepers, LEFT_X, afterBatters);

    // Right column: All-rounders, Bowlers
    const afterAll = drawCategory("All-rounders", allRounders, RIGHT_X, bodyTop);
    drawCategory("Bowlers", bowlers, RIGHT_X, afterAll);

    // Footnote
    ctx.textAlign = "left";
    ctx.fillStyle = "#374151";
    ctx.font = `600 22px ${CARD_FONT}`;
    ctx.fillText("* Overseas. Bold: bought in this auction.", PAD_X, H - FOOTER_H - 36);

    // Bottom royal blue footer bar
    ctx.fillStyle = "#0052ff";
    ctx.fillRect(0, H - FOOTER_H, W, FOOTER_H);

    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.font = `900 38px ${CARD_FONT}`;
    ctx.fillText("laksh-iplauction.vercel.app", PAD_X, H - FOOTER_H / 2 + 1);

    ctx.textAlign = "right";
    ctx.font = `800 27px ${CARD_FONT}`;
    ctx.fillText("Play the IPL auction game", W - PAD_X, H - FOOTER_H / 2 + 1);
  }, [ownerName, teamName, purseLeft, startingPurse, squad, maxSquadSize, captainName, wicketkeeperName, impactPlayerName]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const slug = `${(ownerName || "captain").toLowerCase().replace(/\s+/g, "-")}-${(
      TEAM_SHORT_NAMES[teamName] || teamName
    )
      .toLowerCase()
      .replace(/\s+/g, "-")}-squad.png`;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = slug;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-[260] flex items-center justify-center bg-black/60 backdrop-blur-md p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white/95 backdrop-blur-2xl border border-white rounded-[28px] p-4 sm:p-5 max-w-[440px] w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-gray-800">
            Squad Card
          </span>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-black/[0.06] hover:bg-black/[0.1] flex items-center justify-center text-gray-500 hover:text-gray-900 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden shadow-lg border border-black/[0.08] bg-white">
          <canvas
            ref={canvasRef}
            className="w-full h-auto block"
            style={{ aspectRatio: "1080 / 1350" }}
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleDownload}
            className="flex-1 py-3 rounded-2xl bg-[#0052ff] hover:bg-[#0043d1] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition active:scale-[0.98] shadow-lg shadow-blue-500/25"
          >
            <Download className="w-4 h-4" /> Download PNG
          </button>
          <button
            onClick={onClose}
            className="px-4 py-3 rounded-2xl bg-black/[0.05] hover:bg-black/[0.09] text-gray-700 text-xs font-bold uppercase tracking-wider transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
