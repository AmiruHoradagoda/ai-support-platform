import { io, type Socket } from "socket.io-client";

import type { ServerToClientEvents, ClientToServerEvents } from "./types";

export type SupportSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export function createSupportSocket(): SupportSocket {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is required");
  }

  return io(`${apiUrl.replace(/\/+$/, "")}/support`, {
    autoConnect: false,
    withCredentials: true,
    forceNew: true,
  });
}
