import { useState, useEffect } from "react";
import { createClient, SupabaseClient, User, Session } from "@supabase/supabase-js";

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
  squad_json: any[];
  status: "active" | "completed";
  created_at: string;
};

export function seededShuffle(array: any[], seed: string): any[] {
  const shuffled = [...array];
  let m = shuffled.length, t, i;
  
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

    if (data.user) {
      try {
        await supabase.from("users").upsert({
          id: data.user.id,
          username,
          avatar_url: null,
          created_at: new Date().toISOString(),
        });
      } catch {
        // Silently ignore configuration errors on custom table setups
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

  // FIX 1: Add teamsData to correctly initialize the database record immediately
  const createGameSession = async (teamName: string, playerOrder: string[], teamsData: any[]): Promise<string | null> => {
    if (!user) return null;

    const { error: updateError } = await supabase
      .from("game_sessions")
      .update({ status: "completed" })
      .eq("user_id", user.id)
      .eq("status", "active");

    if (updateError) console.error("Supabase Update Error:", updateError);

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
        teams_json: teamsData, // Pass the initial teams structure here
        player_order: playerOrder,
        current_bid: 2,
        current_bidder: null,
        timer_value: 10,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) {
      console.error("Supabase Insert Error (Check your RLS Policies!):", error);
      return null;
    }
    return data.id;
  };

  const updateGameSession = async (sessionId: string, updates: Partial<GameSession>) => {
    const { error } = await supabase
      .from("game_sessions")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", sessionId);
    
    if (error) console.error("Supabase Update Session Error:", error);
  };

  const fetchActiveSession = async (): Promise<GameSession | null> => {
    if (!user) return null;
    const { data, error } = await supabase
      .from("game_sessions")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
      
    if (error) console.error("Supabase Fetch Active Error:", error);
    return data ?? null;
  };

  const fetchSessionById = async (sessionId: string): Promise<GameSession | null> => {
    const { data, error } = await supabase
      .from("game_sessions")
      .select("*")
      .eq("id", sessionId)
      .maybeSingle();
      
    if (error) console.error("Supabase Fetch ID Error:", error);
    return data ?? null;
  };

  const fetchGameHistory = async (): Promise<GameHistory[]> => {
    if (!user) return [];
    const { data, error } = await supabase
      .from("game_sessions")
      .select("id, team_name, final_purse, squad_json, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);
      
    if (error) console.error("Supabase Fetch History Error:", error);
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
    fetchSessionById,
    fetchGameHistory,
  };
}