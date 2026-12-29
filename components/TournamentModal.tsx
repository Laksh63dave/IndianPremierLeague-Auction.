"use client";
import { useState, useEffect, useRef } from "react";
import {
  Trophy,
  Shield,
  Zap,
  Play,
  RotateCcw,
  Star,
  Users,
  ChevronRight,
  Flame,
  Award,
  Crown,
  Share2,
  Download,
  X,
  FastForward,
  Sparkles,
  Plane,
  AlertTriangle,
} from "lucide-react";

interface Player {
  name: string;
  role: string;
  rating: number;
  price?: number;
  overseas?: boolean;
  style?: string;
  country?: string;
}

interface Team {
  name: string;
  code?: string;
  color?: string;
  bg?: string;
  purse: number;
  squad: Player[];
  isUser?: boolean;
}

interface TournamentModalProps {
  userTeam: Team;
  allTeams: Team[];
  onClose: () => void;
  onSavePlayingXI?: (payload: {
    xi: string[];
    captain: string;
    wicketkeeper: string;
    impactPlayer: string;
  }) => void;
}

interface MatchState {
  team1: Team;
  team2: Team;
  stageName: string;
  innings: 1 | 2;
  overs: number;
  balls: number;
  runs: number;
  wickets: number;
  target?: number;
  commentary: string[];
  battingCard: { name: string; runs: number; balls: number; fours: number; sixes: number; out: boolean }[];
  bowlingCard: { name: string; overs: number; runs: number; wickets: number }[];
  isCompleted: boolean;
  winner?: Team;
  winMargin?: string;
}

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

export default function TournamentModal({
  userTeam,
  allTeams,
  onClose,
  onSavePlayingXI,
}: TournamentModalProps) {
  const [currentTab, setCurrentTab] = useState<"squad_select" | "playoffs" | "live_match" | "champion">("squad_select");
  
  // Playing XI Selection (ensures at least 1 WK if available)
  const [selectedXI, setSelectedXI] = useState<string[]>(() => {
    const sorted = [...userTeam.squad].sort((a, b) => b.rating - a.rating);
    const xi: string[] = [];
    let overseas = 0;
    const topWk = sorted.find((p) => p.role === "Wicketkeeper");
    if (topWk) {
      xi.push(topWk.name);
      if (topWk.overseas) overseas++;
    }
    for (const p of sorted) {
      if (xi.length >= 11) break;
      if (xi.includes(p.name)) continue;
      if (p.overseas) {
        if (overseas < 4) {
          xi.push(p.name);
          overseas++;
        }
      } else {
        xi.push(p.name);
      }
    }
    return xi;
  });

  const [captain, setCaptain] = useState<string>(() => selectedXI[0] || userTeam.squad[0]?.name || "");
  const [wicketkeeper, setWicketkeeper] = useState<string>(() => {
    const wk = userTeam.squad.find(
      (p) => selectedXI.includes(p.name) && p.role === "Wicketkeeper"
    );
    return wk?.name || selectedXI[0] || "";
  });
  const [impactPlayer, setImpactPlayer] = useState<string>(() => {
    const bench = userTeam.squad.filter((p) => !selectedXI.includes(p.name));
    return bench[0]?.name || "";
  });

  const autoFillBestXI = () => {
    const sorted = [...userTeam.squad].sort((a, b) => b.rating - a.rating);
    const xi: string[] = [];
    let overseas = 0;
    const topWk = sorted.find((p) => p.role === "Wicketkeeper");
    if (topWk) {
      xi.push(topWk.name);
      if (topWk.overseas) overseas++;
    }
    for (const p of sorted) {
      if (xi.length >= 11) break;
      if (xi.includes(p.name)) continue;
      if (p.overseas) {
        if (overseas < 4) {
          xi.push(p.name);
          overseas++;
        }
      } else {
        xi.push(p.name);
      }
    }
    setSelectedXI(xi);
    if (!xi.includes(captain)) setCaptain(xi[0] || "");
    const wk = userTeam.squad.find((p) => xi.includes(p.name) && p.role === "Wicketkeeper");
    setWicketkeeper(wk?.name || xi[0] || "");
    const bench = userTeam.squad.filter((p) => !xi.includes(p.name));
    setImpactPlayer(bench[0]?.name || "");
    setXiNotice(null);
  };

  // Tactical play mode
  const [tactics, setTactics] = useState<"normal" | "attack" | "defend">("normal");

  // Tournament Bracket State
  const [playoffMatches, setPlayoffMatches] = useState<any[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState<number>(0);
  const [liveMatch, setLiveMatch] = useState<MatchState | null>(null);
  const [simSpeed, setSimSpeed] = useState<number>(200); // ms per ball
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const simIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Poster preview
  const [showPoster, setShowPoster] = useState(false);
  const [xiNotice, setXiNotice] = useState<string | null>(null);
  const posterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const noticeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = (msg: string) => {
    setXiNotice(msg);
    if (noticeTimeoutRef.current) clearTimeout(noticeTimeoutRef.current);
    noticeTimeoutRef.current = setTimeout(() => setXiNotice(null), 2600);
  };

  useEffect(() => {
    return () => {
      if (noticeTimeoutRef.current) clearTimeout(noticeTimeoutRef.current);
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    };
  }, []);

  // Calculate Squad Chemistry & Radar Scores
  const calculateRadar = (squad: Player[]) => {
    const bats = squad.filter((p) => p.role === "Batsman");
    const bowls = squad.filter((p) => p.role === "Bowler");
    const alls = squad.filter((p) => p.role === "All-rounder");
    const wks = squad.filter((p) => p.role === "Wicketkeeper");

    const avg = (list: Player[]) =>
      list.length ? Math.round(list.reduce((acc, p) => acc + p.rating, 0) / list.length) : 50;

    return {
      topOrder: Math.min(99, Math.round(avg(bats.slice(0, 3)) * 1.02)),
      middleOrder: Math.min(99, Math.round(avg([...bats.slice(3), ...wks]))),
      finishing: Math.min(99, Math.round(avg([...alls, ...bats.filter(b => b.style?.includes("Finisher"))]))),
      paceBattery: Math.min(99, Math.round(avg(bowls.filter(b => !b.style?.includes("Spin"))))),
      spinChoke: Math.min(99, Math.round(avg(bowls.filter(b => b.style?.includes("Spin"))))),
      overall: Math.min(99, Math.round((avg(squad) * 1.05))),
    };
  };

  const userRadar = calculateRadar(userTeam.squad.filter(p => selectedXI.includes(p.name)));

  // Setup Tournament Bracket (supports 2, 3, or 4+ teams)
  const initializePlayoffs = () => {
    onSavePlayingXI?.({
      xi: selectedXI,
      captain,
      wicketkeeper,
      impactPlayer,
    });
    const ranked = [...allTeams]
      .filter((t) => t.squad && t.squad.length > 0)
      .map((t) => {
        const rating = t.squad.reduce((acc, p) => acc + p.rating, 0) / Math.max(1, t.squad.length);
        return { team: t, score: rating + t.purse * 0.1 };
      })
      .sort((a, b) => b.score - a.score)
      .map((r) => r.team);

    if (ranked.length <= 1) {
      const fallback = ranked[0] || userTeam;
      setPlayoffMatches([
        { id: "FINAL", name: "IPL Grand Final", t1: userTeam, t2: fallback, winner: null },
      ]);
      setCurrentTab("playoffs");
      return;
    }

    if (ranked.length === 2) {
      setPlayoffMatches([
        { id: "FINAL", name: "IPL Grand Final", t1: ranked[0], t2: ranked[1], winner: null },
      ]);
      setCurrentTab("playoffs");
      return;
    }

    if (ranked.length === 3) {
      if (!ranked.some((t) => t.name === userTeam.name)) {
        ranked[2] = userTeam;
      }
      setPlayoffMatches([
        { id: "ELIM", name: "Eliminator", t1: ranked[1], t2: ranked[2], winner: null, loser: null },
        { id: "FINAL", name: "IPL Grand Final", t1: ranked[0], t2: null, winner: null },
      ]);
      setCurrentTab("playoffs");
      return;
    }

    const top4 = ranked.slice(0, 4);
    if (!top4.some((t) => t.name === userTeam.name)) {
      top4[3] = userTeam;
    }

    const matches = [
      { id: "Q1", name: "Qualifier 1", t1: top4[0], t2: top4[1], winner: null, loser: null },
      { id: "ELIM", name: "Eliminator", t1: top4[2], t2: top4[3], winner: null, loser: null },
      { id: "Q2", name: "Qualifier 2", t1: null, t2: null, winner: null },
      { id: "FINAL", name: "IPL Grand Final", t1: null, t2: null, winner: null },
    ];

    setPlayoffMatches(matches);
    setCurrentTab("playoffs");
  };

  // Toggle player selection for XI
  const togglePlayerXI = (playerName: string) => {
    const targetPlayer = userTeam.squad.find((p) => p.name === playerName);
    if (!targetPlayer) return;

    if (selectedXI.includes(playerName)) {
      const next = selectedXI.filter((n) => n !== playerName);
      setSelectedXI(next);
      if (captain === playerName) {
        setCaptain(next[0] || "");
      }
      if (wicketkeeper === playerName) {
        const nextWk = userTeam.squad.find(
          (p) => next.includes(p.name) && p.role === "Wicketkeeper"
        );
        setWicketkeeper(nextWk?.name || next[0] || "");
      }
      setXiNotice(null);
    } else {
      if (selectedXI.length >= 11) {
        showNotice("Playing XI is full! Tap a selected player to swap them out.");
        return;
      }
      const overseasCount = userTeam.squad.filter(
        (p) => selectedXI.includes(p.name) && p.overseas
      ).length;
      if (targetPlayer.overseas && overseasCount >= 4) {
        showNotice("Maximum 4 Overseas players allowed in Playing XI!");
        return;
      }
      const next = [...selectedXI, playerName];
      setSelectedXI(next);
      if (!captain) setCaptain(playerName);
      if (targetPlayer.role === "Wicketkeeper" && !wicketkeeper) {
        setWicketkeeper(playerName);
      }
      if (impactPlayer === playerName) {
        const nextBench = userTeam.squad.filter((p) => !next.includes(p.name));
        setImpactPlayer(nextBench[0]?.name || "");
      }
      setXiNotice(null);
    }
  };

  const getMatchSquad = (team: Team) => {
    if (team.name === userTeam.name && selectedXI.length > 0) {
      const xiPlayers = team.squad.filter((p) => selectedXI.includes(p.name));
      return xiPlayers.length > 0 ? xiPlayers : team.squad;
    }
    return team.squad;
  };

  // Launch a match simulation
  const startMatch = (t1: Team, t2: Team, stageName: string) => {
    const t1Squad = getMatchSquad(t1);
    const t2Squad = getMatchSquad(t2);
    const t1Batters = t1Squad.slice(0, 7).map((p) => ({
      name: p.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
    }));

    const t2Bowlers = t2Squad.filter((p) => p.role === "Bowler" || p.role === "All-rounder").slice(0, 5).map((p) => ({
      name: p.name,
      overs: 0,
      runs: 0,
      wickets: 0,
    }));

    setLiveMatch({
      team1: { ...t1, squad: t1Squad },
      team2: { ...t2, squad: t2Squad },
      stageName,
      innings: 1,
      overs: 0,
      balls: 0,
      runs: 0,
      wickets: 0,
      commentary: [`Welcome to ${stageName}: ${t1.name} vs ${t2.name}! The coin has been tossed.`],
      battingCard: t1Batters.length ? t1Batters : [{ name: "Batter 1", runs: 0, balls: 0, fours: 0, sixes: 0, out: false }],
      bowlingCard: t2Bowlers.length ? t2Bowlers : [{ name: "Bowler 1", overs: 0, runs: 0, wickets: 0 }],
      isCompleted: false,
    });

    setCurrentTab("live_match");
    setIsSimulating(true);
  };

  // Match Simulation Step (Over-by-over high-speed ball engine)
  const isMatchCompleted = liveMatch?.isCompleted ?? false;
  useEffect(() => {
    if (!isSimulating || !liveMatch || isMatchCompleted) {
      if (isMatchCompleted && isSimulating) setIsSimulating(false);
      return;
    }

    simIntervalRef.current = setInterval(() => {
      setLiveMatch((prev) => {
        if (!prev || prev.isCompleted) return prev;

        let { runs, wickets, balls, overs, innings, target } = prev;
        const currentBatters = [...prev.battingCard];
        const currentBowlers = [...prev.bowlingCard];

        // Ball outcome probabilities
        const rand = Math.random();
        let ballRuns = 0;
        let isOut = false;
        let commentaryLine = "";

        const strikerIndex = wickets < currentBatters.length ? wickets : currentBatters.length - 1;
        const currentStriker = currentBatters[strikerIndex];

        // Tactic modifiers
        let riskFactor = tactics === "attack" ? 1.4 : tactics === "defend" ? 0.7 : 1.0;

        if (rand < 0.05 * riskFactor) {
          isOut = true;
          wickets += 1;
          commentaryLine = `OUT! ${currentStriker?.name || "Striker"} is dismissed! Great bowling!`;
          if (currentStriker) currentStriker.out = true;
        } else if (rand < 0.18 * riskFactor) {
          ballRuns = 6;
          commentaryLine = `SIX! ${currentStriker?.name || "Striker"} sends it high into the stands!`;
          if (currentStriker) {
            currentStriker.runs += 6;
            currentStriker.sixes += 1;
          }
        } else if (rand < 0.38) {
          ballRuns = 4;
          commentaryLine = `FOUR! Pierces the gap with supreme timing.`;
          if (currentStriker) {
            currentStriker.runs += 4;
            currentStriker.fours += 1;
          }
        } else if (rand < 0.75) {
          ballRuns = Math.random() > 0.4 ? 1 : 2;
          commentaryLine = `${ballRuns} run${ballRuns > 1 ? "s" : ""} pushed quickly.`;
          if (currentStriker) currentStriker.runs += ballRuns;
        } else {
          ballRuns = 0;
          commentaryLine = `Dot ball. Good tight line and length.`;
        }

        if (currentStriker) currentStriker.balls += 1;
        runs += ballRuns;
        balls += 1;

        if (balls >= 6) {
          balls = 0;
          overs += 1;
        }

        const newCommentary = [
          `[${overs}.${balls}] ${commentaryLine}`,
          ...prev.commentary,
        ].slice(0, 6);

        // Check Innings 1 end (20 overs or 10 wickets)
        if (innings === 1) {
          if (overs >= 20 || wickets >= 10) {
            const nextBatters = prev.team2.squad.slice(0, 7).map((p) => ({
              name: p.name,
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              out: false,
            }));

            return {
              ...prev,
              innings: 2,
              target: runs + 1,
              overs: 0,
              balls: 0,
              runs: 0,
              wickets: 0,
              commentary: [
                `Innings Break! Target is ${runs + 1} runs in 20 overs. ${prev.team2.name} are coming out to chase!`,
                ...newCommentary,
              ],
              battingCard: nextBatters,
            };
          }
        }

        // Check Innings 2 end (target chased, or 20 overs, or 10 wickets)
        if (innings === 2 && target) {
          if (runs >= target) {
            // Team 2 won
            return {
              ...prev,
              runs,
              wickets,
              overs,
              balls,
              isCompleted: true,
              winner: prev.team2,
              winMargin: `won by ${10 - wickets} wickets`,
              commentary: [`Victory! ${prev.team2.name} chase down the target!`, ...newCommentary],
            };
          } else if (overs >= 20 || wickets >= 10) {
            // Team 1 won
            const diff = target - 1 - runs;
            return {
              ...prev,
              runs,
              wickets,
              overs,
              balls,
              isCompleted: true,
              winner: prev.team1,
              winMargin: `won by ${diff} runs`,
              commentary: [`Victory! ${prev.team1.name} defend the total!`, ...newCommentary],
            };
          }
        }

        return {
          ...prev,
          runs,
          wickets,
          overs,
          balls,
          commentary: newCommentary,
          battingCard: currentBatters,
        };
      });
    }, simSpeed);

    return () => {
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSimulating, isMatchCompleted, simSpeed, tactics]);

  // Finish match and update tournament tree
  const completeCurrentMatch = () => {
    if (!liveMatch || !liveMatch.winner) return;

    const winner = liveMatch.winner;
    const loser = liveMatch.winner.name === liveMatch.team1.name ? liveMatch.team2 : liveMatch.team1;
    const isFinal = liveMatch.stageName === "IPL Grand Final";

    setPlayoffMatches((prev) => {
      const updated = prev.map((m) => ({ ...m }));
      const finalMatch = updated.find((m) => m.id === "FINAL");
      const q2Match = updated.find((m) => m.id === "Q2");

      if (liveMatch.stageName === "Qualifier 1") {
        const q1 = updated.find((m) => m.id === "Q1");
        if (q1) { q1.winner = winner; q1.loser = loser; }
        if (finalMatch) finalMatch.t1 = winner;
        if (q2Match) q2Match.t1 = loser;
      } else if (liveMatch.stageName === "Eliminator") {
        const elim = updated.find((m) => m.id === "ELIM");
        if (elim) { elim.winner = winner; elim.loser = loser; }
        if (q2Match) q2Match.t2 = winner;
        else if (finalMatch) finalMatch.t2 = winner;
      } else if (liveMatch.stageName === "Qualifier 2") {
        if (q2Match) q2Match.winner = winner;
        if (finalMatch) finalMatch.t2 = winner;
      } else if (isFinal) {
        if (finalMatch) finalMatch.winner = winner;
      }
      return updated;
    });

    setCurrentTab(isFinal ? "champion" : "playoffs");
  };

  // Open Squad Poster modal (canvas renders after modal mounts via useEffect)
  const drawPoster = () => {
    setShowPoster(true);
  };

  useEffect(() => {
    if (!showPoster) return;
    const canvas = posterCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 1080;
    canvas.height = 1350; // Instagram 4:5 format

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.5, "#1e1b4b");
    grad.addColorStop(1, "#020617");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Decorative glows
    ctx.fillStyle = userTeam.color ? `${userTeam.color}33` : "#f59e0b33";
    ctx.beginPath();
    ctx.arc(540, 250, 300, 0, Math.PI * 2);
    ctx.fill();

    // Title & Franchise
    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("IPL MEGA AUCTION 2026", 540, 90);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 64px sans-serif";
    ctx.fillText(userTeam.name.toUpperCase(), 540, 170);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(`CAPTAIN: ${captain.toUpperCase()}  |  PURSE REMAINING: ₹${userTeam.purse} CR`, 540, 220);

    // Radar score card
    ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
    ctx.roundRect(140, 270, 800, 100, 20);
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(`OVERALL: ${userRadar.overall}  •  BAT: ${userRadar.topOrder}  •  PACE: ${userRadar.paceBattery}  •  FINISH: ${userRadar.finishing}`, 540, 330);

    // Starting XI Header
    ctx.fillStyle = "#f59e0b";
    ctx.font = "900 36px sans-serif";
    ctx.fillText("OFFICIAL PLAYING XI", 540, 430);

    // Draw 11 Players
    const playersToDraw = userTeam.squad.filter((p) => selectedXI.includes(p.name)).slice(0, 11);
    playersToDraw.forEach((p, idx) => {
      const y = 500 + idx * 65;
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      ctx.roundRect(140, y - 42, 800, 56, 14);
      ctx.fill();

      // Number badge
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 24px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${idx + 1}.`, 170, y - 5);

      // Name
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(
        p.name +
          (p.name === captain ? " (C)" : "") +
          (p.name === wicketkeeper ? " (WK)" : "") +
          (p.overseas ? " *" : ""),
        220,
        y - 5
      );

      // Role & Rating
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 22px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`${p.role}  |  ${p.rating} OVR`, 900, y - 5);
    });

    // Impact Sub
    if (impactPlayer) {
      const y = 500 + 11 * 65 + 10;
      ctx.fillStyle = "rgba(245, 158, 11, 0.15)";
      ctx.roundRect(140, y - 42, 800, 56, 14);
      ctx.fill();

      ctx.fillStyle = "#f59e0b";
      ctx.textAlign = "left";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText("IMPACT SUB:", 170, y - 5);

      ctx.fillStyle = "#ffffff";
      ctx.fillText(impactPlayer, 340, y - 5);
    }

    // Watermark footer
    ctx.fillStyle = "#475569";
    ctx.textAlign = "center";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("Built with AuctionArena • Laksh Dave", 540, 1310);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPoster]);

  const downloadPoster = () => {
    const canvas = posterCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${userTeam.name.toLowerCase().replace(/\s+/g, "-")}-squad-poster.png`;
    a.click();
  };

  const glass = "bg-white/85 backdrop-blur-2xl border border-white/90 shadow-[0_16px_48px_rgba(0,0,0,0.14)]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-3 sm:p-5">
      <div
        className={`${glass} w-full max-w-4xl rounded-[32px] overflow-hidden flex flex-col max-h-[92vh] shadow-2xl animate-fadeIn`}
      >
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] bg-white/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-gray-900 leading-tight">
                IPL Championship Arena
              </h2>
              <p className="text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                Playing XI • Playoffs • Match Simulator • Trophy
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                drawPoster();
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold flex items-center gap-1.5 transition border border-amber-200"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Squad Poster</span>
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-black/[0.05] hover:bg-black/[0.1] flex items-center justify-center text-gray-500 hover:text-gray-900 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          
          {/* TAB 1: SQUAD & PLAYING XI SELECTION */}
          {currentTab === "squad_select" && (
            <div className="space-y-6">
              {/* Squad Radar Hexagon Summary */}
              <div className="p-5 rounded-3xl bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 text-white shadow-xl">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                  <div>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-amber-400">
                      Team Synergy & Rating
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black">{userTeam.name}</h3>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20">
                    <Crown className="w-5 h-5 text-amber-400" />
                    <div>
                      <span className="text-[9px] uppercase font-bold text-gray-300 block">Overall Power</span>
                      <span className="text-lg font-black text-amber-400">{userRadar.overall} / 99</span>
                    </div>
                  </div>
                </div>

                {/* Radar Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {[
                    { label: "Top Order", val: userRadar.topOrder },
                    { label: "Middle Order", val: userRadar.middleOrder },
                    { label: "Finishing", val: userRadar.finishing },
                    { label: "Pace Attack", val: userRadar.paceBattery },
                    { label: "Spin Choke", val: userRadar.spinChoke },
                  ].map((m) => (
                    <div key={m.label} className="p-3 rounded-2xl bg-white/5 border border-white/10 text-center">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">
                        {m.label}
                      </span>
                      <span className="text-lg font-black text-white">{m.val}</span>
                      <div className="w-full bg-white/10 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 rounded-full"
                          style={{ width: `${m.val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* XI Selection Header */}
              {xiNotice && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{xiNotice}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-black text-gray-900 uppercase tracking-wider">
                    Select Your Starting XI ({selectedXI.length}/11)
                  </h4>
                  <p className="text-[11px] font-semibold text-gray-500">
                    Tap to swap players. Pick Captain (C), Wicketkeeper (WK), and Impact Player. Max 4 Overseas.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={autoFillBestXI}
                    className="px-3.5 py-2.5 rounded-2xl bg-black/[0.05] hover:bg-black/[0.09] text-gray-700 font-bold text-[11px] uppercase tracking-wider transition flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Auto-Fill XI
                  </button>
                  <button
                    onClick={initializePlayoffs}
                    disabled={selectedXI.length !== 11 || !captain || !wicketkeeper}
                    className={`px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider transition shadow-lg flex items-center gap-2 ${
                      selectedXI.length === 11 && captain && wicketkeeper
                        ? "bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/25 active:scale-95 cursor-pointer"
                        : "bg-gray-200 text-gray-400 cursor-not-allowed"
                    }`}
                  >
                    Confirm XI & Enter Playoffs <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Impact Player Selector (from Bench) */}
              {userTeam.squad.filter((p) => !selectedXI.includes(p.name)).length > 0 && (
                <div className="p-3.5 rounded-2xl bg-black/[0.03] border border-black/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-gray-500 block">
                      Impact Player (Bench)
                    </span>
                    <span className="text-[11px] font-semibold text-gray-700">
                      {impactPlayer || "None selected"}
                    </span>
                  </div>
                  <select
                    value={impactPlayer}
                    onChange={(e) => setImpactPlayer(e.target.value)}
                    className="bg-white border border-black/[0.08] rounded-xl px-3 py-1.5 text-xs font-bold text-gray-800 outline-none"
                  >
                    {userTeam.squad
                      .filter((p) => !selectedXI.includes(p.name))
                      .map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name} ({p.role} · {p.rating})
                        </option>
                      ))}
                  </select>
                </div>
              )}

              {/* Player Pick Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto p-1">
                {userTeam.squad.map((p) => {
                  const isSelected = selectedXI.includes(p.name);
                  const isCap = captain === p.name;
                  const isWk = wicketkeeper === p.name;
                  return (
                    <div
                      key={p.name}
                      onClick={() => togglePlayerXI(p.name)}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? "bg-white/95 border-amber-500 shadow-md ring-1 ring-amber-500/30"
                          : "bg-black/[0.02] border-black/[0.06] hover:bg-white/60 opacity-60"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                            isSelected ? "bg-amber-500 text-white shadow-sm" : "bg-gray-200 text-gray-500"
                          }`}
                        >
                          {isSelected ? "IN" : "+"}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-900 truncate flex items-center gap-1">
                            <span>{p.name}</span>
                            {p.overseas && <Plane className="w-3 h-3 text-blue-500 shrink-0" />}
                          </p>
                          <p className="text-[10px] font-semibold text-gray-400">
                            {p.role} • {p.style || "Specialist"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs font-black text-emerald-600 flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-emerald-500 text-emerald-500" />
                          {p.rating}
                        </span>
                        {isSelected && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCaptain(p.name);
                              }}
                              className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition uppercase ${
                                isCap
                                  ? "bg-amber-500 text-white"
                                  : "bg-black/[0.05] hover:bg-black/[0.1] text-gray-600"
                              }`}
                            >
                              {isCap ? "C" : "Set C"}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setWicketkeeper(p.name);
                              }}
                              className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition uppercase ${
                                isWk
                                  ? "bg-blue-600 text-white"
                                  : "bg-black/[0.05] hover:bg-black/[0.1] text-gray-600"
                              }`}
                            >
                              {isWk ? "WK" : "Set WK"}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: PLAYOFF BRACKET */}
          {currentTab === "playoffs" && (
            <div className="space-y-6">
              <div className="text-center">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-600">
                  Road to Championship
                </span>
                <h3 className="text-2xl font-black text-gray-900">IPL Playoff Fixtures</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {playoffMatches.map((m, idx) => {
                  const readyToPlay = m.t1 && m.t2 && !m.winner;
                  return (
                    <div
                      key={m.id}
                      className="p-5 rounded-3xl bg-white/70 border border-black/[0.08] shadow-sm flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[11px] font-black uppercase text-amber-600 tracking-wider">
                          {m.name}
                        </span>
                        {m.winner && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                            Won by {m.winner.name}
                          </span>
                        )}
                      </div>

                      {/* Teams versus */}
                      <div className="space-y-2 mb-4">
                        <div className={`flex items-center justify-between p-3 rounded-2xl border ${m.winner?.name === m.t1?.name ? "bg-emerald-50/70 border-emerald-300 font-black" : "bg-white/80 border-black/[0.05]"}`}>
                          <div className="flex items-center gap-2">
                            {m.t1 && teamLogos[m.t1.name] && (
                              <img src={teamLogos[m.t1.name]} className="w-5 h-5 object-contain" alt="" />
                            )}
                            <span className="text-xs font-bold text-gray-900">{m.t1?.name || "TBD"}</span>
                          </div>
                          {m.t1?.isUser && <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">YOU</span>}
                        </div>

                        <div className={`flex items-center justify-between p-3 rounded-2xl border ${m.winner?.name === m.t2?.name ? "bg-emerald-50/70 border-emerald-300 font-black" : "bg-white/80 border-black/[0.05]"}`}>
                          <div className="flex items-center gap-2">
                            {m.t2 && teamLogos[m.t2.name] && (
                              <img src={teamLogos[m.t2.name]} className="w-5 h-5 object-contain" alt="" />
                            )}
                            <span className="text-xs font-bold text-gray-900">{m.t2?.name || "TBD"}</span>
                          </div>
                          {m.t2?.isUser && <span className="text-[9px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">YOU</span>}
                        </div>
                      </div>

                      {/* Play Button */}
                      {readyToPlay && (
                        <button
                          onClick={() => startMatch(m.t1, m.t2, m.name)}
                          className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs uppercase tracking-wider transition shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 active:scale-95"
                        >
                          <Play className="w-4 h-4 fill-white" /> Simulate Match
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: LIVE MATCH SIMULATION */}
          {currentTab === "live_match" && liveMatch && (
            <div className="space-y-5">
              {/* Scoreboard Header */}
              <div className="p-6 rounded-3xl bg-slate-900 text-white shadow-xl">
                <div className="flex items-center justify-between text-xs text-gray-400 mb-2 font-bold uppercase tracking-wider">
                  <span>{liveMatch.stageName}</span>
                  <span>Innings {liveMatch.innings} of 2</span>
                </div>

                <div className="flex items-center justify-between my-2">
                  <div>
                    <h3 className="text-xl sm:text-2xl font-black text-white">
                      {liveMatch.innings === 1 ? liveMatch.team1.name : liveMatch.team2.name}
                    </h3>
                    <p className="text-xs text-gray-400">
                      {liveMatch.target ? `Target: ${liveMatch.target} runs` : "Setting target"}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-4xl sm:text-5xl font-black text-amber-400 tabular-nums">
                      {liveMatch.runs}/{liveMatch.wickets}
                    </span>
                    <span className="text-xs text-gray-400 font-bold block">
                      ({liveMatch.overs}.{liveMatch.balls} / 20 ov)
                    </span>
                  </div>
                </div>

                {/* Tactical Controls & Speed */}
                <div className="pt-3 mt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold text-gray-400">Tactics:</span>
                    {(["defend", "normal", "attack"] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setTactics(t)}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase transition ${
                          tactics === t
                            ? "bg-amber-500 text-white shadow-sm"
                            : "bg-white/10 hover:bg-white/20 text-gray-300"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSimSpeed(simSpeed === 50 ? 200 : 50)}
                      className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold flex items-center gap-1 transition"
                    >
                      <FastForward className="w-3 h-3" />
                      {simSpeed === 50 ? "Fast (5x)" : "Normal (1x)"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Match Commentary & Scorecard preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Live Commentary Feed */}
                <div className="p-4 rounded-2xl bg-white/70 border border-black/[0.06] shadow-sm">
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider block mb-2">
                    Ball-by-Ball Feed
                  </span>
                  <div className="space-y-1.5 h-[160px] overflow-y-auto">
                    {liveMatch.commentary.map((c, i) => (
                      <p
                        key={i}
                        className={`text-xs ${
                          i === 0 ? "font-bold text-gray-900" : "text-gray-500"
                        }`}
                      >
                        {c}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Current Batting Card */}
                <div className="p-4 rounded-2xl bg-white/70 border border-black/[0.06] shadow-sm">
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider block mb-2">
                    Batting Scorecard
                  </span>
                  <div className="space-y-1 h-[160px] overflow-y-auto">
                    {liveMatch.battingCard.slice(0, 6).map((b, i) => (
                      <div
                        key={i}
                        className="flex justify-between items-center text-xs py-1 border-b border-black/[0.03]"
                      >
                        <span className="font-semibold text-gray-800 truncate max-w-[140px]">
                          {b.name} {b.out ? "(out)" : "*"}
                        </span>
                        <span className="font-bold text-gray-900 tabular-nums">
                          {b.runs} ({b.balls}) • {b.fours}x4 {b.sixes}x6
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Match Completed Banner */}
              {liveMatch.isCompleted && (
                <div className="p-5 rounded-3xl bg-emerald-50 border border-emerald-300 text-center animate-bounceIn shadow-lg">
                  <h4 className="text-xl font-black text-emerald-900">
                    {liveMatch.winner?.name} {liveMatch.winMargin}!
                  </h4>
                  <button
                    onClick={completeCurrentMatch}
                    className="mt-3 px-8 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider transition shadow-md shadow-emerald-600/30 active:scale-95 cursor-pointer"
                  >
                    Continue to Tournament Tree
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CHAMPIONS PODIUM */}
          {currentTab === "champion" && (
            <div className="text-center py-8 space-y-6">
              <div className="w-20 h-20 rounded-full bg-amber-500/20 border-2 border-amber-500 flex items-center justify-center mx-auto shadow-2xl animate-bounce">
                <Trophy className="w-10 h-10 text-amber-500" />
              </div>

              <div>
                <span className="text-xs font-black uppercase tracking-[0.3em] text-amber-600">
                  IPL 2026 Champions
                </span>
                <h2 className="text-3xl sm:text-4xl font-black text-gray-900 mt-1">
                  {playoffMatches.find((m) => m.id === "FINAL")?.winner?.name || userTeam.name}
                </h2>
                <p className="text-xs text-gray-500 font-semibold mt-1">
                  The gavel fell, the squad was built, and the trophy is won!
                </p>
              </div>

              <div className="flex justify-center gap-3">
                <button
                  onClick={drawPoster}
                  className="px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-amber-500/25 flex items-center gap-2 transition"
                >
                  <Share2 className="w-4 h-4" /> Download Squad Poster
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-3.5 rounded-2xl bg-gray-900 text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:bg-gray-800 transition"
                >
                  Return to Home
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SQUAD POSTER MODAL (Feature #6) */}
      {showPoster && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-lg p-4">
          <div className="bg-slate-900 p-5 rounded-3xl max-w-md w-full text-center border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center justify-between text-white pb-2 border-b border-white/10">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                Official Franchise Poster
              </span>
              <button
                onClick={() => setShowPoster(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-white/20 shadow-xl max-h-[60vh] flex justify-center">
              <canvas ref={posterCanvasRef} className="max-w-full max-h-full object-contain" />
            </div>

            <div className="flex gap-2">
              <button
                onClick={downloadPoster}
                className="flex-1 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4" /> Download Image (.PNG)
              </button>
              <button
                onClick={() => setShowPoster(false)}
                className="px-5 py-3.5 rounded-2xl bg-white/10 text-white font-bold text-xs uppercase hover:bg-white/20 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

