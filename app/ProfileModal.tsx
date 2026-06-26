"use client";
import { useState, useEffect } from "react";
import { X, Trophy, LogOut, ChevronRight } from "lucide-react";
import { useAuth, GameHistory } from "@/useAuth";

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

interface ProfileModalProps {
  onClose: () => void;
  onResume: (sessionIdToResume: string) => Promise<void>;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ProfileModal({ onClose, onResume }: ProfileModalProps) {
  const { user, signOut, fetchGameHistory } = useAuth();
  const [history, setHistory] = useState<GameHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [expandedGame, setExpandedGame] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const username =
    user?.user_metadata?.username ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Captain";

  const email = user?.email || "";
  const provider = user?.app_metadata?.provider || "email";
  const memberSince = user?.created_at ? formatDate(user.created_at) : "";

  useEffect(() => {
    fetchGameHistory().then((data) => {
      setHistory(data);
      setLoadingHistory(false);
    });
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
  };

  const completedGames = history.filter((g) => g.status === "completed");
  const totalSpent = completedGames.reduce(
    (acc, g) => acc + (120 - g.final_purse),
    0
  );
  const avgSpend =
    completedGames.length > 0
      ? (totalSpent / completedGames.length).toFixed(1)
      : "0";

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/20 backdrop-blur-md px-4 pb-4 sm:pb-0"
      style={fontStyle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`${glass} w-full max-w-md rounded-[28px] overflow-hidden flex flex-col`}
        style={{ maxHeight: "85vh" }}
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
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-200 flex-shrink-0">
                <span className="text-white font-bold text-xl uppercase">
                  {username[0]}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[16px] font-bold text-gray-900 truncate">
                  {username}
                </p>
                <p className="text-[11px] text-gray-400 truncate">{email}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400 bg-black/[0.04] border border-black/[0.06] px-2 py-0.5 rounded-full">
                    {provider === "google" ? "Google" : "Email"}
                  </span>
                  {memberSince && (
                    <span className="text-[9px] font-semibold text-gray-400">
                      Since {memberSince}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Stats Row */}
          <div className="px-6 py-4 border-b border-black/[0.06]">
            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-3">
              Career Stats
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Auctions", value: completedGames.length },
                {
                  label: "Avg Spend",
                  value: `₹${avgSpend}Cr`,
                },
                {
                  label: "Best Purse",
                  value:
                    completedGames.length > 0
                      ? `₹${Math.max(...completedGames.map((g) => g.final_purse))}Cr`
                      : "—",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-black/[0.03] border border-black/[0.06] rounded-2xl px-3 py-3 text-center"
                >
                  <p className="text-[18px] font-bold text-gray-900 leading-tight">
                    {stat.value}
                  </p>
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-gray-400 mt-0.5">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Game History */}
          <div className="px-6 py-4 border-b border-black/[0.06]">
            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-3">
              Recent Auctions
            </p>

            {loadingHistory ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-8">
                <Trophy className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-[12px] text-black-400 italic">
                  No auctions yet. Start bidding!
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {history.map((game) => {
                  const isExpanded = expandedGame === game.id;
                  const color = teamColors[game.team_name] || "#f59e0b";
                  const logo = teamLogos[game.team_name];
                  const spent = +(120 - game.final_purse).toFixed(2);

                  return (
                    <div
                      key={game.id}
                      className="bg-black/[0.03] border border-black/[0.06] rounded-2xl overflow-hidden"
                    >
                      {/* Row */}
                      <div className="w-full flex items-center gap-3 px-4 py-3 hover:bg-black/[0.03] transition text-left relative">
                        <button
                          onClick={() =>
                            setExpandedGame(isExpanded ? null : game.id)
                          }
                          className="absolute inset-0 w-full h-full z-0"
                        />
                        <div
                          className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden bg-white border border-black/[0.06] shadow-sm relative z-10"
                        >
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
                        <div className="flex-1 min-w-0 relative z-10">
                          <p
                            className="text-[12px] font-semibold truncate"
                            style={{ color }}
                          >
                            {game.team_name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[9px] font-semibold text-gray-400">
                              {formatDate(game.created_at)}
                            </span>
                            <span
                              className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                                game.status === "completed"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {game.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0 relative z-10">
                          <p className="text-[12px] font-bold text-emerald-600">
                            ₹{game.final_purse}Cr
                          </p>
                          <p className="text-[9px] text-gray-400">
                            {game.squad_json?.length || 0} players
                          </p>
                        </div>
                        
                        {/* Dynamic Resume Trigger View Element Button Layout */}
                        {game.status === "active" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onResume(game.id);
                            }}
                            className="relative z-20 px-2.5 py-1 text-[10px] font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-lg transition ml-1 shrink-0"
                          >
                            Resume
                          </button>
                        )}

                        <ChevronRight
                          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform relative z-10 ${
                            isExpanded ? "rotate-90" : ""
                          }`}
                        />
                      </div>

                      {/* Expanded squad */}
                      {isExpanded && game.squad_json?.length > 0 && (
                        <div className="border-t border-black/[0.06] px-4 py-3">
                          <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-2">
                            Squad (spent ₹{spent}Cr)
                          </p>
                          <div className="space-y-1">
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
                                    {p.name}
                                  </span>
                                </div>
                                <span className="text-[10px] font-bold text-emerald-600 flex-shrink-0 ml-2">
                                  ₹{p.price}Cr
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sign out */}
          <div className="px-6 py-4">
            <button
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-red-200 bg-red-50 text-red-600 text-[13px] font-semibold hover:bg-red-100 transition-all active:scale-[0.98]"
            >
              {signingOut ? (
                <span className="inline-block w-4 h-4 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}