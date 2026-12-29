const http = require("http");
const { Server } = require("socket.io");
const playersData = require("./players.json");

const PORT = process.env.PORT || 3001;

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({ status: "ok", activeRooms: Object.keys(rooms).length })
    );
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("IPL AuctionArena Socket.io Server Running 🏏");
});

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const teamsUI = [
  { code: "MI", name: "Mumbai Indians", color: "#004BA0", bg: "#004BA0" },
  { code: "RR", name: "Rajasthan Royals", color: "#dd0c83", bg: "#dd0c83" },
  { code: "RCB", name: "Royal Challengers Bangalore", color: "#ff0000", bg: "#ff0000" },
  { code: "GT", name: "Gujarat Titans", color: "#0c2140", bg: "#0c2140" },
  { code: "DC", name: "Delhi Capitals", color: "#05a3ff", bg: "#05a3ff" },
  { code: "PBKS", name: "Punjab Kings", color: "#ed1b1b", bg: "#ed1b1b" },
  { code: "CSK", name: "Chennai Super Kings", color: "#ffd000", bg: "#ffd000" },
  { code: "SRH", name: "Sunrisers Hyderabad", color: "#eb5d1b", bg: "#eb5d1b" },
  { code: "KKR", name: "Kolkata Knight Riders", color: "#2e1652", bg: "#2e1652" },
  { code: "LSG", name: "Lucknow Super Giants", color: "#cb165e", bg: "#cb165e" },
];

const teamSoldAnthems = {
  "Mumbai Indians": [
    "joins the Paltan! #AalaRe",
    "is officially blue and gold! #MumbaiIndians",
    "heads straight into the Wankhede fortress! #DilKholKe",
  ],
  "Chennai Super Kings": [
    "enters the Yellow Den! #WhistlePodu",
    "joins the Thala brigade! #Yellove",
    "is now locked into the Super Kings dynasty! #CSK",
  ],
  "Royal Challengers Bangalore": [
    "joins the Bold Brigade! #PlayBold",
    "is going to rock the Chinnaswamy crowd! #RCB",
    "is the newest member of the Red & Gold army! #EeSalaCupNamde",
  ],
  "Kolkata Knight Riders": [
    "marches into the Knights camp! #KorboLorboJeetbo",
    "is now part of the purple patch! #AamiKKR",
    "belongs to Eden Gardens now! #KKR",
  ],
  "Delhi Capitals": [
    "joins the Capital Roar! #RoarMacha",
    "is heading straight to the DC camp! #YehHaiNayiDilli",
    "is locked into the Capital squad! #DelhiCapitals",
  ],
  "Punjab Kings": [
    "is now a proud King! #SaddaPunjab",
    "joins the Shers of Punjab! #JazbaHaiFranchise",
    "is ready to go dynamic for Punjab! #PBKS",
  ],
  "Rajasthan Royals": [
    "joins the royal fortress! #HallaBol",
    "is now a proud Royal! #RajasthanRoyals",
    "is ready to raise the storm with the pink army! #RR",
  ],
  "Sunrisers Hyderabad": [
    "steps into the Orange Army dawn! #OrangeArmy",
    "is ready to unleash the Hyderabad heat! #SRH",
    "joins the rising squad of Hyderabad! #PlayWithFire",
  ],
  "Gujarat Titans": [
    "is officially a Titan! #AavaDe",
    "joins the ultimate gritty crew of Gujarat! #GujaratTitans",
    "is ready to display character for the Titans! #AmeTitans",
  ],
  "Lucknow Super Giants": [
    "joins the Giants squad! #GazabAndaz",
    "is heading to Lucknow to bring the storm! #LSG",
    "is locked into the Super Giants universe! #LucknowSuperGiants",
  ],
};

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildOrderedPool({ poolMode = "mega", includeLegends = true } = {}) {
  const legends = includeLegends
    ? shuffle(playersData.filter((p) => (p.style || "").includes("(Legend)"))).map((p) => ({
        ...p,
        set: "Legends",
      }))
    : [];
  const activePool = playersData.filter((p) => !(p.style || "").includes("(Legend)"));

  // Marquee Set 1 & Set 2 (top stars rated 95+ with base 2)
  const marqueeCandidates = shuffle(
    activePool.filter((p) => p.rating >= 95 && p.base >= 2)
  );
  const marqueeCount = poolMode === "mini" ? 8 : 12;
  const marqueeAll = marqueeCandidates.slice(0, marqueeCount);
  const half = Math.ceil(marqueeAll.length / 2);
  const marquee1 = marqueeAll.slice(0, half).map((p) => ({ ...p, set: "Marquee 1" }));
  const marquee2 = marqueeAll.slice(half).map((p) => ({ ...p, set: "Marquee 2" }));
  const marqueeNames = new Set(marqueeAll.map((p) => p.name));

  const remaining = activePool.filter((p) => !marqueeNames.has(p.name));
  const roles = ["Batsman", "Wicketkeeper", "All-rounder", "Bowler"];
  const miniCaps = {
    Batsman: 16,
    Wicketkeeper: 9,
    "All-rounder": 14,
    Bowler: 15,
  };

  const roleGroups = roles.flatMap((role) => {
    const byRole = remaining.filter((p) => p.role === role);
    const elite = shuffle(byRole.filter((p) => p.rating >= 90));
    const mid = shuffle(byRole.filter((p) => p.rating >= 82 && p.rating < 90));
    const value = shuffle(byRole.filter((p) => p.rating < 82));
    const ordered = [...elite, ...mid, ...value];
    const capped = poolMode === "mini" ? ordered.slice(0, miniCaps[role]) : ordered;
    return capped.map((p) => ({ ...p, set: role }));
  });

  const cappedLegends = poolMode === "mini" ? legends.slice(0, 6) : legends;
  return [...marquee1, ...marquee2, ...roleGroups, ...cappedLegends];
}

// In-memory room store
const rooms = {};

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function getNextIncrement(currentBid) {
  if (currentBid >= 20) return 1.0;
  if (currentBid >= 10) return 0.5;
  return 0.25;
}

function canTeamAddPlayer(team, player) {
  if (team.squad.length >= 15) return false;
  const overseasCount = team.squad.filter((p) => p.overseas).length;
  if (player.overseas && overseasCount >= 4) return false;
  return true;
}

function getMaxSafeBid(team) {
  const slotsAfterThis = Math.max(0, 11 - (team.squad.length + 1));
  return +(Math.max(0, team.purse - slotsAfterThis * 0.2)).toFixed(2);
}

function getPublicRoomPayload(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    hostClientId: room.hostClientId,
    status: room.status,
    paused: room.paused,
    players: room.players,
    spectators: room.spectators,
    teams: room.teams,
    aiEnabled: room.settings.aiEnabled,
    settings: room.settings,
    commentary: room.commentary,
    passedTeams: room.passedTeams,
    isAcceleratedRound: room.isAcceleratedRound,
    claims: room.claims || {},
    claimTimer: room.claimTimer || 0,
    rtmState: room.rtmState || null,
    trades: room.trades || [],
    tradeTimer: room.tradeTimer || 0,
  };
}

function clearRoomTimers(room) {
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }
  if (room.advanceTimeout) {
    clearTimeout(room.advanceTimeout);
    room.advanceTimeout = null;
  }
  if (room.cleanupTimeout) {
    clearTimeout(room.cleanupTimeout);
    room.cleanupTimeout = null;
  }
  if (room.claimInterval) {
    clearInterval(room.claimInterval);
    room.claimInterval = null;
  }
  if (room.rtmInterval) {
    clearInterval(room.rtmInterval);
    room.rtmInterval = null;
  }
  if (room.tradeInterval) {
    clearInterval(room.tradeInterval);
    room.tradeInterval = null;
  }
}

function startRoomCountdown(roomCode, resetToSeconds, emitInitialTick = true) {
  const room = rooms[roomCode];
  if (!room) return;

  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }

  const startSec =
    typeof resetToSeconds === "number"
      ? Math.max(0, resetToSeconds)
      : room.settings.timerSeconds;
  room.timer = startSec;
  if (emitInitialTick) {
    io.to(roomCode).emit("auction:timer_tick", { timer: room.timer });
  }

  room.timerInterval = setInterval(() => {
    const currentRoom = rooms[roomCode];
    if (!currentRoom || currentRoom.status !== "in_auction") {
      if (currentRoom?.timerInterval) {
        clearInterval(currentRoom.timerInterval);
        currentRoom.timerInterval = null;
      }
      return;
    }

    if (currentRoom.paused) return;

    currentRoom.timer = Math.max(0, currentRoom.timer - 1);
    io.to(roomCode).emit("auction:timer_tick", { timer: currentRoom.timer });

    if (currentRoom.timer <= 0) {
      clearInterval(currentRoom.timerInterval);
      currentRoom.timerInterval = null;
      resolveCurrentPlayer(roomCode);
      return;
    }

    // AI bidding only when host explicitly enabled AI for empty slots
    if (currentRoom.settings.aiEnabled && currentRoom.timer >= 2) {
      maybeAiBid(roomCode);
    }
  }, 1000);
}

function checkAllHumansPassed(roomCode) {
  const room = rooms[roomCode];
  if (!room || room.status !== "in_auction") return;
  const currentPlayer = room.playerPool[room.currentIndex];
  if (!currentPlayer) return;

  // Active human teams who are eligible to bid (not currently leading, not maxed out, have purse, haven't passed)
  const increment = room.hasBid ? getNextIncrement(room.currentBid) : 0;
  const requiredBid = +(room.currentBid + increment).toFixed(2);

  // If AI is enabled and can still bid safely, don't auto-hammer purely on human passes
  if (room.settings.aiEnabled) {
    const anyAiCanBid = room.teams.some(
      (t) =>
        !t.isHuman &&
        t.name !== room.currentBidder &&
        canTeamAddPlayer(t, currentPlayer) &&
        getMaxSafeBid(t) >= requiredBid
    );
    if (anyAiCanBid) return;
  }

  const eligiblePendingHumans = room.teams.filter((t) => {
    if (!t.isHuman) return false;
    if (t.name === room.currentBidder) return false;
    if (room.passedTeams.includes(t.name)) return false;
    if (!canTeamAddPlayer(t, currentPlayer)) return false;
    if (getMaxSafeBid(t) < requiredBid) return false;
    return true;
  });

  if (eligiblePendingHumans.length === 0) {
    // Everyone else is out or ineligible — hammer immediately!
    if (room.timerInterval) {
      clearInterval(room.timerInterval);
      room.timerInterval = null;
    }
    resolveCurrentPlayer(roomCode);
  }
}

function maybeAiBid(roomCode) {
  const room = rooms[roomCode];
  if (!room || room.status !== "in_auction" || room.paused) return;

  const currentPlayer = room.playerPool[room.currentIndex];
  if (!currentPlayer) return;

  const aiTeams = room.teams.filter(
    (t) => !t.isHuman && t.name !== room.currentBidder
  );
  if (aiTeams.length === 0) return;

  if (Math.random() > 0.35) return;

  const randomAi = aiTeams[Math.floor(Math.random() * aiTeams.length)];
  if (!canTeamAddPlayer(randomAi, currentPlayer)) return;

  const increment = room.hasBid ? getNextIncrement(room.currentBid) : 0;
  const nextBid = +(room.currentBid + increment).toFixed(2);

  if (getMaxSafeBid(randomAi) < nextBid) return;

  let ceiling = currentPlayer.base * 2.2;
  if (currentPlayer.rating >= 95)
    ceiling = Math.min(randomAi.purse - 10, 24);
  else if (currentPlayer.rating >= 90)
    ceiling = Math.min(randomAi.purse - 10, 16);
  else if (currentPlayer.rating >= 80)
    ceiling = Math.min(randomAi.purse - 10, 8);
  else ceiling = Math.min(randomAi.purse - 5, 4);

  if (nextBid > ceiling) return;

  const wasLateBid = room.timer <= 5;
  const nextTimer = wasLateBid
    ? Math.min(room.settings.timerSeconds, 6)
    : room.settings.timerSeconds;

  room.currentBid = nextBid;
  room.currentBidder = randomAi.name;
  room.currentBidderName = randomAi.name + " (AI)";
  room.hasBid = true;
  room.currentBidCount += 1;

  const comment = `${randomAi.name} raises the paddle to ₹${nextBid} Cr for ${currentPlayer.name}!`;
  room.commentary.unshift(comment);
  if (room.commentary.length > 6) room.commentary.pop();

  io.to(roomCode).emit("auction:bid_updated", {
    bid: room.currentBid,
    bidder: room.currentBidder,
    bidderName: room.currentBidderName,
    timer: nextTimer,
    commentary: room.commentary,
    passedTeams: room.passedTeams,
  });

  startRoomCountdown(roomCode, nextTimer, false);
}

function updateHighlights(room, player, price, winnerTeam, bidCount) {
  if (
    !room.highlights.topBuy ||
    price > room.highlights.topBuy.price
  ) {
    room.highlights.topBuy = {
      playerName: player.name,
      team: winnerTeam,
      price,
      rating: player.rating,
    };
  }

  const valueScore = +(player.rating / Math.max(price, 0.2)).toFixed(2);
  if (
    !room.highlights.bestBargain ||
    valueScore > room.highlights.bestBargain.valueScore
  ) {
    room.highlights.bestBargain = {
      playerName: player.name,
      team: winnerTeam,
      price,
      rating: player.rating,
      valueScore,
    };
  }

  if (
    !room.highlights.longestWar ||
    bidCount > room.highlights.longestWar.bidCount
  ) {
    room.highlights.longestWar = {
      playerName: player.name,
      team: winnerTeam,
      price,
      bidCount,
    };
  }
}

function finalizeSaleAndAdvance(roomCode, { soldToTeam, soldToName, finalPrice, viaRtm = false }) {
  const room = rooms[roomCode];
  if (!room) return;

  const currentPlayer = room.playerPool[room.currentIndex];
  if (!currentPlayer) return;

  if (room.rtmInterval) {
    clearInterval(room.rtmInterval);
    room.rtmInterval = null;
  }
  room.rtmState = null;
  room.status = "sold_overlay";
  room.paused = false;

  if (soldToTeam) {
    const winningTeam = room.teams.find((t) => t.name === soldToTeam);
    if (winningTeam) {
      winningTeam.purse = +(winningTeam.purse - finalPrice).toFixed(2);
      winningTeam.squad.push({ ...currentPlayer, price: finalPrice, viaRtm });
      if (viaRtm) {
        winningTeam.rtmLeft = Math.max(0, (winningTeam.rtmLeft ?? 3) - 1);
        room.rtmHistory.push({
          playerName: currentPlayer.name,
          team: winningTeam.name,
          price: finalPrice,
        });
      }
    }

    updateHighlights(room, currentPlayer, finalPrice, soldToTeam, room.currentBidCount);

    const anthems = teamSoldAnthems[soldToTeam] || [`joins ${soldToTeam}!`];
    const chosenAnthem = anthems[Math.floor(Math.random() * anthems.length)];
    const soldComment = viaRtm
      ? `RTM MATCHED! ${currentPlayer.name} returns to ${soldToTeam} for ₹${finalPrice} Cr.`
      : `SOLD! ${currentPlayer.name} ${chosenAnthem} (₹${finalPrice} Cr)`;
    room.commentary.unshift(soldComment);
    if (room.commentary.length > 6) room.commentary.pop();

    io.to(roomCode).emit("auction:player_sold", {
      player: currentPlayer,
      price: finalPrice,
      winnerTeam: soldToTeam,
      winnerName: soldToName || soldToTeam,
      viaRtm,
      teams: room.teams,
      commentary: room.commentary,
      highlights: room.highlights,
    });
  } else {
    if (!room.unsoldPlayers.some((u) => u.name === currentPlayer.name)) {
      room.unsoldPlayers.push(currentPlayer);
    }
    const unsoldComment = `UNSOLD! ${currentPlayer.name} returns to the pool with no bids.`;
    room.commentary.unshift(unsoldComment);
    if (room.commentary.length > 6) room.commentary.pop();

    io.to(roomCode).emit("auction:player_unsold", {
      player: currentPlayer,
      base: currentPlayer.base,
      unsoldPlayers: room.unsoldPlayers,
      commentary: room.commentary,
    });
  }

  // 2.8s sold/unsold overlay pause, then advance
  room.advanceTimeout = setTimeout(() => {
    const currentRoom = rooms[roomCode];
    if (!currentRoom) return;

    const nextIndex = currentRoom.currentIndex + 1;
    if (nextIndex >= currentRoom.playerPool.length) {
      currentRoom.status = "auction_ended";
      io.to(roomCode).emit("auction:completed", {
        teams: currentRoom.teams,
        unsoldPlayers: currentRoom.unsoldPlayers,
        highlights: currentRoom.highlights,
        isAcceleratedRound: currentRoom.isAcceleratedRound,
        rtmHistory: currentRoom.rtmHistory,
        trades: currentRoom.trades,
      });
      return;
    }

    const prevPlayer = currentRoom.playerPool[currentRoom.currentIndex];
    const nextPlayer = currentRoom.playerPool[nextIndex];

    currentRoom.currentIndex = nextIndex;
    currentRoom.currentBid = nextPlayer.base;
    currentRoom.currentBidder = null;
    currentRoom.currentBidderName = null;
    currentRoom.hasBid = false;
    currentRoom.passedTeams = [];
    currentRoom.currentBidCount = 0;

    const prevSetLabel = prevPlayer.set || prevPlayer.role;
    const nextSetLabel = nextPlayer.set || nextPlayer.role;

    if (nextSetLabel !== prevSetLabel) {
      currentRoom.status = "set_intro";
      io.to(roomCode).emit("auction:set_intro", {
        nextSet: nextSetLabel,
      });

      currentRoom.advanceTimeout = setTimeout(() => {
        const activeRoom = rooms[roomCode];
        if (!activeRoom) return;
        activeRoom.status = "in_auction";
        io.to(roomCode).emit("auction:next_player", {
          currentIndex: activeRoom.currentIndex,
          player: nextPlayer,
          bid: nextPlayer.base,
          teams: activeRoom.teams,
          passedTeams: activeRoom.passedTeams,
        });
        startRoomCountdown(roomCode);
      }, 3200);
    } else {
      currentRoom.status = "in_auction";
      io.to(roomCode).emit("auction:next_player", {
        currentIndex: currentRoom.currentIndex,
        player: nextPlayer,
        bid: nextPlayer.base,
        teams: currentRoom.teams,
        passedTeams: currentRoom.passedTeams,
      });
      startRoomCountdown(roomCode);
    }
  }, 2800);
}

function startRtmCountdown(roomCode, seconds, onExpire) {
  const room = rooms[roomCode];
  if (!room) return;
  if (room.rtmInterval) {
    clearInterval(room.rtmInterval);
    room.rtmInterval = null;
  }
  let left = seconds;
  if (room.rtmState) room.rtmState.timer = left;
  io.to(roomCode).emit("auction:rtm_state", room.rtmState);

  room.rtmInterval = setInterval(() => {
    const r = rooms[roomCode];
    if (!r || !r.rtmState) {
      clearInterval(r?.rtmInterval);
      if (r) r.rtmInterval = null;
      return;
    }
    left -= 1;
    r.rtmState.timer = Math.max(0, left);
    io.to(roomCode).emit("auction:rtm_state", r.rtmState);
    if (left <= 0) {
      clearInterval(r.rtmInterval);
      r.rtmInterval = null;
      onExpire();
    }
  }, 1000);
}

function resolveCurrentPlayer(roomCode) {
  const room = rooms[roomCode];
  if (!room || room.status !== "in_auction") return;

  const currentPlayer = room.playerPool[room.currentIndex];
  if (!currentPlayer) return;

  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }

  // Check if another human team claimed this player for RTM and can afford/fit them
  if (room.hasBid && room.currentBidder) {
    const rtmTeamName = room.claims?.[currentPlayer.name];
    const rtmTeam = rtmTeamName
      ? room.teams.find((t) => t.name === rtmTeamName)
      : null;

    if (
      rtmTeam &&
      rtmTeam.isHuman &&
      rtmTeam.name !== room.currentBidder &&
      (rtmTeam.rtmLeft ?? 0) > 0 &&
      canTeamAddPlayer(rtmTeam, currentPlayer) &&
      getMaxSafeBid(rtmTeam) >= room.currentBid
    ) {
      room.status = "rtm_pending";
      room.rtmState = {
        stage: "rtm_decision",
        player: currentPlayer,
        rtmTeam: rtmTeam.name,
        winnerTeam: room.currentBidder,
        winnerName: room.currentBidderName,
        basePrice: room.currentBid,
        hikePrice: null,
        timer: 8,
      };
      room.commentary.unshift(
        `RTM WINDOW! ${rtmTeam.name} has an RTM option for ${currentPlayer.name} at ₹${room.currentBid} Cr.`
      );
      if (room.commentary.length > 6) room.commentary.pop();

      startRtmCountdown(roomCode, 8, () => {
        finalizeSaleAndAdvance(roomCode, {
          soldToTeam: room.currentBidder,
          soldToName: room.currentBidderName,
          finalPrice: room.currentBid,
          viaRtm: false,
        });
      });
      return;
    }
  }

  finalizeSaleAndAdvance(roomCode, {
    soldToTeam: room.hasBid ? room.currentBidder : null,
    soldToName: room.currentBidderName,
    finalPrice: room.currentBid,
    viaRtm: false,
  });
}

io.on("connection", (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  // CREATE ROOM
  socket.on(
    "room:create",
    (
      {
        hostName,
        teamCode,
        aiEnabled = false,
        timerSeconds = 10,
        purse = 120,
        poolMode = "mega",
        includeLegends = true,
        clientId,
      },
      callback
    ) => {
      let roomCode = generateRoomCode();
      while (rooms[roomCode]) {
        roomCode = generateRoomCode();
      }
      const cleanHostName = (hostName || "").trim().slice(0, 32) || "Host";
      const safeTeamCode = (teamCode || "").toUpperCase().trim();
      const teamData = teamsUI.find((t) => t.code === safeTeamCode) || teamsUI[0];
      const safePurse = [60, 80, 100, 120].includes(Number(purse))
        ? Number(purse)
        : 120;
      const safeTimer = [6, 10, 15].includes(Number(timerSeconds))
        ? Number(timerSeconds)
        : 10;
      const safePool = poolMode === "mini" ? "mini" : "mega";

      const initialTeams = teamsUI.map((t) => ({
        name: t.name,
        code: t.code,
        color: t.color,
        bg: t.bg,
        purse: safePurse,
        squad: [],
        rtmLeft: 3,
        claimedPlayers: [],
        playingXI: null,
        isHuman: t.code === teamData.code,
        ownerName: t.code === teamData.code ? cleanHostName : undefined,
        socketId: t.code === teamData.code ? socket.id : undefined,
      }));

      const hostClientId = clientId || socket.id;

      const newRoom = {
        code: roomCode,
        hostId: socket.id,
        hostClientId,
        hostName: cleanHostName,
        status: "lobby",
        paused: false,
        settings: {
          aiEnabled: !!aiEnabled,
          timerSeconds: safeTimer,
          purse: safePurse,
          poolMode: safePool,
          includeLegends: !!includeLegends,
        },
        players: [
          {
            socketId: socket.id,
            clientId: hostClientId,
            playerName: cleanHostName,
            teamCode: teamData.code,
            teamName: teamData.name,
            isHost: true,
            connected: true,
          },
        ],
        spectators: [],
        teams: initialTeams,
        playerPool: [],
        currentIndex: 0,
        currentBid: 2,
        currentBidder: null,
        currentBidderName: null,
        timer: safeTimer,
        timerInterval: null,
        advanceTimeout: null,
        cleanupTimeout: null,
        hasBid: false,
        passedTeams: [],
        currentBidCount: 0,
        unsoldPlayers: [],
        isAcceleratedRound: false,
        highlights: {
          topBuy: null,
          bestBargain: null,
          longestWar: null,
        },
        claims: {},
        claimTimer: 0,
        claimInterval: null,
        rtmState: null,
        rtmInterval: null,
        rtmHistory: [],
        trades: [],
        tradeTimer: 0,
        tradeInterval: null,
        commentary: [
          `Room created by ${cleanHostName} (${teamData.code}) · ${
            aiEnabled ? "AI Fill ON" : "Humans Only"
          } · ₹${safePurse} Cr`,
        ],
        chatMessages: [],
      };

      rooms[roomCode] = newRoom;
      socket.join(roomCode);
      socket.roomCode = roomCode;
      socket.clientId = hostClientId;

      console.log(
        `[Room Created] ${roomCode} | Host: ${hostName} (${teamData.code}) | AI: ${!!aiEnabled}`
      );

      callback({
        success: true,
        roomCode,
        room: getPublicRoomPayload(newRoom),
      });
    }
  );

  // SWITCH TEAM IN LOBBY
  socket.on("room:switch_team", ({ roomCode, teamCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const nextCode = (teamCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "lobby") {
      return callback?.({ success: false, error: "Can only switch teams in the lobby." });
    }

    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      (socket.clientId
        ? room.players.find((p) => p.clientId === socket.clientId)
        : null);
    if (!player) {
      return callback?.({ success: false, error: "Player not found in lobby." });
    }

    if (player.teamCode === nextCode) {
      return callback?.({ success: true, room: getPublicRoomPayload(room), teamCode: nextCode });
    }

    const taken = room.players.some((p) => p.teamCode === nextCode);
    if (taken) {
      return callback?.({ success: false, error: "That franchise is already taken." });
    }

    const newTeam = teamsUI.find((t) => t.code === nextCode);
    if (!newTeam) return callback?.({ success: false, error: "Invalid team." });

    const oldCode = player.teamCode;
    player.teamCode = newTeam.code;
    player.teamName = newTeam.name;
    player.socketId = socket.id;

    room.teams = room.teams.map((t) => {
      if (t.code === oldCode) {
        return { ...t, isHuman: false, ownerName: undefined, socketId: undefined };
      }
      if (t.code === newTeam.code) {
        return { ...t, isHuman: true, ownerName: player.playerName, socketId: socket.id };
      }
      return t;
    });

    io.to(code).emit("room:updated", getPublicRoomPayload(room));
    callback?.({ success: true, room: getPublicRoomPayload(room), teamCode: newTeam.code });
  });

  // LEAVE LOBBY CLEANLY (frees franchise seat if modal is closed)
  socket.on("room:leave", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room) return callback?.({ success: true });

    socket.leave(code);
    if (socket.roomCode === code) socket.roomCode = null;

    const specIdx = room.spectators.findIndex((s) => s.socketId === socket.id);
    if (specIdx !== -1) {
      room.spectators.splice(specIdx, 1);
      io.to(code).emit("room:updated", getPublicRoomPayload(room));
      return callback?.({ success: true });
    }

    if (room.status === "lobby") {
      const idx = room.players.findIndex((p) => p.socketId === socket.id);
      if (idx !== -1) {
        const leaving = room.players[idx];
        room.players.splice(idx, 1);
        room.teams = room.teams.map((t) =>
          t.code === leaving.teamCode
            ? { ...t, isHuman: false, ownerName: undefined, socketId: undefined }
            : t
        );
        if (room.hostId === socket.id && room.players.length > 0) {
          room.hostId = room.players[0].socketId;
          room.hostClientId = room.players[0].clientId;
          room.players[0].isHost = true;
        }
        io.to(code).emit("room:updated", getPublicRoomPayload(room));
        if (room.players.length === 0) {
          clearRoomTimers(room);
          delete rooms[code];
          console.log(`[Room Deleted] Empty lobby ${code}`);
        }
      }
    }
    callback?.({ success: true });
  });

  // UPDATE LOBBY SETTINGS (Host only)
  socket.on("room:update_settings", ({ roomCode, settings }, callback) => {
    const code = (roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "lobby") {
      return callback?.({ success: false, error: "Room not in lobby." });
    }
    if (room.hostId !== socket.id) {
      return callback?.({ success: false, error: "Only host can change settings." });
    }

    if (typeof settings?.aiEnabled === "boolean") {
      room.settings.aiEnabled = settings.aiEnabled;
    }
    if ([6, 10, 15].includes(Number(settings?.timerSeconds))) {
      room.settings.timerSeconds = Number(settings.timerSeconds);
      room.timer = room.settings.timerSeconds;
    }
    if ([60, 80, 100, 120].includes(Number(settings?.purse))) {
      room.settings.purse = Number(settings.purse);
      room.teams = room.teams.map((t) => ({ ...t, purse: room.settings.purse }));
    }
    if (settings?.poolMode === "mini" || settings?.poolMode === "mega") {
      room.settings.poolMode = settings.poolMode;
    }
    if (typeof settings?.includeLegends === "boolean") {
      room.settings.includeLegends = settings.includeLegends;
    }

    io.to(code).emit("room:updated", getPublicRoomPayload(room));
    callback?.({ success: true, room: getPublicRoomPayload(room) });
  });

  // JOIN ROOM
  socket.on(
    "room:join",
    ({ roomCode, playerName, teamCode, asSpectator = false, clientId }, callback) => {
      const code = (roomCode || "").toUpperCase().trim();
      const room = rooms[code];

      if (!room) {
        return callback({
          success: false,
          error: "Room not found. Check the 6-digit code.",
        });
      }

      const safeClientId = clientId || socket.id;
      const safeTeamCode = (teamCode || "").toUpperCase().trim();
      const cleanName = (playerName || "").trim().slice(0, 32);

      // Only rejoin an existing seat by matching clientId (never hijack another player's disconnected team)
      const existingPlayer = safeClientId
        ? room.players.find((p) => p.clientId === safeClientId)
        : null;

      if (existingPlayer && !asSpectator) {
        existingPlayer.socketId = socket.id;
        existingPlayer.connected = true;
        if (existingPlayer.isHost || room.hostClientId === safeClientId) {
          room.hostId = socket.id;
          existingPlayer.isHost = true;
        }
        room.teams = room.teams.map((t) =>
          t.code === existingPlayer.teamCode ? { ...t, socketId: socket.id } : t
        );
        socket.join(code);
        socket.roomCode = code;
        socket.clientId = existingPlayer.clientId;
        if (room.cleanupTimeout) {
          clearTimeout(room.cleanupTimeout);
          room.cleanupTimeout = null;
        }

        io.to(code).emit("room:updated", getPublicRoomPayload(room));
        return callback({
          success: true,
          rejoined: true,
          room: getPublicRoomPayload(room),
          player: existingPlayer,
          liveState:
            room.status !== "lobby"
              ? {
                  status: room.status,
                  paused: room.paused,
                  playerPool: room.playerPool,
                  currentIndex: room.currentIndex,
                  player: room.playerPool[room.currentIndex],
                  bid: room.currentBid,
                  currentBidder: room.currentBidder,
                  timer: room.timer,
                  hasBid: room.hasBid,
                  teams: room.teams,
                  unsoldPlayers: room.unsoldPlayers,
                  passedTeams: room.passedTeams,
                  commentary: room.commentary,
                  chatMessages: room.chatMessages,
                  highlights: room.highlights,
                  isAcceleratedRound: room.isAcceleratedRound,
                  claims: room.claims,
                  claimTimer: room.claimTimer,
                  rtmState: room.rtmState,
                  trades: room.trades,
                  tradeTimer: room.tradeTimer,
                  rtmHistory: room.rtmHistory,
                }
              : null,
        });
      }

      // Join as spectator anytime (lobby or mid-auction)
      if (asSpectator) {
        const existingSpec = room.spectators.find((s) => s.clientId === safeClientId);
        if (existingSpec) {
          existingSpec.socketId = socket.id;
          if (cleanName) existingSpec.playerName = cleanName;
        } else {
          room.spectators.push({
            socketId: socket.id,
            clientId: safeClientId,
            playerName: cleanName || `Spectator ${room.spectators.length + 1}`,
          });
        }
        socket.join(code);
        socket.roomCode = code;
        socket.clientId = safeClientId;

        io.to(code).emit("room:updated", getPublicRoomPayload(room));
        return callback({
          success: true,
          isSpectator: true,
          room: getPublicRoomPayload(room),
          liveState:
            room.status !== "lobby"
              ? {
                  status: room.status,
                  paused: room.paused,
                  playerPool: room.playerPool,
                  currentIndex: room.currentIndex,
                  player: room.playerPool[room.currentIndex],
                  bid: room.currentBid,
                  currentBidder: room.currentBidder,
                  timer: room.timer,
                  hasBid: room.hasBid,
                  teams: room.teams,
                  unsoldPlayers: room.unsoldPlayers,
                  passedTeams: room.passedTeams,
                  commentary: room.commentary,
                  chatMessages: room.chatMessages,
                  highlights: room.highlights,
                  isAcceleratedRound: room.isAcceleratedRound,
                  claims: room.claims,
                  claimTimer: room.claimTimer,
                  rtmState: room.rtmState,
                  trades: room.trades,
                  tradeTimer: room.tradeTimer,
                  rtmHistory: room.rtmHistory,
                }
              : null,
        });
      }

      if (room.status !== "lobby") {
        return callback({
          success: false,
          error:
            "Auction is already in progress. Join as Spectator instead!",
        });
      }

      const teamData = teamsUI.find((t) => t.code === safeTeamCode);
      if (!teamData) {
        return callback({
          success: false,
          error: "Please select a valid IPL franchise.",
        });
      }

      const teamTaken = room.players.some((p) => p.teamCode === teamData.code);
      if (teamTaken) {
        return callback({
          success: false,
          error: "That IPL team is already picked by another friend.",
        });
      }

      const newPlayer = {
        socketId: socket.id,
        clientId: safeClientId,
        playerName: cleanName || `Player ${room.players.length + 1}`,
        teamCode: teamData.code,
        teamName: teamData.name,
        isHost: false,
        connected: true,
      };

      room.players.push(newPlayer);

      room.teams = room.teams.map((t) => {
        if (t.code === teamData.code) {
          return {
            ...t,
            isHuman: true,
            ownerName: newPlayer.playerName,
            socketId: socket.id,
          };
        }
        return t;
      });

      socket.join(code);
      socket.roomCode = code;
      socket.clientId = safeClientId;

      const joinComment = `${newPlayer.playerName} joined as ${newPlayer.teamName}.`;
      room.commentary.unshift(joinComment);
      if (room.commentary.length > 6) room.commentary.pop();

      io.to(code).emit("room:updated", getPublicRoomPayload(room));

      console.log(
        `[Room Joined] ${code} | Player: ${newPlayer.playerName} (${newPlayer.teamCode})`
      );

      callback({
        success: true,
        room: getPublicRoomPayload(room),
        player: newPlayer,
      });
    }
  );

  // REJOIN ACTIVE ROOM AFTER PAGE REFRESH
  socket.on("room:rejoin", ({ roomCode, clientId }, callback) => {
    const code = (roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || !clientId) {
      return callback?.({ success: false, error: "Room expired." });
    }

    const existing = room.players.find((p) => p.clientId === clientId);
    const spectator = room.spectators.find((s) => s.clientId === clientId);

    if (!existing && !spectator) {
      return callback?.({ success: false, error: "Session not found in room." });
    }

    if (existing) {
      existing.socketId = socket.id;
      existing.connected = true;
      if (existing.isHost || room.hostClientId === clientId) {
        room.hostId = socket.id;
        existing.isHost = true;
      }
      room.teams = room.teams.map((t) =>
        t.code === existing.teamCode ? { ...t, socketId: socket.id } : t
      );
    } else if (spectator) {
      spectator.socketId = socket.id;
    }

    if (room.cleanupTimeout) {
      clearTimeout(room.cleanupTimeout);
      room.cleanupTimeout = null;
    }

    socket.join(code);
    socket.roomCode = code;
    socket.clientId = clientId;

    io.to(code).emit("room:updated", getPublicRoomPayload(room));

    callback?.({
      success: true,
      isSpectator: !!spectator && !existing,
      player: existing || spectator,
      room: getPublicRoomPayload(room),
      liveState: {
        status: room.status,
        paused: room.paused,
        playerPool: room.playerPool,
        currentIndex: room.currentIndex,
        player: room.playerPool[room.currentIndex],
        bid: room.currentBid,
        currentBidder: room.currentBidder,
        timer: room.timer,
        hasBid: room.hasBid,
        teams: room.teams,
        unsoldPlayers: room.unsoldPlayers,
        passedTeams: room.passedTeams,
        commentary: room.commentary,
        chatMessages: room.chatMessages,
        highlights: room.highlights,
        isAcceleratedRound: room.isAcceleratedRound,
      },
    });
  });

  // START AUCTION (Host only) -> Enters 5-Player Claim Phase first
  function beginLiveBidding(code) {
    const room = rooms[code];
    if (!room) return;
    if (room.claimInterval) {
      clearInterval(room.claimInterval);
      room.claimInterval = null;
    }

    room.currentIndex = 0;
    const firstPlayer = room.playerPool[0];
    room.currentBid = firstPlayer.base;
    room.currentBidder = null;
    room.currentBidderName = null;
    room.hasBid = false;
    room.passedTeams = [];
    room.currentBidCount = 0;
    room.paused = false;
    room.isAcceleratedRound = false;
    room.status = "in_auction";
    room.timer = room.settings.timerSeconds;

    room.commentary = [
      `Auction underway! First up (${firstPlayer.set || firstPlayer.role}): ${firstPlayer.name} (Base ₹${firstPlayer.base} Cr)`,
    ];

    io.to(code).emit("auction:started", {
      roomCode: code,
      hostId: room.hostId,
      hostClientId: room.hostClientId,
      settings: room.settings,
      playerPool: room.playerPool,
      currentIndex: 0,
      player: firstPlayer,
      bid: firstPlayer.base,
      teams: room.teams,
      claims: room.claims,
      commentary: room.commentary,
      passedTeams: [],
    });

    startRoomCountdown(code);
  }

  socket.on("auction:start", ({ roomCode }, callback) => {
    const code = (roomCode || "").toUpperCase().trim();
    const room = rooms[code];

    if (!room) return callback?.({ success: false, error: "Room not found" });
    if (room.status !== "lobby") {
      return callback?.({ success: false, error: "Auction already started." });
    }
    if (room.hostId !== socket.id) {
      return callback?.({
        success: false,
        error: "Only the room host can start the auction.",
      });
    }

    if (!room.settings.aiEnabled && room.players.length < 2) {
      return callback?.({
        success: false,
        error: "Need at least 2 friends (or enable AI Fill) to start!",
      });
    }

    clearRoomTimers(room);

    // If AI is OFF, remove unclaimed AI teams completely so no ghost teams remain
    if (!room.settings.aiEnabled) {
      room.teams = room.teams.filter((t) => t.isHuman);
    }

    room.playerPool = buildOrderedPool({
      poolMode: room.settings.poolMode,
      includeLegends: room.settings.includeLegends,
    });
    room.claims = {};
    room.teams = room.teams.map((t) => ({ ...t, rtmLeft: 3, claimedPlayers: [] }));
    room.status = "claiming";
    room.claimTimer = 60;

    io.to(code).emit("auction:claim_started", {
      roomCode: code,
      hostId: room.hostId,
      hostClientId: room.hostClientId,
      settings: room.settings,
      playerPool: room.playerPool,
      teams: room.teams,
      claims: room.claims,
      claimTimer: room.claimTimer,
    });

    room.claimInterval = setInterval(() => {
      const r = rooms[code];
      if (!r || r.status !== "claiming") {
        clearInterval(r?.claimInterval);
        if (r) r.claimInterval = null;
        return;
      }
      r.claimTimer -= 1;
      io.to(code).emit("auction:claim_tick", { claimTimer: Math.max(0, r.claimTimer) });
      if (r.claimTimer <= 0) {
        beginLiveBidding(code);
      }
    }, 1000);

    callback?.({ success: true });
  });

  // CLAIM / UNCLAIM PLAYER FOR 5-PLAYER RTM POOL (max 5, max 2 Marquee, max 2 Overseas)
  socket.on("claim:toggle", ({ roomCode, playerName }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "claiming") {
      return callback?.({ success: false, error: "Claim phase is not active." });
    }
    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      (socket.clientId ? room.players.find((p) => p.clientId === socket.clientId) : null);
    if (!player) return callback?.({ success: false, error: "Spectators cannot claim." });

    const team = room.teams.find((t) => t.name === player.teamName);
    if (!team) return callback?.({ success: false, error: "Team not found." });

    const poolPlayer = room.playerPool.find((p) => p.name === playerName);
    if (!poolPlayer) return callback?.({ success: false, error: "Player not in pool." });

    const currentOwner = room.claims[playerName];
    if (currentOwner && currentOwner !== team.name) {
      return callback?.({ success: false, error: `Already claimed by ${currentOwner}.` });
    }

    if (currentOwner === team.name) {
      delete room.claims[playerName];
      team.claimedPlayers = (team.claimedPlayers || []).filter((n) => n !== playerName);
    } else {
      const currentClaims = (team.claimedPlayers || [])
        .map((n) => room.playerPool.find((p) => p.name === n))
        .filter(Boolean);
      if (currentClaims.length >= 5) {
        return callback?.({ success: false, error: "Max 5 RTM claims per team." });
      }
      const marqueeCount = currentClaims.filter((p) =>
        (p.set || "").startsWith("Marquee")
      ).length;
      if ((poolPlayer.set || "").startsWith("Marquee") && marqueeCount >= 2) {
        return callback?.({ success: false, error: "Max 2 Marquee players per 5 claims." });
      }
      const overseasCount = currentClaims.filter((p) => p.overseas).length;
      if (poolPlayer.overseas && overseasCount >= 2) {
        return callback?.({ success: false, error: "Max 2 Overseas players per 5 claims." });
      }
      room.claims[playerName] = team.name;
      team.claimedPlayers = [...(team.claimedPlayers || []), playerName];
    }

    io.to(code).emit("auction:claims_updated", {
      claims: room.claims,
      teams: room.teams,
    });
    callback?.({ success: true });
  });

  // HOST: START LIVE BIDDING IMMEDIATELY FROM CLAIM PHASE
  socket.on("claim:finish", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "claiming") return callback?.({ success: false });
    if (room.hostId !== socket.id) {
      return callback?.({ success: false, error: "Host only." });
    }
    beginLiveBidding(code);
    callback?.({ success: true });
  });

  // RTM DECISION & IPL-2025 COUNTER-HIKE TWIST
  socket.on("rtm:respond", ({ roomCode, useRtm }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "rtm_pending" || !room.rtmState) {
      return callback?.({ success: false });
    }
    if (room.rtmState.stage !== "rtm_decision") return callback?.({ success: false });

    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      (socket.clientId ? room.players.find((p) => p.clientId === socket.clientId) : null);
    if (!player || player.teamName !== room.rtmState.rtmTeam) {
      return callback?.({ success: false, error: "Not your RTM." });
    }

    if (!useRtm) {
      finalizeSaleAndAdvance(code, {
        soldToTeam: room.rtmState.winnerTeam,
        soldToName: room.rtmState.winnerName,
        finalPrice: room.rtmState.basePrice,
        viaRtm: false,
      });
      return callback?.({ success: true });
    }

    // IPL-2025 Twist: Original winning bidder gets 1 final hike chance
    const winnerTeamObj = room.teams.find((t) => t.name === room.rtmState.winnerTeam);
    const minHike = +(
      room.rtmState.basePrice + getNextIncrement(room.rtmState.basePrice)
    ).toFixed(2);
    const canWinnerHike =
      winnerTeamObj &&
      winnerTeamObj.isHuman &&
      getMaxSafeBid(winnerTeamObj) >= minHike;

    if (!canWinnerHike) {
      finalizeSaleAndAdvance(code, {
        soldToTeam: room.rtmState.rtmTeam,
        soldToName: player.playerName,
        finalPrice: room.rtmState.basePrice,
        viaRtm: true,
      });
      return callback?.({ success: true });
    }

    room.rtmState.stage = "winner_hike";
    room.commentary.unshift(
      `${room.rtmState.rtmTeam} triggered RTM! ${room.rtmState.winnerTeam} has 1 final hike chance.`
    );
    if (room.commentary.length > 6) room.commentary.pop();

    startRtmCountdown(code, 8, () => {
      finalizeSaleAndAdvance(code, {
        soldToTeam: room.rtmState.rtmTeam,
        soldToName: player.playerName,
        finalPrice: room.rtmState.basePrice,
        viaRtm: true,
      });
    });
    callback?.({ success: true });
  });

  socket.on("rtm:hike", ({ roomCode, hikeAmount }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "rtm_pending" || !room.rtmState) {
      return callback?.({ success: false });
    }
    if (room.rtmState.stage !== "winner_hike") return callback?.({ success: false });

    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      (socket.clientId ? room.players.find((p) => p.clientId === socket.clientId) : null);
    if (!player || player.teamName !== room.rtmState.winnerTeam) {
      return callback?.({ success: false, error: "Only the winning bidder can hike." });
    }

    if (hikeAmount === null || hikeAmount === undefined) {
      finalizeSaleAndAdvance(code, {
        soldToTeam: room.rtmState.rtmTeam,
        soldToName: room.rtmState.rtmTeam,
        finalPrice: room.rtmState.basePrice,
        viaRtm: true,
      });
      return callback?.({ success: true });
    }

    const hiked = +Number(hikeAmount).toFixed(2);
    const minHike = +(
      room.rtmState.basePrice + getNextIncrement(room.rtmState.basePrice)
    ).toFixed(2);
    const winnerTeamObj = room.teams.find((t) => t.name === room.rtmState.winnerTeam);
    if (!winnerTeamObj || hiked < minHike || hiked > getMaxSafeBid(winnerTeamObj)) {
      return callback?.({
        success: false,
        error: `Hike must be between ₹${minHike} Cr and ₹${getMaxSafeBid(winnerTeamObj)} Cr.`,
      });
    }

    const rtmTeamObj = room.teams.find((t) => t.name === room.rtmState.rtmTeam);
    if (!rtmTeamObj || getMaxSafeBid(rtmTeamObj) < hiked) {
      finalizeSaleAndAdvance(code, {
        soldToTeam: room.rtmState.winnerTeam,
        soldToName: room.rtmState.winnerName,
        finalPrice: hiked,
        viaRtm: false,
      });
      return callback?.({ success: true });
    }

    room.rtmState.hikePrice = hiked;
    room.rtmState.stage = "rtm_match";
    room.commentary.unshift(
      `${room.rtmState.winnerTeam} hiked the price to ₹${hiked} Cr! ${room.rtmState.rtmTeam} to match or pass.`
    );
    if (room.commentary.length > 6) room.commentary.pop();

    startRtmCountdown(code, 8, () => {
      finalizeSaleAndAdvance(code, {
        soldToTeam: room.rtmState.winnerTeam,
        soldToName: room.rtmState.winnerName,
        finalPrice: hiked,
        viaRtm: false,
      });
    });
    callback?.({ success: true });
  });

  socket.on("rtm:match", ({ roomCode, match }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "rtm_pending" || !room.rtmState) {
      return callback?.({ success: false });
    }
    if (room.rtmState.stage !== "rtm_match") return callback?.({ success: false });

    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      (socket.clientId ? room.players.find((p) => p.clientId === socket.clientId) : null);
    if (!player || player.teamName !== room.rtmState.rtmTeam) {
      return callback?.({ success: false, error: "Only the RTM team can match." });
    }

    const finalPrice = room.rtmState.hikePrice ?? room.rtmState.basePrice;
    if (match) {
      finalizeSaleAndAdvance(code, {
        soldToTeam: room.rtmState.rtmTeam,
        soldToName: player.playerName,
        finalPrice,
        viaRtm: true,
      });
    } else {
      finalizeSaleAndAdvance(code, {
        soldToTeam: room.rtmState.winnerTeam,
        soldToName: room.rtmState.winnerName,
        finalPrice,
        viaRtm: false,
      });
    }
    callback?.({ success: true });
  });

  // 5-MINUTE POST-AUCTION TRADE WINDOW
  socket.on("trade:start_window", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.hostId !== socket.id) {
      return callback?.({ success: false, error: "Host only." });
    }
    if (room.tradeInterval) {
      clearInterval(room.tradeInterval);
      room.tradeInterval = null;
    }
    room.status = "trading";
    room.tradeTimer = 300;
    io.to(code).emit("trade:window_started", {
      tradeTimer: room.tradeTimer,
      trades: room.trades,
      teams: room.teams,
    });

    room.tradeInterval = setInterval(() => {
      const r = rooms[code];
      if (!r || r.status !== "trading") {
        clearInterval(r?.tradeInterval);
        if (r) r.tradeInterval = null;
        return;
      }
      r.tradeTimer -= 1;
      io.to(code).emit("trade:tick", { tradeTimer: Math.max(0, r.tradeTimer) });
      if (r.tradeTimer <= 0) {
        clearInterval(r.tradeInterval);
        r.tradeInterval = null;
        r.status = "playing_xi";
        io.to(code).emit("trade:window_ended", { teams: r.teams, trades: r.trades });
      }
    }, 1000);
    callback?.({ success: true });
  });

  socket.on("trade:extend", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "trading" || room.hostId !== socket.id) {
      return callback?.({ success: false });
    }
    room.tradeTimer += 120;
    io.to(code).emit("trade:tick", { tradeTimer: room.tradeTimer });
    callback?.({ success: true });
  });

  socket.on("trade:finish_window", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "trading" || room.hostId !== socket.id) {
      return callback?.({ success: false });
    }
    if (room.tradeInterval) {
      clearInterval(room.tradeInterval);
      room.tradeInterval = null;
    }
    room.status = "playing_xi";
    io.to(code).emit("trade:window_ended", { teams: room.teams, trades: room.trades });
    callback?.({ success: true });
  });

  function validateTrade(room, fromTeamName, toTeamName, givePlayers, getPlayers, giveCash, getCash) {
    const fromTeam = room.teams.find((t) => t.name === fromTeamName);
    const toTeam = room.teams.find((t) => t.name === toTeamName);
    if (!fromTeam || !toTeam || fromTeam.name === toTeam.name) {
      return "Invalid trade teams.";
    }
    if (givePlayers.length === 0 && getPlayers.length === 0) {
      return "Select at least one player to trade.";
    }
    const gCash = Math.max(0, +Number(giveCash || 0).toFixed(2));
    const rCash = Math.max(0, +Number(getCash || 0).toFixed(2));

    const fromOwnsAll = givePlayers.every((n) => fromTeam.squad.some((p) => p.name === n));
    const toOwnsAll = getPlayers.every((n) => toTeam.squad.some((p) => p.name === n));
    if (!fromOwnsAll || !toOwnsAll) {
      return "One or more players are no longer on those squads.";
    }

    const fromNewPurse = +(fromTeam.purse - gCash + rCash).toFixed(2);
    const toNewPurse = +(toTeam.purse - rCash + gCash).toFixed(2);
    if (fromNewPurse < 0 || toNewPurse < 0) {
      return "Insufficient purse for cash adjustment.";
    }

    const fromNextSquad = [
      ...fromTeam.squad.filter((p) => !givePlayers.includes(p.name)),
      ...toTeam.squad.filter((p) => getPlayers.includes(p.name)),
    ];
    const toNextSquad = [
      ...toTeam.squad.filter((p) => !getPlayers.includes(p.name)),
      ...fromTeam.squad.filter((p) => givePlayers.includes(p.name)),
    ];

    if (fromNextSquad.length > 15 || toNextSquad.length > 15) {
      return "Trade exceeds 15-player squad cap.";
    }
    if (
      fromNextSquad.filter((p) => p.overseas).length > 4 ||
      toNextSquad.filter((p) => p.overseas).length > 4
    ) {
      return "Trade exceeds 4 overseas limit.";
    }
    return null;
  }

  socket.on(
    "trade:propose",
    ({ roomCode, toTeamName, givePlayers = [], getPlayers = [], giveCash = 0, getCash = 0, note = "" }, callback) => {
      const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
      const room = rooms[code];
      if (!room || room.status !== "trading") {
        return callback?.({ success: false, error: "Trade window is closed." });
      }
      const player =
        room.players.find((p) => p.socketId === socket.id) ||
        (socket.clientId ? room.players.find((p) => p.clientId === socket.clientId) : null);
      if (!player) return callback?.({ success: false, error: "Spectators cannot trade." });

      const err = validateTrade(room, player.teamName, toTeamName, givePlayers, getPlayers, giveCash, getCash);
      if (err) return callback?.({ success: false, error: err });

      const trade = {
        id: "tr_" + Math.random().toString(36).slice(2, 9),
        fromTeam: player.teamName,
        toTeam: toTeamName,
        givePlayers,
        getPlayers,
        giveCash: +Number(giveCash || 0).toFixed(2),
        getCash: +Number(getCash || 0).toFixed(2),
        note: String(note || "").trim().slice(0, 100),
        round: 1,
        awaitingTeam: toTeamName,
        status: "pending",
      };
      room.trades.unshift(trade);
      io.to(code).emit("trade:updated", { trades: room.trades, teams: room.teams });
      callback?.({ success: true, trade });
    }
  );

  socket.on(
    "trade:counter",
    ({ roomCode, tradeId, givePlayers, getPlayers, giveCash, getCash, note = "" }, callback) => {
      const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
      const room = rooms[code];
      if (!room || room.status !== "trading") return callback?.({ success: false });

      const player =
        room.players.find((p) => p.socketId === socket.id) ||
        (socket.clientId ? room.players.find((p) => p.clientId === socket.clientId) : null);
      if (!player) return callback?.({ success: false });

      const trade = room.trades.find((t) => t.id === tradeId && t.status === "pending");
      if (!trade || trade.awaitingTeam !== player.teamName) {
        return callback?.({ success: false, error: "Not your turn to counter." });
      }

      const nextGive = Array.isArray(givePlayers) ? givePlayers : trade.givePlayers;
      const nextGet = Array.isArray(getPlayers) ? getPlayers : trade.getPlayers;
      const nextGiveCash = giveCash !== undefined ? +Number(giveCash).toFixed(2) : trade.giveCash;
      const nextGetCash = getCash !== undefined ? +Number(getCash).toFixed(2) : trade.getCash;

      const err = validateTrade(room, trade.fromTeam, trade.toTeam, nextGive, nextGet, nextGiveCash, nextGetCash);
      if (err) return callback?.({ success: false, error: err });

      trade.givePlayers = nextGive;
      trade.getPlayers = nextGet;
      trade.giveCash = nextGiveCash;
      trade.getCash = nextGetCash;
      trade.note = String(note || "").trim().slice(0, 100);
      trade.round += 1;
      trade.awaitingTeam = player.teamName === trade.toTeam ? trade.fromTeam : trade.toTeam;

      io.to(code).emit("trade:updated", { trades: room.trades, teams: room.teams });
      callback?.({ success: true });
    }
  );

  socket.on("trade:respond", ({ roomCode, tradeId, accept }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "trading") return callback?.({ success: false });

    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      (socket.clientId ? room.players.find((p) => p.clientId === socket.clientId) : null);
    if (!player) return callback?.({ success: false });

    const trade = room.trades.find((t) => t.id === tradeId && t.status === "pending");
    if (!trade || trade.awaitingTeam !== player.teamName) {
      return callback?.({ success: false, error: "Not awaiting your response." });
    }

    if (!accept) {
      trade.status = "declined";
      io.to(code).emit("trade:updated", { trades: room.trades, teams: room.teams });
      return callback?.({ success: true });
    }

    const err = validateTrade(
      room,
      trade.fromTeam,
      trade.toTeam,
      trade.givePlayers,
      trade.getPlayers,
      trade.giveCash,
      trade.getCash
    );
    if (err) {
      trade.status = "expired";
      io.to(code).emit("trade:updated", { trades: room.trades, teams: room.teams });
      return callback?.({ success: false, error: err });
    }

    const fromTeam = room.teams.find((t) => t.name === trade.fromTeam);
    const toTeam = room.teams.find((t) => t.name === trade.toTeam);
    const movedFrom = fromTeam.squad.filter((p) => trade.givePlayers.includes(p.name));
    const movedTo = toTeam.squad.filter((p) => trade.getPlayers.includes(p.name));

    fromTeam.squad = [...fromTeam.squad.filter((p) => !trade.givePlayers.includes(p.name)), ...movedTo];
    toTeam.squad = [...toTeam.squad.filter((p) => !trade.getPlayers.includes(p.name)), ...movedFrom];
    fromTeam.purse = +(fromTeam.purse - trade.giveCash + trade.getCash).toFixed(2);
    toTeam.purse = +(toTeam.purse - trade.getCash + trade.giveCash).toFixed(2);
    trade.status = "accepted";

    // Expire conflicting pending trades involving moved players
    const movedNames = new Set([...trade.givePlayers, ...trade.getPlayers]);
    room.trades.forEach((other) => {
      if (other.id !== trade.id && other.status === "pending") {
        if ([...other.givePlayers, ...other.getPlayers].some((n) => movedNames.has(n))) {
          other.status = "expired";
        }
      }
    });

    room.commentary.unshift(
      `TRADE: ${fromTeam.code} (${trade.givePlayers.join(", ") || "Cash"}) <-> ${toTeam.code} (${trade.getPlayers.join(", ") || "Cash"})`
    );
    if (room.commentary.length > 6) room.commentary.pop();

    io.to(code).emit("trade:updated", {
      trades: room.trades,
      teams: room.teams,
      acceptedTrade: trade,
      commentary: room.commentary,
    });
    callback?.({ success: true });
  });

  // PLAYING XI SUBMISSION (Captain, Wicketkeeper, Impact Player)
  socket.on("xi:submit", ({ roomCode, xi, captain, wicketkeeper, impactPlayer }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room) return callback?.({ success: false });

    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      (socket.clientId ? room.players.find((p) => p.clientId === socket.clientId) : null);
    if (!player) return callback?.({ success: false });

    const team = room.teams.find((t) => t.name === player.teamName);
    if (!team) return callback?.({ success: false });

    team.playingXI = {
      xi: Array.isArray(xi) ? xi : [],
      captain: captain || "",
      wicketkeeper: wicketkeeper || "",
      impactPlayer: impactPlayer || "",
    };

    io.to(code).emit("xi:updated", { teams: room.teams });
    callback?.({ success: true });
  });

  // PLACE BID
  socket.on(
    "auction:place_bid",
    ({ roomCode }, callback) => {
      const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
      const room = rooms[code];

      if (!room) {
        return callback?.({
          success: false,
          error: "Room not found or expired. Please re-join.",
        });
      }

      if (room.paused) {
        return callback?.({
          success: false,
          error: "Auction is paused by the host.",
        });
      }

      if (room.status !== "in_auction") {
        return callback?.({
          success: false,
          error: "Gavel has dropped! Waiting for next player...",
        });
      }

      // Only authenticate by socket.id or clientId (never trust client-supplied teamCode/teamName)
      let player = room.players.find((p) => p.socketId === socket.id);
      if (!player && socket.clientId) {
        player = room.players.find((p) => p.clientId === socket.clientId);
      }

      if (!player) {
        return callback?.({
          success: false,
          error: "Spectators cannot place bids.",
        });
      }

      player.socketId = socket.id;
      player.connected = true;
      socket.roomCode = code;
      socket.join(code);

      if (room.currentBidder === player.teamName) {
        return callback?.({
          success: false,
          error: "You are already the highest bidder!",
        });
      }

      const currentPlayer = room.playerPool[room.currentIndex];
      const userTeam = room.teams.find(
        (t) => t.name === player.teamName || t.code === player.teamCode
      );

      if (!userTeam) {
        return callback?.({ success: false, error: "Team record not found." });
      }

      if (!canTeamAddPlayer(userTeam, currentPlayer)) {
        return callback?.({
          success: false,
          error: "Squad limit (15 players) or overseas limit (4 max) reached!",
        });
      }

      // First bid meets base price; subsequent bids add increment
      const increment = room.hasBid ? getNextIncrement(room.currentBid) : 0;
      const nextBid = +(room.currentBid + increment).toFixed(2);

      if (getMaxSafeBid(userTeam) < nextBid) {
        return callback?.({
          success: false,
          error: `Max safe bid is ₹${getMaxSafeBid(userTeam)} Cr (reserving ₹0.2 Cr per remaining Playing XI slot).`,
        });
      }

      // If this team had passed earlier, un-pass them since they jumped back in
      room.passedTeams = room.passedTeams.filter((t) => t !== userTeam.name);

      const wasLateBid = room.timer <= 5;
      const nextTimer = wasLateBid
        ? Math.min(room.settings.timerSeconds, 6)
        : room.settings.timerSeconds;

      room.currentBid = nextBid;
      room.currentBidder = player.teamName;
      room.currentBidderName = player.playerName;
      room.hasBid = true;
      room.currentBidCount += 1;

      const bidComment = wasLateBid
        ? `LATE PADDLE! ${player.playerName} (${player.teamCode}) snipes at ₹${nextBid} Cr!`
        : `${player.playerName} (${player.teamCode}) bids ₹${nextBid} Cr!`;
      room.commentary.unshift(bidComment);
      if (room.commentary.length > 6) room.commentary.pop();

      io.to(code).emit("auction:bid_updated", {
        bid: room.currentBid,
        bidder: room.currentBidder,
        bidderName: room.currentBidderName,
        timer: nextTimer,
        commentary: room.commentary,
        passedTeams: room.passedTeams,
      });

      startRoomCountdown(code, nextTimer, false);
      callback?.({ success: true });
    }
  );

  // PASS ON CURRENT PLAYER
  socket.on("auction:pass", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room || room.status !== "in_auction" || room.paused) {
      return callback?.({ success: false });
    }

    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      room.players.find((p) => p.clientId === socket.clientId);
    if (!player) return callback?.({ success: false });
    if (room.currentBidder === player.teamName) {
      return callback?.({
        success: false,
        error: "You hold the highest bid!",
      });
    }

    if (!room.passedTeams.includes(player.teamName)) {
      room.passedTeams.push(player.teamName);
      io.to(code).emit("auction:passed_updated", {
        passedTeams: room.passedTeams,
        teamName: player.teamName,
        teamCode: player.teamCode,
      });
    }

    callback?.({ success: true });
    checkAllHumansPassed(code);
  });

  // HOST: PAUSE / RESUME
  socket.on("auction:toggle_pause", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room) return callback?.({ success: false });
    if (room.hostId !== socket.id) {
      return callback?.({ success: false, error: "Host only." });
    }
    if (room.status !== "in_auction") {
      return callback?.({ success: false, error: "Can only pause during bidding." });
    }

    room.paused = !room.paused;
    room.commentary.unshift(
      room.paused ? "Auction paused by host." : "Auction resumed by host."
    );
    if (room.commentary.length > 6) room.commentary.pop();

    io.to(code).emit("auction:paused_state", {
      paused: room.paused,
      commentary: room.commentary,
    });
    callback?.({ success: true, paused: room.paused });
  });

  // HOST: SKIP / HAMMER CURRENT PLAYER NOW
  socket.on("auction:skip", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room) return callback?.({ success: false });
    if (room.hostId !== socket.id) {
      return callback?.({ success: false, error: "Host only." });
    }
    if (room.status !== "in_auction") {
      return callback?.({ success: false });
    }

    resolveCurrentPlayer(code);
    callback?.({ success: true });
  });

  // HOST: START ACCELERATED UNSOLD ROUND
  socket.on("auction:start_unsold", ({ roomCode }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room) return callback?.({ success: false });
    if (room.hostId !== socket.id) {
      return callback?.({ success: false, error: "Host only." });
    }
    if (room.status !== "auction_ended") {
      return callback?.({ success: false, error: "Wait for the current round to finish." });
    }
    if (!room.unsoldPlayers || room.unsoldPlayers.length === 0) {
      return callback?.({ success: false, error: "No unsold players left." });
    }

    clearRoomTimers(room);

    // Half base price (min 0.2 Cr) for accelerated round
    const acceleratedPool = room.unsoldPlayers.map((p) => ({
      ...p,
      base: Math.max(0.2, +(p.base * 0.5).toFixed(2)),
      set: "Accelerated Unsold",
    }));

    room.playerPool = acceleratedPool;
    room.unsoldPlayers = [];
    room.currentIndex = 0;
    const firstPlayer = room.playerPool[0];
    room.currentBid = firstPlayer.base;
    room.currentBidder = null;
    room.currentBidderName = null;
    room.hasBid = false;
    room.passedTeams = [];
    room.currentBidCount = 0;
    room.paused = false;
    room.isAcceleratedRound = true;
    room.status = "in_auction";
    room.timer = room.settings.timerSeconds;

    room.commentary = [
      `ACCELERATED ROUND! Unsold players return at reduced base prices. Up first: ${firstPlayer.name} (₹${firstPlayer.base} Cr)`,
    ];

    io.to(code).emit("auction:accelerated_started", {
      playerPool: room.playerPool,
      currentIndex: 0,
      player: firstPlayer,
      bid: firstPlayer.base,
      teams: room.teams,
      commentary: room.commentary,
      unsoldPlayers: [],
    });

    startRoomCountdown(code);
    callback?.({ success: true });
  });

  // LIVE ROOM CHAT
  socket.on("chat:message", ({ roomCode, text }, callback) => {
    const code = (roomCode || socket.roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room) return callback?.({ success: false });

    const clean = (text || "").trim().slice(0, 180);
    if (!clean) return callback?.({ success: false });

    const sender =
      room.players.find((p) => p.socketId === socket.id) ||
      room.spectators.find((s) => s.socketId === socket.id);
    if (!sender) return callback?.({ success: false });

    const msg = {
      id: Math.random().toString(36).slice(2),
      senderName: sender.playerName,
      teamCode: sender.teamCode || "SPEC",
      text: clean,
      timestamp: Date.now(),
    };

    room.chatMessages.push(msg);
    if (room.chatMessages.length > 50) room.chatMessages.shift();

    io.to(code).emit("chat:message_received", msg);
    callback?.({ success: true });
  });

  // SEND REACTION / EMOTE
  socket.on("chat:reaction", ({ roomCode, reaction }) => {
    const code = (roomCode || "").toUpperCase().trim();
    const room = rooms[code];
    if (!room) return;

    const player =
      room.players.find((p) => p.socketId === socket.id) ||
      room.spectators.find((s) => s.socketId === socket.id);
    if (!player) return;

    const cleanReaction = String(reaction || "").trim().slice(0, 8);
    if (!cleanReaction) return;

    io.to(code).emit("chat:reaction_received", {
      id: Math.random().toString(36).slice(2),
      senderName: player.playerName,
      teamCode: player.teamCode || "SPEC",
      reaction: cleanReaction,
    });
  });

  // DISCONNECT
  socket.on("disconnect", () => {
    console.log(`[Socket] Disconnected: ${socket.id}`);
    for (const [code, room] of Object.entries(rooms)) {
      const specIdx = room.spectators.findIndex((s) => s.socketId === socket.id);
      if (specIdx !== -1) {
        room.spectators.splice(specIdx, 1);
        io.to(code).emit("room:updated", getPublicRoomPayload(room));
        break;
      }

      const idx = room.players.findIndex((p) => p.socketId === socket.id);
      if (idx !== -1) {
        const leavingPlayer = room.players[idx];

        if (room.status === "lobby") {
          room.players.splice(idx, 1);
          room.teams = room.teams.map((t) => {
            if (t.code === leavingPlayer.teamCode) {
              return {
                ...t,
                isHuman: false,
                ownerName: undefined,
                socketId: undefined,
              };
            }
            return t;
          });

          if (room.hostId === socket.id && room.players.length > 0) {
            room.hostId = room.players[0].socketId;
            room.hostClientId = room.players[0].clientId;
            room.players[0].isHost = true;
          }

          io.to(code).emit("room:updated", getPublicRoomPayload(room));

          if (room.players.length === 0) {
            clearRoomTimers(room);
            delete rooms[code];
            console.log(`[Room Deleted] Empty lobby ${code}`);
          }
        } else {
          // Active auction: keep seat for reconnect!
          leavingPlayer.connected = false;
          io.to(code).emit("room:updated", getPublicRoomPayload(room));

          const anyConnected = room.players.some((p) => p.connected);
          if (!anyConnected) {
            // Grace period of 10 mins before cleaning up abandoned active room
            room.cleanupTimeout = setTimeout(() => {
              const r = rooms[code];
              if (r && !r.players.some((p) => p.connected)) {
                clearRoomTimers(r);
                delete rooms[code];
                console.log(`[Room Deleted] Abandoned active room ${code}`);
              }
            }, 10 * 60 * 1000);
          }
        }
        break;
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`🚀 IPL AuctionArena Socket Server running on port ${PORT}`);
});
