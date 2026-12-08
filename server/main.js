import express from "express";
import { createServer } from "node:http";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { Server } from "socket.io";
import { openStore } from "./store.js";
const file = process.env.RELAY_DB || "data/relay.sqlite";
mkdirSync(dirname(file), { recursive: true });
const store = openStore(file);
const app = express();
const http = createServer(app);
const io = new Server(http, { maxHttpBufferSize: 8192 });
const members = new Map();
let sequence = 0;
const presence = () => io.emit("presence", [...members.values()]);
io.on("connection", (socket) => {
  const actor = "Operator " + String(++sequence).padStart(2, "0");
  members.set(socket.id, actor);
  socket.emit("identity", actor);
  socket.emit("board", store.snapshot());
  presence();
  socket.on("command", (command, reply) => {
    if (typeof reply !== "function") return;
    try {
      store.apply(actor, command);
      io.emit("board", store.snapshot());
      reply({ ok: true });
    } catch (error) {
      reply({ ok: false, message: error.message });
    }
  });
  socket.on("disconnect", () => {
    members.delete(socket.id);
    presence();
  });
});
if (process.argv.includes("--dev")) {
  const { createServer: createVite } = await import("vite");
  const vite = await createVite({
    server: { middlewareMode: true, hmr: { server: http } },
  });
  app.use(vite.middlewares);
} else app.use(express.static(resolve("dist")));
http.listen(Number(process.env.PORT || 3000), "127.0.0.1", () =>
  console.log(
    "Relay Board listening on http://127.0.0.1:" + http.address().port,
  ),
);
