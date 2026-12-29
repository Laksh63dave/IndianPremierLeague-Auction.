"use client";
import { useState, useMemo } from "react";
import {
  Search,
  Check,
  X,
  ArrowLeftRight,
  Clock,
  Shield,
  Plane,
  Star,
  Play,
  Plus,
} from "lucide-react";

const glass =
  "bg-white/80 backdrop-blur-2xl border border-white/90 shadow-[0_20px_60px_rgba(0,0,0,0.12)]";

interface ClaimPhaseOverlayProps {
  playerPool: any[];
  claims: Record<string, string>;
  claimTimer: number;
  myTeamName: string | null;
  teams: any[];
  isHost: boolean;
  isSpectator: boolean;
  onToggleClaim: (playerName: string) => void;
  onStartBiddingNow: () => void;
}

export function ClaimPhaseOverlay({
  playerPool,
  claims,
  claimTimer,
  myTeamName,
  teams,
  isHost,
  isSpectator,
  onToggleClaim,
  onStartBiddingNow,
}: ClaimPhaseOverlayProps) {
  const [search, setSearch] = useState("");
  const [setFilter, setSetFilter] = useState<string>("All");

  const sets = useMemo(() => {
    const unique = Array.from(new Set(playerPool.map((p) => p.set || p.role)));
    return ["All", ...unique];
  }, [playerPool]);

  const myClaimNames = useMemo(
    () =>
      Object.entries(claims)
        .filter(([, owner]) => owner === myTeamName)
        .map(([name]) => name),
    [claims, myTeamName]
  );

  const myClaimObjs = useMemo(
    () =>
      myClaimNames
        .map((n) => playerPool.find((p) => p.name === n))
        .filter(Boolean),
    [myClaimNames, playerPool]
  );

  const marqueeCount = myClaimObjs.filter((p) =>
    (p.set || "").startsWith("Marquee")
  ).length;
  const overseasCount = myClaimObjs.filter((p) => p.overseas).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return playerPool.filter((p) => {
      if (setFilter !== "All" && (p.set || p.role) !== setFilter) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [playerPool, setFilter, search]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-md p-3 sm:p-5">
      <div
        className={`${glass} w-full max-w-3xl rounded-[32px] overflow-hidden flex flex-col max-h-[90vh]`}
      >
        <div className="px-6 py-4 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-3 bg-white/40">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-600">
              Pre-Auction Exclusive Pool · 3 RTMs
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              Claim Up to 5 RTM Players
            </h2>
            <p className="text-[11px] text-gray-500">
              First-come, first-served. Max 2 Marquee and max 2 Overseas.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-1.5 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {claimTimer}s
            </div>
            {isHost && (
              <button
                onClick={onStartBiddingNow}
                className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Play className="w-3.5 h-3.5 fill-white" /> Start Bidding
              </button>
            )}
          </div>
        </div>

        {/* My Claim Counter Strip */}
        {!isSpectator && (
          <div className="px-6 py-2.5 bg-black/[0.02] border-b border-black/[0.05] flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
            <div className="flex items-center gap-3">
              <span className="text-gray-800 font-bold">
                Claimed: {myClaimNames.length}/5
              </span>
              <span className="text-gray-500">Marquee: {marqueeCount}/2</span>
              <span className="text-gray-500">Overseas: {overseasCount}/2</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {myClaimNames.map((n) => (
                <button
                  key={n}
                  onClick={() => onToggleClaim(n)}
                  className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold flex items-center gap-1 hover:bg-amber-200 transition"
                >
                  {n} <X className="w-2.5 h-2.5" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Filter & Search */}
        <div className="px-6 pt-3 pb-2 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search players to claim..."
              className="w-full bg-black/[0.04] border border-black/[0.08] rounded-xl py-2 pl-9 pr-3 text-xs outline-none focus:border-amber-400"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {sets.map((s) => (
              <button
                key={s}
                onClick={() => setSetFilter(s)}
                className={`px-3 py-1 rounded-xl text-[10px] font-bold whitespace-nowrap transition ${
                  setFilter === s
                    ? "bg-gray-900 text-white"
                    : "bg-black/[0.04] text-gray-500 hover:text-gray-800"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Pool Grid */}
        <div className="flex-1 overflow-y-auto px-6 pb-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {filtered.map((p) => {
            const ownerName = claims[p.name];
            const isMine = ownerName === myTeamName;
            const ownerTeam = ownerName
              ? teams.find((t) => t.name === ownerName)
              : null;
            const takenByOther = !!ownerName && !isMine;

            return (
              <button
                key={p.name}
                type="button"
                disabled={isSpectator || takenByOther}
                onClick={() => onToggleClaim(p.name)}
                className={`p-3 rounded-2xl border text-left flex items-center justify-between transition ${
                  isMine
                    ? "bg-amber-50 border-amber-400 shadow-sm"
                    : takenByOther
                      ? "bg-black/[0.02] border-black/[0.05] opacity-45 cursor-not-allowed"
                      : "bg-white/70 hover:bg-white border-black/[0.07]"
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-gray-900 truncate">
                      {p.name}
                    </span>
                    {p.overseas && <Plane className="w-3 h-3 text-blue-500 shrink-0" />}
                  </div>
                  <p className="text-[10px] text-gray-500">
                    {p.set || p.role} · Base ₹{p.base}Cr
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-emerald-500 text-emerald-500" />
                    {p.rating}
                  </span>
                  {isMine ? (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-500 text-white text-[9px] font-bold flex items-center gap-0.5">
                      <Check className="w-2.5 h-2.5" /> Claimed
                    </span>
                  ) : takenByOther ? (
                    <span className="px-2 py-0.5 rounded-lg bg-black/[0.08] text-gray-600 text-[9px] font-bold">
                      {ownerTeam?.code || "Taken"}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-lg bg-black/[0.05] text-gray-600 text-[9px] font-bold">
                      Claim
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface RtmModalProps {
  rtmState: any;
  myTeam: any;
  onRespond: (useRtm: boolean) => void;
  onHike: (amount: number | null) => void;
  onMatch: (match: boolean) => void;
}

export function RtmModal({
  rtmState,
  myTeam,
  onRespond,
  onHike,
  onMatch,
}: RtmModalProps) {
  const [hikeInput, setHikeInput] = useState("");
  if (!rtmState) return null;

  const isRtmTeam = myTeam?.name === rtmState.rtmTeam;
  const isWinnerTeam = myTeam?.name === rtmState.winnerTeam;
  const basePrice = Number(rtmState.basePrice || 0);
  const inc = basePrice >= 20 ? 1 : basePrice >= 10 ? 0.5 : 0.25;
  const minHike = +(basePrice + inc).toFixed(2);
  const suggestedVal = hikeInput ? Number(hikeInput) : minHike;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-md p-4">
      <div className={`${glass} w-full max-w-md rounded-[28px] p-6 text-center space-y-4`}>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-600">
            <Shield className="w-3.5 h-3.5" /> Right To Match
          </span>
          <span className="px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-600 text-xs font-bold tabular-nums">
            {rtmState.timer}s
          </span>
        </div>

        <div>
          <h3 className="text-xl font-bold text-gray-900">{rtmState.player?.name}</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Winning Bid: <span className="font-bold text-emerald-600">₹{rtmState.hikePrice ?? rtmState.basePrice} Cr</span> by {rtmState.winnerTeam}
          </p>
        </div>

        {rtmState.stage === "rtm_decision" && (
          isRtmTeam ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-gray-700">
                Use 1 of your {myTeam?.rtmLeft ?? 0} remaining RTMs? ({rtmState.winnerTeam} gets 1 final hike chance.)
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => onRespond(true)}
                  className="flex-1 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  Trigger RTM
                </button>
                <button
                  onClick={() => onRespond(false)}
                  className="flex-1 py-3 rounded-2xl bg-black/[0.06] hover:bg-black/[0.1] text-gray-700 text-xs font-bold uppercase tracking-wider transition"
                >
                  Pass
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs font-medium text-gray-500 py-2">
              Waiting for {rtmState.rtmTeam} to decide on RTM...
            </p>
          )
        )}

        {rtmState.stage === "winner_hike" && (
          isWinnerTeam ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-gray-700">
                {rtmState.rtmTeam} triggered RTM! Raise the final price once (min ₹{minHike} Cr) or pass.
              </p>
              <input
                type="number"
                step="0.25"
                min={minHike}
                placeholder={`Min ₹${minHike} Cr`}
                value={hikeInput}
                onChange={(e) => setHikeInput(e.target.value)}
                className="w-full bg-black/[0.04] border border-black/[0.08] rounded-xl px-4 py-2.5 text-sm font-bold text-center outline-none focus:border-amber-400"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => onHike(suggestedVal)}
                  className="flex-1 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  Hike to ₹{suggestedVal} Cr
                </button>
                <button
                  onClick={() => onHike(null)}
                  className="px-4 py-3 rounded-2xl bg-black/[0.06] hover:bg-black/[0.1] text-gray-700 text-xs font-bold uppercase tracking-wider transition"
                >
                  No Hike
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs font-medium text-gray-500 py-2">
              Waiting for {rtmState.winnerTeam} to enter a final counter-hike...
            </p>
          )
        )}

        {rtmState.stage === "rtm_match" && (
          isRtmTeam ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-gray-700">
                {rtmState.winnerTeam} hiked to <span className="text-emerald-600 font-bold">₹{rtmState.hikePrice} Cr</span>. Match it?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => onMatch(true)}
                  className="flex-1 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold uppercase tracking-wider transition"
                >
                  Match ₹{rtmState.hikePrice} Cr
                </button>
                <button
                  onClick={() => onMatch(false)}
                  className="flex-1 py-3 rounded-2xl bg-black/[0.06] hover:bg-black/[0.1] text-gray-700 text-xs font-bold uppercase tracking-wider transition"
                >
                  Decline
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs font-medium text-gray-500 py-2">
              Waiting for {rtmState.rtmTeam} to match ₹{rtmState.hikePrice} Cr...
            </p>
          )
        )}
      </div>
    </div>
  );
}

interface TradeWindowModalProps {
  tradeTimer: number;
  teams: any[];
  myTeam: any;
  trades: any[];
  isHost: boolean;
  isSpectator: boolean;
  onPropose: (payload: {
    toTeamName: string;
    givePlayers: string[];
    getPlayers: string[];
    giveCash: number;
    getCash: number;
    note: string;
  }) => void;
  onCounter: (payload: {
    tradeId: string;
    givePlayers: string[];
    getPlayers: string[];
    giveCash: number;
    getCash: number;
    note: string;
  }) => void;
  onRespond: (tradeId: string, accept: boolean) => void;
  onExtend: () => void;
  onFinish: () => void;
}

export function TradeWindowModal({
  tradeTimer,
  teams,
  myTeam,
  trades,
  isHost,
  isSpectator,
  onPropose,
  onCounter,
  onRespond,
  onExtend,
  onFinish,
}: TradeWindowModalProps) {
  const otherTeams = useMemo(
    () => teams.filter((t) => t.name !== myTeam?.name && t.isHuman),
    [teams, myTeam]
  );

  const [targetTeamName, setTargetTeamName] = useState<string>(
    otherTeams[0]?.name || ""
  );
  const [givePlayers, setGivePlayers] = useState<string[]>([]);
  const [getPlayers, setGetPlayers] = useState<string[]>([]);
  const [giveCash, setGiveCash] = useState("0");
  const [getCash, setGetCash] = useState("0");
  const [note, setNote] = useState("");
  const [counteringId, setCounteringId] = useState<string | null>(null);

  const targetTeam = teams.find((t) => t.name === targetTeamName) || otherTeams[0];
  const mins = Math.floor(tradeTimer / 60);
  const secs = String(tradeTimer % 60).padStart(2, "0");

  const toggleItem = (list: string[], setList: (v: string[]) => void, name: string) => {
    setList(list.includes(name) ? list.filter((n) => n !== name) : [...list, name]);
  };

  const handleSubmit = () => {
    if (counteringId) {
      onCounter({
        tradeId: counteringId,
        givePlayers,
        getPlayers,
        giveCash: Number(giveCash || 0),
        getCash: Number(getCash || 0),
        note,
      });
      setCounteringId(null);
    } else if (targetTeam) {
      onPropose({
        toTeamName: targetTeam.name,
        givePlayers,
        getPlayers,
        giveCash: Number(giveCash || 0),
        getCash: Number(getCash || 0),
        note,
      });
    }
    setGivePlayers([]);
    setGetPlayers([]);
    setGiveCash("0");
    setGetCash("0");
    setNote("");
  };

  const startCounter = (trade: any) => {
    setCounteringId(trade.id);
    setTargetTeamName(trade.fromTeam === myTeam?.name ? trade.toTeam : trade.fromTeam);
    setGivePlayers(trade.givePlayers || []);
    setGetPlayers(trade.getPlayers || []);
    setGiveCash(String(trade.giveCash || 0));
    setGetCash(String(trade.getCash || 0));
    setNote("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-3 sm:p-5">
      <div
        className={`${glass} w-full max-w-4xl rounded-[32px] overflow-hidden flex flex-col max-h-[92vh]`}
      >
        <div className="px-6 py-4 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-3 bg-white/40">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-600 flex items-center gap-1.5">
              <ArrowLeftRight className="w-3.5 h-3.5" /> Post-Auction Trade Window
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">
              Live Trades & Negotiation
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tabular-nums flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {mins}:{secs}
            </span>
            {isHost && (
              <>
                <button
                  onClick={onExtend}
                  className="px-3 py-2 rounded-xl bg-black/[0.05] hover:bg-black/[0.1] text-gray-700 text-xs font-bold flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> 2m
                </button>
                <button
                  onClick={onFinish}
                  className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-bold transition"
                >
                  Proceed to Playing XI
                </button>
              </>
            )}
          </div>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Left: Propose / Counter Trade */}
          {!isSpectator && myTeam && targetTeam ? (
            <div className="p-4 rounded-2xl bg-white/60 border border-black/[0.06] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                  {counteringId ? "Counter-Offer" : "Propose Trade"}
                </h3>
                {counteringId ? (
                  <button
                    onClick={() => setCounteringId(null)}
                    className="text-[10px] font-bold text-red-500"
                  >
                    Cancel Counter
                  </button>
                ) : (
                  <select
                    value={targetTeam.name}
                    onChange={(e) => {
                      setTargetTeamName(e.target.value);
                      setGetPlayers([]);
                    }}
                    className="bg-white border border-black/[0.08] rounded-xl px-3 py-1 text-xs font-bold outline-none"
                  >
                    {otherTeams.map((t) => (
                      <option key={t.name} value={t.name}>
                        {t.code} · {t.ownerName || t.name} (₹{t.purse}Cr)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <p className="text-[10px] font-bold uppercase text-gray-400 mb-1">
                    You Give ({myTeam.code})
                  </p>
                  <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                    {myTeam.squad.map((p: any) => {
                      const picked = givePlayers.includes(p.name);
                      return (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => toggleItem(givePlayers, setGivePlayers, p.name)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition flex justify-between ${
                            picked
                              ? "bg-amber-50 border-amber-400 text-amber-900"
                              : "bg-white/80 border-black/[0.06] text-gray-700"
                          }`}
                        >
                          <span className="truncate">{p.name}</span>
                          <span className="text-[10px] text-emerald-600 ml-1">₹{p.price}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2">
                    <label className="text-[9px] font-bold uppercase text-gray-400 block">
                      + Cash Give (Cr)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={giveCash}
                      onChange={(e) => setGiveCash(e.target.value)}
                      className="w-full mt-0.5 bg-white border border-black/[0.08] rounded-xl px-2.5 py-1 text-xs font-bold outline-none"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase text-gray-400 mb-1">
                    You Get ({targetTeam.code})
                  </p>
                  <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                    {targetTeam.squad.map((p: any) => {
                      const picked = getPlayers.includes(p.name);
                      return (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => toggleItem(getPlayers, setGetPlayers, p.name)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition flex justify-between ${
                            picked
                              ? "bg-blue-50 border-blue-400 text-blue-900"
                              : "bg-white/80 border-black/[0.06] text-gray-700"
                          }`}
                        >
                          <span className="truncate">{p.name}</span>
                          <span className="text-[10px] text-emerald-600 ml-1">₹{p.price}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2">
                    <label className="text-[9px] font-bold uppercase text-gray-400 block">
                      + Cash Request (Cr)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={getCash}
                      onChange={(e) => setGetCash(e.target.value)}
                      className="w-full mt-0.5 bg-white border border-black/[0.08] rounded-xl px-2.5 py-1 text-xs font-bold outline-none"
                    />
                  </div>
                </div>
              </div>

              <input
                type="text"
                maxLength={100}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Negotiation note (e.g. Need a finisher, add 2 Cr)"
                className="w-full bg-white border border-black/[0.08] rounded-xl px-3 py-2 text-xs outline-none"
              />

              <button
                onClick={handleSubmit}
                className="w-full py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold uppercase tracking-wider transition"
              >
                {counteringId ? "Send Counter-Offer" : "Send Trade Offer"}
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-white/60 border border-black/[0.06] text-xs text-gray-500 flex items-center justify-center">
              {otherTeams.length === 0 ? "No other human teams to trade with." : "Spectating live trades."}
            </div>
          )}

          {/* Right: Live Trade Feed */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
              Live Offers ({trades.length})
            </h3>
            {trades.length === 0 ? (
              <div className="p-8 rounded-2xl bg-black/[0.02] border border-black/[0.05] text-center text-xs text-gray-400">
                No trade offers yet. Propose one to start negotiating.
              </div>
            ) : (
              trades.map((tr) => {
                const isMyTurn = tr.status === "pending" && tr.awaitingTeam === myTeam?.name;
                return (
                  <div
                    key={tr.id}
                    className="p-3.5 rounded-2xl bg-white/75 border border-black/[0.07] space-y-2"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold">
                      <span className="text-gray-800">
                        {tr.fromTeam} ↔ {tr.toTeam} · Round {tr.round}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full uppercase text-[9px] ${
                          tr.status === "accepted"
                            ? "bg-emerald-100 text-emerald-700"
                            : tr.status === "pending"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {tr.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-700 space-y-0.5">
                      <p>
                        <span className="font-bold">{tr.fromTeam}:</span>{" "}
                        {tr.givePlayers.join(", ") || "None"}
                        {tr.giveCash > 0 ? ` + ₹${tr.giveCash}Cr` : ""}
                      </p>
                      <p>
                        <span className="font-bold">{tr.toTeam}:</span>{" "}
                        {tr.getPlayers.join(", ") || "None"}
                        {tr.getCash > 0 ? ` + ₹${tr.getCash}Cr` : ""}
                      </p>
                      {tr.note && (
                        <p className="text-[11px] text-gray-500 italic">"{tr.note}"</p>
                      )}
                    </div>
                    {isMyTurn && (
                      <div className="flex gap-1.5 pt-1">
                        <button
                          onClick={() => onRespond(tr.id, true)}
                          className="flex-1 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold uppercase"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => startCounter(tr)}
                          className="flex-1 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold uppercase"
                        >
                          Counter
                        </button>
                        <button
                          onClick={() => onRespond(tr.id, false)}
                          className="px-3 py-1.5 rounded-xl bg-black/[0.06] hover:bg-black/[0.1] text-gray-700 text-[10px] font-bold uppercase"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
