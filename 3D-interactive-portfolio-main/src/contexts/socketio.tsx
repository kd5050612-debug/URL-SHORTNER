// @ts-nocheck
"use client";
import React, {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useEffect,
  useState,
} from "react";
import { io, Socket } from "socket.io-client";
import { generateRandomCursor } from "../lib/generate-random-cursor"

export type User = {
  socketId: string;
  name: string;
  color: string;
  pos: {
    x: number;
    y: number;
  };
  location: string;
  flag: string;
};
export type Message = {
  socketId: string;
  content: string;
  time: Date;
  username: string;
};

export type UserMap = Map<string, User>;

type SocketContextType = {
  socket: Socket | null;
  users: UserMap;
  setUsers: Dispatch<SetStateAction<UserMap>>;
  msgs: Message[];
};

const INITIAL_STATE: SocketContextType = {
  socket: null,
  users: new Map(),
  setUsers: () => {},
  msgs: [],
};

export const SocketContext = createContext<SocketContextType>(INITIAL_STATE);

const SocketContextProvider = ({ children }: { children: ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [users, setUsers] = useState<UserMap>(new Map());
  const [msgs, setMsgs] = useState<Message[]>([]);

  // SETUP SOCKET.IO
  useEffect(() => {
    // Guard for environments without window (shouldn't run, but safe) and
    // when NEXT_PUBLIC_WS_URL is not configured. In that case, skip socket setup
    // so the app can still run locally without realtime features.
    if (typeof window === "undefined") return;
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL;
    if (!wsUrl) {
      console.warn("Socket.io disabled: missing NEXT_PUBLIC_WS_URL");
      return;
    }

    const username = localStorage.getItem("username") || generateRandomCursor().name;
    const s = io(wsUrl, { query: { username } });
    setSocket(s);
    s.on("connect", () => {});
    s.on("msgs-receive-init", (msgs) => {
      setMsgs(msgs);
    });
    s.on("msg-receive", (msgs) => {
      setMsgs((p) => [...p, msgs]);
    });
    return () => {
      s.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket: socket, users, setUsers, msgs }}>
      {children}
    </SocketContext.Provider>
  );
};

export default SocketContextProvider;
