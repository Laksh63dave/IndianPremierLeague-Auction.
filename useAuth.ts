import { useState, useEffect } from "react";
import { createClient, SupabaseClient, User, Session } from "@supabase/supabase-js";

// ⚠️ Move these to .env.local in production:
// NEXT_PUBLIC_SUPABASE_URL=...
// NEXT_PUBLIC_SUPABASE_ANON_KEY=...   ← use the "anon" key, NOT the publishable key
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export type GameSession = {
  id: string;
  user_id: string;
  team_name: string;
  final_purse: number;
  squad_json: any[];
  status: "active" | "completed";
  player_index: number;
  unsold_players: any[];
  created_at: string;
  updated_at: string;
};

export type GameHistory = {
  id: string;
  team_name: string;
  final_purse: number;
  squad_json: any[];
  status: "active" | "completed";
  created_at: string;
};

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeGameSession, setActiveGameSession] = useState<GameSession | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: string, session: Session | null) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUpWithEmail = async (email: string, password: string, username: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });

    if (error) return { error };

    // Attempt to upsert into users table — but don't fail signup if this errors.
    // The users table may not exist yet, or RLS may be blocking anonymous inserts.
    if (data.user) {
      try {
        await supabase.from("users").upsert({
          id: data.user.id,
          username,
          avatar_url: null,
          created_at: new Date().toISOString(),
        });
      } catch {
        // Silently ignore — the auth account was created successfully.
        // Set up your users table in Supabase if you want this to persist.
      }
    }

    return { error: null };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const createGameSession = async (teamName: string): Promise<string | null> => {
    if (!user) return null;

    // Close any previous active session first
    await supabase
      .from("game_sessions")
      .update({ status: "completed" })
      .eq("user_id", user.id)
      .eq("status", "active");

    const { data, error } = await supabase
      .from("game_sessions")
      .insert({
        user_id: user.id,
        team_name: teamName,
        final_purse: 120,
        squad_json: [],
        status: "active",
        player_index: 0,
        unsold_players: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error || !data) return null;
    return data.id;
  };

  const updateGameSession = async (
    sessionId: string,
    updates: Partial<
      Pick<
        GameSession,
        "final_purse" | "squad_json" | "status" | "player_index" | "unsold_players"
      >
    >
  ) => {
    await supabase
      .from("game_sessions")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", sessionId);
  };

  const fetchActiveSession = async (): Promise<GameSession | null> => {
    if (!user) return null;
    const { data } = await supabase
      .from("game_sessions")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return data ?? null;
  };

  const fetchGameHistory = async (): Promise<GameHistory[]> => {
    if (!user) return [];
    const { data } = await supabase
      .from("game_sessions")
      .select("id, team_name, final_purse, squad_json, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);
    return data ?? [];
  };

  return {
    user,
    session,
    loading,
    activeGameSession,
    setActiveGameSession,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
    createGameSession,
    updateGameSession,
    fetchActiveSession,
    fetchGameHistory,
  };
}