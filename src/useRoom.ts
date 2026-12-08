import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
export type Card = {
  id: number;
  kind: string;
  title: string;
  detail: string;
  stage: string;
  version: number;
};
type Event = { id: number; time: number; actor: string; message: string };
export function useRoom() {
  const connection = useRef<Socket | null>(null);
  const [board, setBoard] = useState<{ cards: Card[]; events: Event[] }>({
    cards: [],
    events: [],
  });
  const [members, setMembers] = useState<string[]>([]),
    [actor, identify] = useState(""),
    [online, connect] = useState(false),
    [message, notify] = useState("");
  useEffect(() => {
    const socket = io({ autoConnect: false });
    connection.current = socket;
    socket.on("board", (data) => {
      setBoard(data);
      connect(true);
    });
    socket.on("presence", setMembers);
    socket.on("identity", identify);
    socket.on("disconnect", () => {
      connect(false);
      setMembers([]);
    });
    socket.connect();
    return () => {
      socket.disconnect();
      connection.current = null;
    };
  }, []);
  async function send(command: object) {
    const socket = connection.current;
    if (!socket?.connected) {
      notify("Reconnect before changing the board.");
      return false;
    }
    try {
      const reply = await socket.timeout(5000).emitWithAck("command", command);
      notify(reply.ok ? "" : reply.message);
      return Boolean(reply.ok);
    } catch {
      notify("Confirmation timed out. Check the board before retrying.");
      return false;
    }
  }
  return { board, members, actor, online, message, send };
}
