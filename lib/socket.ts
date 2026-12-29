import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getClientId(): string {
  if (typeof window === "undefined") return "ssr";
  let id = sessionStorage.getItem("auction_client_id");
  if (!id) {
    id = "c_" + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
    sessionStorage.setItem("auction_client_id", id);
  }
  return id;
}

export const getSocket = (): Socket => {
  if (!socket) {
    const fallbackUrl =
      typeof window !== "undefined"
        ? `${window.location.protocol}//${window.location.hostname}:3001`
        : "http://localhost:3001";
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || fallbackUrl;
    socket = io(socketUrl, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      transports: ["polling", "websocket"],
    });

    socket.on("connect", () => {
      console.log("⚡ Connected to AuctionArena Socket Server:", socket?.id);
    });

    socket.on("disconnect", (reason) => {
      console.log("🔌 Disconnected from AuctionArena Socket Server:", reason);
    });

    socket.on("connect_error", (err) => {
      console.warn("⚠️ Socket connection error:", err.message);
    });
  }

  return socket;
};

