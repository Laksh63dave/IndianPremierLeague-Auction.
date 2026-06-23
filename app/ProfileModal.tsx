"use client";
import { useState, useEffect } from "react";
import { X, Trophy, LogOut, ChevronRight, PlayCircle } from "lucide-react";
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
  onResume?: (sessionId: string) => void;
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

// Human-readable duration between created_at and updated_at, e.g. "2m played"
function formatDuration(startIso: string, endIso: string) {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s played`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes < 60) {
    return seconds > 0 ? `${minutes}m ${seconds}s played` : `${minutes}m played`;
  }
  const hours = Math.floor(minutes / 60);
  const remMinutes = minutes % 60;
  return remMinutes > 0 ? `${hours}h ${remMinutes}m played` : `${hours}h played`;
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
  const memberSince = user?.created_at ? formatDateTime(user.created_at) : "";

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

  const activeSession = history.find((g) => g.status === "active");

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

          {/* Continue auction banner */}
          {activeSession && onResume && (
            <div className="px-6 py-4 border-b border-black/[0.06]">
              <button
                onClick={() => onResume(activeSession.id)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 hover:bg-amber-100 transition-all active:scale-[0.98] text-left"
              >
                <PlayCircle className="w-8 h-8 text-amber-500 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-bold text-amber-700">
                    Continue your auction
                  </p>
                  <p className="text-[10px] text-amber-600">
                    {activeSession.team_name} · player{" "}
                    {activeSession.player_index + 1} ·{" "}
                    {formatDuration(
                      activeSession.created_at,
                      activeSession.updated_at
                    )}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-500 flex-shrink-0" />
              </button>
            </div>
          )}

          {/* Stats Row */}
          <div className="px-6 py-4 border-b border-black/[0.06]">
            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-3">
              Career Stats
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Auctions", value: completedGames.length },
                { label: "Avg Spend", value: `₹${avgSpend}Cr` },
                {
                  label: "Best Purse",
                  value:
                    completedGames.length > 0
                      ? `₹${Math.max(
                          ...completedGames.map((g) => g.final_purse)
                        )}Cr`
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
                <p className="text-[12px] text-gray-400 italic">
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
                  const duration = formatDuration(
                    game.created_at,
                    game.updated_at
                  );

                  return (
                    <div
                      key={game.id}
                      className="bg-black/[0.03] border border-black/[0.06] rounded-2xl overflow-hidden"
                    >
                      {/* Row */}
                      <button
                        onClick={() =>
                          setExpandedGame(isExpanded ? null : game.id)
                        }
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-black/[0.03] transition text-left"
                      >
                        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden bg-white border border-black/[0.06] shadow-sm">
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
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-[12px] font-semibold truncate"
                            style={{ color }}
                          >
                            {game.team_name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="text-[9px] font-semibold text-gray-400">
                              {formatDateTime(game.created_at)}
                            </span>
                            <span className="text-[9px] font-semibold text-gray-400">
                              · {duration}
                            </span>
                            <span
                              className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                                game.status === "completed"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {game.status === "active"
                                ? "in progress"
                                : game.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-[12px] font-bold text-emerald-600">
                            ₹{game.final_purse}Cr
                          </p>
                          <p className="text-[9px] text-gray-400">
                            {game.squad_json?.length || 0} players
                          </p>
                        </div>
                        <ChevronRight
                          className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform ${
                            isExpanded ? "rotate-90" : ""
                          }`}
                        />
                      </button>

                      {/* Expanded squad + resume action */}
                      {isExpanded && (
                        <div className="border-t border-black/[0.06] px-4 py-3">
                          {game.squad_json?.length > 0 ? (
                            <>
                              <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400 mb-2">
                                Squad so far (spent ₹{spent}Cr)
                              </p>
                              <div className="space-y-1 mb-2">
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
                            </>
                          ) : (
                            <p className="text-[11px] text-gray-400 italic mb-2">
                              No players bought in this session yet.
                            </p>
                          )}

                          {game.status === "active" && onResume && (
                            <button
                              onClick={() => onResume(game.id)}
                              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 text-white text-[12px] font-bold hover:bg-amber-600 transition active:scale-[0.98]"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              Resume this auction
                            </button>
                          )}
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