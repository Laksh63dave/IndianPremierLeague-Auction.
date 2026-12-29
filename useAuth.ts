import { useState, useEffect, useCallback } from "react";

const SESSIONS_KEY = "auction_local_sessions_v1";
const PROFILE_KEY = "auction_local_profile_v1";

export type LocalUser = {
  id: string;
  email: string;
  created_at: string;
  user_metadata: {
    username: string;
    full_name?: string;
    avatar_team?: string | null;
  };
  app_metadata: {
    provider: "local";
  };
};

export type GameSession = {
  id: string;
  user_id: string;
  team_name: string;
  final_purse: number;
  starting_purse?: number;
  squad_json: any[];
  status: "active" | "completed";
  mode?: "single" | "multiplayer";
  room_code?: string;
  player_index: number;
  unsold_players: any[];
  created_at: string;
  updated_at: string;
  teams_json: any[];
  player_order: string[];
  current_bid: number;
  current_bidder: string | null;
  timer_value: number;
};

export type GameHistory = {
  id: string;
  team_name: string;
  final_purse: number;
  starting_purse: number;
  squad_json: any[];
  teams_json: any[];
  status: "active" | "completed";
  mode: "single" | "multiplayer";
  room_code?: string;
  player_index: number;
  total_players: number;
  created_at: string;
  updated_at: string;
};

function isBrowser() {
  return typeof window !== "undefined";
}

function readSessions(): GameSession[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSessions(sessions: GameSession[]) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

function readOrCreateLocalUser(): LocalUser {
  const fallback: LocalUser = {
    id: "local_captain",
    email: "Saved on this device",
    created_at: new Date().toISOString(),
    user_metadata: { username: "Captain", avatar_team: null },
    app_metadata: { provider: "local" },
  };
  if (!isBrowser()) return fallback;

  try {
    const savedName = (localStorage.getItem("auction_captain_name") || "").trim();
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalUser;
      const username = savedName || parsed?.user_metadata?.username || "Captain";
      return {
        ...fallback,
        ...parsed,
        user_metadata: {
          ...parsed.user_metadata,
          username,
          avatar_team: parsed?.user_metadata?.avatar_team ?? null,
        },
        app_metadata: { provider: "local" },
      };
    }
    const created: LocalUser = {
      ...fallback,
      id: "local_" + Math.random().toString(36).slice(2, 10),
      user_metadata: { username: savedName || "Captain", avatar_team: null },
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(created));
    return created;
  } catch {
    return fallback;
  }
}

export function seededShuffle(array: any[], seed: string): any[] {
  const shuffled = [...array];
  let m = shuffled.length,
    t,
    i;

  const charSum = seed.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  let randomValue = Math.sin(charSum) * 10000;
  const pseudorandom = () => {
    const x = Math.sin(randomValue++) * 10000;
    return x - Math.floor(x);
  };

  while (m) {
    i = Math.floor(pseudorandom() * m--);
    t = shuffled[m];
    shuffled[m] = shuffled[i];
    shuffled[i] = t;
  }
  return shuffled;
}

export function useAuth() {
  const [user, setUser] = useState<LocalUser>(() => readOrCreateLocalUser());
  const [loading, setLoading] = useState(false);
  const [activeGameSession, setActiveGameSession] = useState<GameSession | null>(null);

  useEffect(() => {
    setUser(readOrCreateLocalUser());
    setLoading(false);
  }, []);

  const persistUser = useCallback((next: LocalUser) => {
    if (!isBrowser()) return;
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const updateLocalName = useCallback(
    (name: string) => {
      const clean = name.trim().slice(0, 32) || "Captain";
      if (isBrowser()) {
        try {
          localStorage.setItem("auction_captain_name", clean);
        } catch {
          // Ignore storage errors
        }
      }
      setUser((prev) => {
        if (prev.user_metadata.username === clean) return prev;
        const next: LocalUser = {
          ...prev,
          user_metadata: { ...prev.user_metadata, username: clean },
        };
        persistUser(next);
        return next;
      });
    },
    [persistUser]
  );

  const updateAvatarTeam = useCallback(
    (teamName: string | null) => {
      setUser((prev) => {
        const next: LocalUser = {
          ...prev,
          user_metadata: { ...prev.user_metadata, avatar_team: teamName },
        };
        persistUser(next);
        return next;
      });
    },
    [persistUser]
  );

  const deleteGameSession = useCallback(async (sessionId: string) => {
    const remaining = readSessions().filter((s) => s.id !== sessionId);
    writeSessions(remaining);
    setActiveGameSession((prev) => (prev?.id === sessionId ? null : prev));
  }, []);

  const clearGameHistory = useCallback(async () => {
    writeSessions([]);
    setActiveGameSession(null);
  }, []);

  // Keeps any previous unfinished single-player sessions active so ANY can be resumed
  const createGameSession = useCallback(
    async (
      teamName: string,
      playerOrder: string[],
      teamsData: any[],
      startingPurse = 120
    ): Promise<string | null> => {
      const now = new Date().toISOString();
      const id =
        "sess_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
      const existing = readSessions();

      const newSession: GameSession = {
        id,
        user_id: user.id,
        team_name: teamName,
        final_purse: startingPurse,
        starting_purse: startingPurse,
        squad_json: [],
        status: "active",
        mode: "single",
        player_index: 0,
        unsold_players: [],
        teams_json: teamsData,
        player_order: playerOrder,
        current_bid: 2,
        current_bidder: null,
        timer_value: 10,
        created_at: now,
        updated_at: now,
      };

      writeSessions([newSession, ...existing]);
      setActiveGameSession(newSession);
      return id;
    },
    [user.id]
  );

  const saveMultiplayerSession = useCallback(
    async ({
      roomCode,
      teamName,
      finalPurse,
      startingPurse,
      squad,
      teamsData,
    }: {
      roomCode: string;
      teamName: string;
      finalPurse: number;
      startingPurse: number;
      squad: any[];
      teamsData: any[];
    }): Promise<string> => {
      const now = new Date().toISOString();
      const existing = readSessions();
      const mpId = `mp_${roomCode.toUpperCase()}_${teamName.replace(/\s+/g, "_")}`;
      const record: GameSession = {
        id: mpId,
        user_id: user.id,
        team_name: teamName,
        final_purse: finalPurse,
        starting_purse: startingPurse,
        squad_json: squad,
        status: "completed",
        mode: "multiplayer",
        room_code: roomCode.toUpperCase(),
        player_index: 0,
        unsold_players: [],
        teams_json: teamsData,
        player_order: [],
        current_bid: 0,
        current_bidder: null,
        timer_value: 0,
        created_at: now,
        updated_at: now,
      };

      const filtered = existing.filter((s) => s.id !== mpId);
      writeSessions([record, ...filtered]);
      return mpId;
    },
    [user.id]
  );

  const updateGameSession = useCallback(
    async (sessionId: string, updates: Partial<GameSession>) => {
      const now = new Date().toISOString();
      const sessions = readSessions();
      const idx = sessions.findIndex((s) => s.id === sessionId);
      if (idx === -1) return;
      sessions[idx] = { ...sessions[idx], ...updates, updated_at: now };
      writeSessions(sessions);
      if (sessions[idx].status === "completed") {
        setActiveGameSession((prev) => (prev?.id === sessionId ? null : prev));
      } else {
        setActiveGameSession(sessions[idx]);
      }
    },
    []
  );

  const fetchActiveSession = useCallback(async (): Promise<GameSession | null> => {
    const active =
      readSessions().find(
        (s) => s.status === "active" && (s.mode ?? "single") === "single"
      ) ?? null;
    setActiveGameSession(active);
    return active;
  }, []);

  const fetchSessionById = useCallback(
    async (sessionId: string): Promise<GameSession | null> => {
      return readSessions().find((s) => s.id === sessionId) ?? null;
    },
    []
  );

  const fetchGameHistory = useCallback(async (): Promise<GameHistory[]> => {
    return readSessions().map((s) => ({
      id: s.id,
      team_name: s.team_name,
      final_purse: s.final_purse,
      starting_purse: s.starting_purse ?? 120,
      squad_json: Array.isArray(s.squad_json) ? s.squad_json : [],
      teams_json: Array.isArray(s.teams_json) ? s.teams_json : [],
      status: s.status,
      mode: s.mode ?? "single",
      room_code: s.room_code,
      player_index: s.player_index || 0,
      total_players: Array.isArray(s.player_order) ? s.player_order.length : 0,
      created_at: s.created_at,
      updated_at: s.updated_at || s.created_at,
    }));
  }, []);

  return {
    user,
    session: null,
    loading,
    activeGameSession,
    setActiveGameSession,
    updateLocalName,
    updateAvatarTeam,
    deleteGameSession,
    clearGameHistory,
    createGameSession,
    saveMultiplayerSession,
    updateGameSession,
    fetchActiveSession,
    fetchSessionById,
    fetchGameHistory,
  };
}
