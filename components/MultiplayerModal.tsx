"use client";
import { useState, useEffect, useRef } from "react";
import {
  Users,
  Copy,
  Check,
  Crown,
  Play,
  X,
  Zap,
  Bot,
  UserCheck,
  Radio,
  Link2,
  Eye,
  Clock,
  Sliders,
} from "lucide-react";
import { getSocket, getClientId } from "@/lib/socket";

interface TeamItem {
  code: string;
  name: string;
  color: string;
  bg: string;
}

const teamsUI: TeamItem[] = [
  { code: "MI",   name: "Mumbai Indians",              color: "#004BA0", bg: "#004BA0" },
  { code: "RR",   name: "Rajasthan Royals",            color: "#dd0c83", bg: "#dd0c83" },
  { code: "RCB",  name: "Royal Challengers Bangalore", color: "#ff0000", bg: "#ff0000" },
  { code: "GT",   name: "Gujarat Titans",              color: "#0c2140", bg: "#0c2140" },
  { code: "DC",   name: "Delhi Capitals",              color: "#05a3ff", bg: "#05a3ff" },
  { code: "PBKS", name: "Punjab Kings",                color: "#ed1b1b", bg: "#ed1b1b" },
  { code: "CSK",  name: "Chennai Super Kings",         color: "#ffd000", bg: "#ffd000" },
  { code: "SRH",  name: "Sunrisers Hyderabad",         color: "#eb5d1b", bg: "#eb5d1b" },
  { code: "KKR",  name: "Kolkata Knight Riders",       color: "#2e1652", bg: "#2e1652" },
  { code: "LSG",  name: "Lucknow Super Giants",        color: "#cb165e", bg: "#cb165e" },
];

const teamLogos: Record<string, string> = {
  "Mumbai Indians":              "/logos/mi.png",
  "Chennai Super Kings":         "/logos/csk.png",
  "Royal Challengers Bangalore": "/logos/rcb.png",
  "Kolkata Knight Riders":       "/logos/kkr.png",
  "Delhi Capitals":              "/logos/dc.png",
  "Punjab Kings":                "/logos/pbks.png",
  "Rajasthan Royals":            "/logos/rr.png",
  "Sunrisers Hyderabad":         "/logos/srh.png",
  "Gujarat Titans":              "/logos/gt.png",
  "Lucknow Super Giants":        "/logos/lsg.png",
};

const teamMottos: Record<string, string> = {
  MI:   "#Duniya Hila Denge",
  CSK:  "#Whistle Podu",
  RCB:  "#Ee Sala Cup Namde",
  KKR:  "#Korbo Lorbo Jeetbo",
  RR:   "#Halla Bol",
  SRH:  "#Orange Army",
  DC:   "#Roar Macha",
  PBKS: "#Bas Jeetna Hai",
  GT:   "#Aava De",
  LSG:  "#Gazab Andaz",
};

const fontStyle = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Inter", "Helvetica Neue", sans-serif',
  WebkitFontSmoothing: "antialiased" as const,
  letterSpacing: "-0.02em",
};

export { getClientId };

interface MultiplayerModalProps {
  onClose: () => void;
  onAuctionStart: (roomState: any) => void;
  defaultPlayerName?: string;
  initialRoomCode?: string;
  initialTeamCode?: string;
}

export default function MultiplayerModal({
  onClose,
  onAuctionStart,
  defaultPlayerName = "",
  initialRoomCode = "",
  initialTeamCode = "MI",
}: MultiplayerModalProps) {
  const [activeTab, setActiveTab] = useState<"create" | "join">(
    initialRoomCode ? "join" : "create"
  );
  const [playerName, setPlayerName]           = useState(defaultPlayerName);
  const [selectedTeamCode, setSelectedTeamCode] = useState<string>(initialTeamCode || "MI");
  const [hoveredTeam, setHoveredTeam]         = useState<string | null>(null);
  const [joinCode, setJoinCode]               = useState(initialRoomCode.toUpperCase());
  const [asSpectator, setAsSpectator]         = useState(false);

  // Room rules (AI OFF by default for pure friends-only play)
  const [aiEnabled, setAiEnabled]           = useState(false);
  const [timerSeconds, setTimerSeconds]     = useState<6 | 10 | 15>(10);
  const [purse, setPurse]                   = useState<60 | 80 | 100 | 120>(120);
  const [poolMode, setPoolMode]             = useState<"mega" | "mini">("mega");
  const [includeLegends, setIncludeLegends] = useState(true);

  const [loading, setLoading]               = useState(false);
  const [switchingTeam, setSwitchingTeam]   = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [errorMessage, setErrorMessage]     = useState<string | null>(null);
  const [copied, setCopied]                 = useState(false);
  const [copiedLink, setCopiedLink]         = useState(false);
  const [currentRoom, setCurrentRoom]       = useState<any | null>(null);
  const [isHost, setIsHost]                 = useState(false);

  const currentRoomRef      = useRef<any | null>(null);
  const selectedTeamCodeRef = useRef<string>(initialTeamCode || "MI");
  const playerNameRef       = useRef<string>(defaultPlayerName);
  const isHostRef           = useRef<boolean>(false);
  const isSpectatorRef      = useRef<boolean>(false);
  const switchingTeamRef    = useRef<boolean>(false);

  const socket = getSocket();

  useEffect(() => {
    setSocketConnected(socket.connected);
    const onConnect = () => { setSocketConnected(true); setErrorMessage(null); };
    const onDisconnect = () => {
      setSocketConnected(false);
      setLoading(false);
      setSwitchingTeam(false);
      switchingTeamRef.current = false;
    };
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket]);

  useEffect(() => { currentRoomRef.current = currentRoom; },           [currentRoom]);
  useEffect(() => { selectedTeamCodeRef.current = selectedTeamCode; }, [selectedTeamCode]);
  useEffect(() => { playerNameRef.current = playerName; },              [playerName]);
  useEffect(() => { isHostRef.current = isHost; },                      [isHost]);
  useEffect(() => { isSpectatorRef.current = asSpectator; },            [asSpectator]);

  useEffect(() => {
    if (initialRoomCode) {
      setActiveTab("join");
      setJoinCode(initialRoomCode.toUpperCase());
    }
  }, [initialRoomCode]);

  useEffect(() => {
    const handleRoomUpdated = (updatedRoom: any) => {
      setCurrentRoom(updatedRoom);
      currentRoomRef.current = updatedRoom;
      const clientId = getClientId();
      if (updatedRoom?.hostClientId) {
        const hostMatch = updatedRoom.hostClientId === clientId;
        setIsHost(hostMatch);
        isHostRef.current = hostMatch;
      }
      const me = updatedRoom?.players?.find((p: any) => p.clientId === clientId);
      if (me?.teamCode) {
        setSelectedTeamCode(me.teamCode);
        selectedTeamCodeRef.current = me.teamCode;
      }
    };
    const handleAuctionStarted = (startPayload: any) => {
      const clientId = getClientId();
      const roomCode = startPayload?.roomCode || currentRoomRef.current?.code || "";
      if (typeof window !== "undefined" && roomCode) {
        sessionStorage.setItem(
          "auction_active_room",
          JSON.stringify({
            roomCode,
            clientId,
            teamCode: selectedTeamCodeRef.current,
            playerName: playerNameRef.current.trim() || "Captain",
            isSpectator: isSpectatorRef.current,
          })
        );
      }
      onAuctionStart({
        ...startPayload,
        roomCode,
        myTeamCode:   selectedTeamCodeRef.current,
        myPlayerName: playerNameRef.current.trim() || "Captain",
        isHost:       isHostRef.current || startPayload?.hostClientId === clientId,
        isSpectator:  isSpectatorRef.current,
        clientId,
      });
    };
    socket.on("room:updated",    handleRoomUpdated);
    socket.on("auction:claim_started", handleAuctionStarted);
    socket.on("auction:started", handleAuctionStarted);
    return () => {
      socket.off("room:updated",    handleRoomUpdated);
      socket.off("auction:claim_started", handleAuctionStarted);
      socket.off("auction:started", handleAuctionStarted);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  const handleCreateRoom = () => {
    if (!playerName.trim()) { setErrorMessage("Enter your Captain name first."); return; }
    if (!socket.connected) {
      setErrorMessage("Multiplayer server is offline. Run `npm run dev:all` (or start server/server.js) first.");
      return;
    }
    setErrorMessage(null);
    setLoading(true);
    const clientId = getClientId();
    socket.emit(
      "room:create",
      {
        hostName: playerName.trim(),
        teamCode: selectedTeamCode,
        aiEnabled,
        timerSeconds,
        purse,
        poolMode,
        includeLegends,
        clientId,
      },
      (res: any) => {
        setLoading(false);
        if (res?.success) {
          setCurrentRoom(res.room);
          currentRoomRef.current = res.room;
          setIsHost(true);
          isHostRef.current = true;
          setAsSpectator(false);
        } else {
          setErrorMessage(res?.error || "Failed to create room.");
        }
      }
    );
  };

  const handleJoinRoom = () => {
    if (!playerName.trim()) { setErrorMessage("Enter your Captain name first."); return; }
    if (!joinCode.trim())   { setErrorMessage("Enter the 6-digit Room Code."); return; }
    if (!socket.connected) {
      setErrorMessage("Multiplayer server is offline. Run `npm run dev:all` (or start server/server.js) first.");
      return;
    }
    setErrorMessage(null);
    setLoading(true);
    const clientId = getClientId();
    socket.emit(
      "room:join",
      {
        roomCode: joinCode.trim().toUpperCase(),
        playerName: playerName.trim(),
        teamCode: selectedTeamCode,
        asSpectator,
        clientId,
      },
      (res: any) => {
        setLoading(false);
        if (res?.success) {
          // If the auction already started and user joined as spectator or rejoined mid-game
          if (res.liveState && res.room?.status !== "lobby") {
            const roomCode = res.room.code;
            if (typeof window !== "undefined") {
              sessionStorage.setItem(
                "auction_active_room",
                JSON.stringify({
                  roomCode,
                  clientId,
                  teamCode: res.player?.teamCode || selectedTeamCode,
                  playerName: playerName.trim(),
                  isSpectator: !!res.isSpectator,
                })
              );
            }
            onAuctionStart({
              ...res.liveState,
              roomCode,
              settings: res.room.settings,
              hostClientId: res.room.hostClientId,
              myTeamCode: res.player?.teamCode || selectedTeamCode,
              myPlayerName: playerName.trim(),
              isHost: res.room.hostClientId === clientId,
              isSpectator: !!res.isSpectator,
              clientId,
            });
            return;
          }
          if (res.player?.teamCode) {
            setSelectedTeamCode(res.player.teamCode);
            selectedTeamCodeRef.current = res.player.teamCode;
          }
          setCurrentRoom(res.room);
          currentRoomRef.current = res.room;
          const hostCheck = res.room?.hostClientId === clientId;
          setIsHost(hostCheck);
          isHostRef.current = hostCheck;
        } else {
          setErrorMessage(res?.error || "Failed to join room.");
        }
      }
    );
  };

  const updateLobbySetting = (patch: Record<string, any>) => {
    if (!currentRoom || !isHost) return;
    socket.emit(
      "room:update_settings",
      { roomCode: currentRoom.code, settings: patch },
      (res: any) => {
        if (res?.success && res.room) {
          setCurrentRoom(res.room);
        }
      }
    );
  };

  const handleSwitchTeam = (teamCode: string) => {
    if (!currentRoom || asSpectator || switchingTeamRef.current) return;
    if (teamCode === selectedTeamCodeRef.current) return;
    switchingTeamRef.current = true;
    setSwitchingTeam(true);
    socket.emit(
      "room:switch_team",
      { roomCode: currentRoom.code, teamCode },
      (res: any) => {
        switchingTeamRef.current = false;
        setSwitchingTeam(false);
        if (res?.success) {
          const confirmedCode = res.teamCode || teamCode;
          setSelectedTeamCode(confirmedCode);
          selectedTeamCodeRef.current = confirmedCode;
          if (res.room) {
            setCurrentRoom(res.room);
            currentRoomRef.current = res.room;
          }
          setErrorMessage(null);
        } else if (res?.error) {
          setErrorMessage(res.error);
        }
      }
    );
  };

  const handleCloseModal = () => {
    if (currentRoomRef.current?.code) {
      socket.emit("room:leave", { roomCode: currentRoomRef.current.code });
    }
    onClose();
  };

  const handleStartAuction = () => {
    if (!currentRoom) return;
    setErrorMessage(null);
    setLoading(true);
    socket.emit("auction:start", { roomCode: currentRoom.code }, (res: any) => {
      setLoading(false);
      if (!res?.success) setErrorMessage(res?.error || "Failed to start.");
    });
  };

  const copyRoomCode = () => {
    if (!currentRoom?.code) return;
    navigator.clipboard.writeText(currentRoom.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyInviteLink = () => {
    if (!currentRoom?.code || typeof window === "undefined") return;
    const url = `${window.location.origin}?room=${currentRoom.code}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const selectedTeamData = teamsUI.find((t) => t.code === selectedTeamCode) ?? teamsUI[0];
  const activeColor      = selectedTeamData.color;

  const glass =
    "bg-white/60 backdrop-blur-xl border border-white/80 shadow-[0_4px_16px_rgba(0,0,0,0.06)]";
  const outerGlass =
    "bg-white/80 backdrop-blur-2xl border border-white/90 shadow-[0_24px_64px_rgba(0,0,0,0.13)]";

  const roomAiEnabled = currentRoom ? !!currentRoom.settings?.aiEnabled : aiEnabled;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-md p-3 sm:p-5"
      style={fontStyle}
    >
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className="absolute top-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-amber-200/20 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-blue-200/20 blur-[120px]" />
      </div>

      <div
        className={`${outerGlass} w-full max-w-xl rounded-[32px] overflow-hidden flex flex-col max-h-[92vh]`}
        style={{ borderColor: currentRoom ? `${activeColor}22` : "" }}
      >
        {/* ── Header ─────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.05] bg-white/30">
          <div>
            <p
              className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.08em] mb-0.5 transition-colors duration-500"
              style={{ color: activeColor }}
            >
              <span className="inline-block w-4 h-px rounded" style={{ backgroundColor: activeColor }} />
              IPL Auction 2026
            </p>
            <h2 className="text-[18px] sm:text-[22px] font-bold text-gray-900 leading-tight tracking-[-0.04em]">
              Multiplayer Room.
            </h2>
          </div>
          <button
            onClick={handleCloseModal}
            className="w-8 h-8 rounded-full bg-black/[0.05] hover:bg-black/[0.1] flex items-center justify-center text-gray-500 hover:text-gray-900 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── Scrollable Body ─────────────────────────────────────────────── */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {!socketConnected && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              Multiplayer server not connected. Start the app with <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">npm run dev:all</code> so the Socket.io server on port 3001 runs too.
            </div>
          )}
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center justify-between">
              <span>{errorMessage}</span>
              <button onClick={() => setErrorMessage(null)} className="text-red-400 hover:text-red-700 ml-2">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!currentRoom ? (
            <>
              <div className="flex p-1 bg-black/[0.04] rounded-2xl border border-black/[0.05]">
                {(["create", "join"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => { setActiveTab(tab); setErrorMessage(null); }}
                    className={`flex-1 py-2.5 rounded-xl text-[11px] font-bold transition-all uppercase tracking-widest ${
                      activeTab === tab
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-gray-400 hover:text-gray-700"
                    }`}
                  >
                    {tab === "create" ? "Create Room" : "Join Room"}
                  </button>
                ))}
              </div>

              <div className="text-left">
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-[12px] font-semibold uppercase tracking-[0.04em]">
                    Your name
                  </label>
                  {playerName.trim() && (
                    <span className="text-[9px] font-black text-gray-400 tracking-widest uppercase">
                      Welcome Captain.
                    </span>
                  )}
                </div>
                <input
                  placeholder="Enter your name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full bg-white/60 backdrop-blur-xl border border-white/80 rounded-2xl px-5 py-4 text-[15px] text-gray-900 placeholder-gray-400 outline-none transition-all shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
                  style={{
                    ...fontStyle,
                    borderColor: playerName.trim() ? `${activeColor}44` : "",
                  }}
                />
              </div>

              {activeTab === "join" && (
                <div className="space-y-3 text-left">
                  <div>
                    <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-2">
                      Room Code
                    </label>
                    <input
                      maxLength={6}
                      placeholder="E.g. AUCT26"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      className="w-full bg-white/60 backdrop-blur-xl border border-white/80 rounded-2xl px-5 py-4 text-[18px] font-black text-gray-900 placeholder-gray-400 tracking-[0.2em] uppercase outline-none transition-all shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
                      style={{
                        ...fontStyle,
                        borderColor: joinCode.trim() ? `${activeColor}44` : "",
                      }}
                    />
                  </div>
                  <div className={`${glass} rounded-2xl flex items-center justify-between px-4 py-3`}>
                    <div className="flex items-center gap-2.5">
                      <Eye className="w-4 h-4 text-gray-500 shrink-0" />
                      <div>
                        <p className="text-[12px] font-bold text-gray-800">Join as Spectator</p>
                        <p className="text-[10px] text-gray-400 font-medium">Watch live & chat without picking a team</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAsSpectator((v) => !v)}
                      className={`relative w-10 h-5 rounded-full transition-all duration-300 shrink-0 ${
                        asSpectator ? "bg-amber-500" : "bg-black/10"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-300 ${
                          asSpectator ? "left-5" : "left-0.5"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}

              {!(activeTab === "join" && asSpectator) && (
                <>
                  <div className="text-left">
                    <div className="flex justify-between items-center mb-3">
                      <label className="block text-[12px] font-semibold uppercase tracking-[0.04em]">
                        Choose your team
                      </label>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-3 w-full">
                      {teamsUI.map((team) => {
                        const active    = selectedTeamCode === team.code;
                        const isHovered = hoveredTeam === team.code;
                        return (
                          <button
                            key={team.code}
                            onClick={() => setSelectedTeamCode(team.code)}
                            onMouseEnter={() => setHoveredTeam(team.code)}
                            onMouseLeave={() => setHoveredTeam(null)}
                            className={`relative flex flex-col items-center justify-center gap-1.5 px-1 py-2.5 sm:py-4 rounded-xl sm:rounded-2xl transition-all duration-300 overflow-hidden w-full ${
                              active ? "border" : "border border-white/80 hover:border-white/90"
                            } bg-white/60 backdrop-blur-xl shadow-[0_4px_16px_rgba(0,0,0,0.06)]`}
                            style={{
                              borderColor: active ? activeColor : "",
                              background:  active ? `${activeColor}11` : "rgba(255,255,255,0.6)",
                              transform:   active ? "translateY(-4px)" : isHovered ? "translateY(-2px)" : undefined,
                            }}
                          >
                            <div
                              className={`absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 transition-opacity duration-300 ${
                                isHovered || active ? "opacity-[0.06]" : ""
                              }`}
                            >
                              <img src={teamLogos[team.name]} className="w-12 h-12 sm:w-16 sm:h-16 object-contain" alt="" />
                            </div>
                            {active && (
                              <span
                                className="absolute top-0 left-0 right-0 h-px rounded-full"
                                style={{ background: `linear-gradient(90deg,transparent,${activeColor},transparent)` }}
                              />
                            )}
                            <div
                              className="w-8 h-8 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[9px] sm:text-[10px] font-semibold text-white shadow-md border border-white/20 transition-all duration-300 shrink-0"
                              style={{
                                background:  team.bg,
                                transform:   active ? "scale(1.05)" : undefined,
                                boxShadow:   active ? `0 0 12px ${activeColor}55` : "",
                              }}
                            >
                              {team.code}
                            </div>
                            <span
                              className={`text-[9px] sm:text-[10px] font-medium tracking-[0.02em] transition-colors duration-300 text-center truncate w-full px-0.5 ${
                                active ? "font-bold" : "text-gray-500"
                              }`}
                              style={{ color: active ? activeColor : "" }}
                            >
                              {team.code}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className={`${glass} rounded-2xl flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 transition-all duration-500 text-left`}
                    style={{ borderColor: `${activeColor}33` }}
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1 pr-2">
                      <div
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[10px] sm:text-[11px] font-semibold text-white shadow-md border border-white/20 shrink-0 transition-all duration-500"
                        style={{ background: selectedTeamData.bg, boxShadow: `0 0 15px ${activeColor}44` }}
                      >
                        {selectedTeamData.code}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] sm:text-[14px] font-semibold text-gray-900 truncate">
                          {selectedTeamData.name}
                        </p>
                        <p
                          className="text-[10px] sm:text-[11px] mt-0.5 font-medium transition-colors truncate"
                          style={{ color: `${activeColor}cc` }}
                        >
                          {teamMottos[selectedTeamData.code]}
                        </p>
                      </div>
                    </div>
                    <div
                      className="text-right border rounded-xl px-3 sm:px-4 py-2 transition-all duration-500 shrink-0"
                      style={{ backgroundColor: `${activeColor}08`, borderColor: `${activeColor}22` }}
                    >
                      <p className="text-[9px] font-medium uppercase tracking-[0.06em] text-gray-400">Purse</p>
                      <p className="text-[16px] sm:text-[18px] font-bold leading-tight" style={{ color: activeColor }}>
                        ₹{activeTab === "create" ? purse : 120} Cr
                      </p>
                    </div>
                  </div>
                </>
              )}

              {activeTab === "create" && (
                <div className={`${glass} rounded-2xl p-4 space-y-3.5 text-left`} style={{ borderColor: `${activeColor}22` }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Bot className="w-4 h-4 text-amber-500 shrink-0" />
                      <div>
                        <p className="text-[12px] font-bold text-gray-800">AI Fill Empty Teams</p>
                        <p className="text-[10px] text-gray-400 font-medium">
                          {aiEnabled ? "Bots take unclaimed franchises" : "Humans only — no bots"}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAiEnabled((v) => !v)}
                      className={`relative w-10 h-5 rounded-full transition-all duration-300 shrink-0 ${
                        aiEnabled ? "bg-amber-500" : "bg-black/10"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-300 ${
                          aiEnabled ? "left-5" : "left-0.5"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="h-px bg-black/[0.05]" />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Bid Timer
                      </p>
                      <div className="flex gap-1 bg-black/[0.04] p-1 rounded-xl">
                        {([6, 10, 15] as const).map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setTimerSeconds(sec)}
                            className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition ${
                              timerSeconds === sec ? "bg-white text-gray-900 shadow-sm" : "text-gray-400"
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5 flex items-center gap-1">
                        <Sliders className="w-3 h-3" /> Pool Size
                      </p>
                      <div className="flex gap-1 bg-black/[0.04] p-1 rounded-xl">
                        {([
                          { id: "mega", label: "Mega" },
                          { id: "mini", label: "Mini (62)" },
                        ] as const).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPoolMode(opt.id)}
                            className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition ${
                              poolMode === opt.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-400"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <div className="flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                        Starting Purse
                      </p>
                      <div className="flex gap-1 bg-black/[0.04] p-1 rounded-xl">
                        {([60, 80, 100, 120] as const).map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setPurse(amt)}
                            className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition ${
                              purse === amt ? "bg-white text-gray-900 shadow-sm" : "text-gray-400"
                            }`}
                          >
                            ₹{amt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                        Legends
                      </p>
                      <button
                        type="button"
                        onClick={() => setIncludeLegends((v) => !v)}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-bold border transition ${
                          includeLegends
                            ? "bg-amber-50 border-amber-200 text-amber-700"
                            : "bg-black/[0.04] border-transparent text-gray-400"
                        }`}
                      >
                        {includeLegends ? "Included" : "Off"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <button
                disabled={loading}
                onClick={activeTab === "create" ? handleCreateRoom : handleJoinRoom}
                className="w-full py-4 rounded-2xl text-[14px] sm:text-[15px] font-semibold flex items-center justify-center gap-2 transition-all duration-500 text-white hover:brightness-110 active:scale-[0.98] shadow-lg shadow-black/20"
                style={{ backgroundColor: activeColor }}
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Zap className="w-4 h-4 animate-pulse" />
                    {activeTab === "create" ? "Create Room." : asSpectator ? "Watch Room." : "Join Room."}
                  </>
                )}
              </button>
            </>
          ) : (
            /* ─── LOBBY VIEW ──────────────────────────────────────────────── */
            <div className="space-y-5">
              <div
                className={`${glass} rounded-2xl px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3`}
                style={{ borderColor: `${activeColor}44`, backgroundColor: `${activeColor}08` }}
              >
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-400 mb-1">
                    Room Code — share with friends
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[26px] font-black tracking-[0.12em] leading-none"
                      style={{ color: activeColor }}
                    >
                      {currentRoom.code}
                    </span>
                    <button
                      onClick={copyRoomCode}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[10px] font-bold text-gray-700 shadow-sm transition"
                    >
                      {copied ? (
                        <><Check className="w-3 h-3 text-emerald-600" />Copied</>
                      ) : (
                        <><Copy className="w-3 h-3" />Code</>
                      )}
                    </button>
                    <button
                      onClick={copyInviteLink}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 hover:bg-white text-[10px] font-bold text-gray-700 shadow-sm transition"
                    >
                      {copiedLink ? (
                        <><Check className="w-3 h-3 text-emerald-600" />Link Copied!</>
                      ) : (
                        <><Link2 className="w-3 h-3" />Invite Link</>
                      )}
                    </button>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                  <Radio className="w-3 h-3 animate-pulse text-emerald-500" />
                  Live
                </div>
              </div>

              {/* Room rules summary (Host can toggle AI right in lobby too) */}
              <div className={`${glass} rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px]`}>
                <div className="flex flex-wrap items-center gap-2 text-gray-600 font-semibold">
                  <span className="px-2 py-0.5 rounded-lg bg-black/[0.04]">
                    ₹{currentRoom.settings?.purse ?? 120} Cr
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-black/[0.04]">
                    {currentRoom.settings?.timerSeconds ?? 10}s Timer
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-black/[0.04] uppercase">
                    {currentRoom.settings?.poolMode === "mini" ? "Mini Pool" : "Mega Pool"}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-black/[0.04]">
                    {currentRoom.settings?.includeLegends ? "Legends ON" : "No Legends"}
                  </span>
                </div>
                {isHost ? (
                  <button
                    type="button"
                    onClick={() => updateLobbySetting({ aiEnabled: !roomAiEnabled })}
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1.5 border transition ${
                      roomAiEnabled
                        ? "bg-amber-50 border-amber-200 text-amber-700"
                        : "bg-emerald-50 border-emerald-200 text-emerald-700"
                    }`}
                  >
                    <Bot className="w-3 h-3" />
                    {roomAiEnabled ? "AI Fill: ON" : "Humans Only"}
                  </button>
                ) : (
                  <span className="text-[10px] font-bold text-gray-500">
                    {roomAiEnabled ? "AI Fill: ON" : "Humans Only"}
                  </span>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.04em]">
                    IPL Franchises
                    <span className="ml-2 text-gray-400 font-medium">
                      — {currentRoom.players?.length || 1} captain{(currentRoom.players?.length || 1) > 1 ? "s" : ""}
                      {currentRoom.spectators?.length > 0 && ` · ${currentRoom.spectators.length} watching`}
                    </span>
                  </p>
                  {!asSpectator && (
                    <span className="text-[10px] font-medium text-gray-400">
                      Tap open team to switch
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 w-full">
                  {currentRoom.teams?.map((t: any) => {
                    const humanPlayer = currentRoom.players?.find((p: any) => p.teamCode === t.code);
                    const isHuman     = !!humanPlayer;
                    const isMine      = !!humanPlayer && humanPlayer.clientId === getClientId();
                    const canSwitch   = !isHuman && !asSpectator && !switchingTeam;
                    return (
                      <div
                        key={t.code}
                        onClick={() => canSwitch && handleSwitchTeam(t.code)}
                        role={canSwitch ? "button" : undefined}
                        tabIndex={canSwitch ? 0 : undefined}
                        onKeyDown={(e) => {
                          if (canSwitch && (e.key === "Enter" || e.key === " ")) {
                            e.preventDefault();
                            handleSwitchTeam(t.code);
                          }
                        }}
                        className={`relative flex flex-col items-center justify-center gap-1.5 px-1 py-2.5 sm:py-4 rounded-xl sm:rounded-2xl transition-all duration-300 border ${
                          isHuman
                            ? "border bg-white/80 shadow-sm"
                            : canSwitch
                              ? "border-black/[0.06] bg-black/[0.02] opacity-55 hover:opacity-90 hover:bg-white/60 cursor-pointer"
                              : "border-black/[0.05] bg-black/[0.02] opacity-45"
                        }`}
                        style={{
                          borderColor:  isHuman ? t.color : "",
                          background:   isHuman ? `${t.color}0e` : "",
                          boxShadow:    isMine ? `0 0 0 2px ${t.color}33` : "",
                        }}
                      >
                        {isHuman && (
                          <span
                            className="absolute top-0 left-0 right-0 h-px rounded-full"
                            style={{ background: `linear-gradient(90deg,transparent,${t.color},transparent)` }}
                          />
                        )}
                        <div
                          className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[9px] sm:text-[10px] font-semibold text-white shadow-md border border-white/20 shrink-0"
                          style={{
                            background: t.bg,
                            boxShadow:  isHuman ? `0 0 10px ${t.color}55` : "",
                          }}
                        >
                          {t.code}
                        </div>
                        <span
                          className="text-[9px] sm:text-[10px] font-medium text-center truncate w-full px-0.5"
                          style={{ color: isHuman ? t.color : "#9ca3af" }}
                        >
                          {t.code}
                        </span>
                        {isHuman ? (
                          <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/70 border border-black/[0.06]">
                            {humanPlayer.isHost
                              ? <Crown className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                              : <UserCheck className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                            }
                            <span className="text-[8px] font-bold text-gray-700 truncate max-w-[48px]">
                              {humanPlayer.playerName}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/[0.04]">
                            {roomAiEnabled ? (
                              <>
                                <Bot className="w-2.5 h-2.5 text-gray-400 shrink-0" />
                                <span className="text-[8px] font-semibold text-gray-400">AI</span>
                              </>
                            ) : (
                              <span className="text-[8px] font-semibold text-gray-400">Open</span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {isHost ? (
                <button
                  disabled={loading}
                  onClick={handleStartAuction}
                  className="w-full py-4 rounded-2xl text-[14px] sm:text-[15px] font-semibold flex items-center justify-center gap-2 transition-all duration-500 text-white hover:brightness-110 active:scale-[0.98] shadow-lg shadow-black/20"
                  style={{ backgroundColor: activeColor }}
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-white" />
                      Start Auction. ({currentRoom.players?.length || 1} Ready)
                    </>
                  )}
                </button>
              ) : (
                <div
                  className={`${glass} rounded-2xl px-5 py-4 flex items-center gap-3`}
                  style={{ borderColor: `${activeColor}22` }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 animate-pulse"
                    style={{ backgroundColor: `${activeColor}22` }}
                  >
                    <Users className="w-4 h-4" style={{ color: activeColor }} />
                  </div>
                  <div>
                    <p className="text-[13px] font-semibold text-gray-800">Waiting for host to start…</p>
                    <p className="text-[10px] text-gray-400 font-medium mt-0.5">
                      {currentRoom.players?.length || 1} captain{(currentRoom.players?.length || 1) !== 1 ? "s" : ""} in the room
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
