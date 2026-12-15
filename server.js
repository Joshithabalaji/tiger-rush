const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.use(express.static("public"));

const rooms = new Map();
const MAX_PLAYERS = 2;
const MATCH_SECONDS = 180;

function code() {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}
function publicState(room) {
  return {
    code: room.code,
    players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, role: p.role })),
    started: room.started,
    timeLeft: room.timeLeft,
    tiger: room.tiger,
    stress: room.stress,
    food: room.food,
    barriers: room.barriers,
    message: room.message,
    outcome: room.outcome
  };
}
function emitRoom(room) {
  io.to(room.code).emit("state", publicState(room));
}
function createRoom(socket, name) {
  let roomCode;
  do { roomCode = code(); } while (rooms.has(roomCode));
  const room = {
    code: roomCode, players: new Map(), started: false, timeLeft: MATCH_SECONDS,
    tiger: { x: 3, y: 3 }, stress: 20, food: [], barriers: [],
    message: "Find the tiger, then guide it calmly to the rescue zone.",
    outcome: null, timer: null, tick: 0
  };
  rooms.set(roomCode, room);
  joinRoom(socket, room, name);
}
function joinRoom(socket, room, name) {
  if (room.players.size >= MAX_PLAYERS) {
    socket.emit("notice", "This room already has two players.");
    return;
  }
  const role = room.players.size === 0 ? "Scout" : "Rescue Guide";
  room.players.set(socket.id, { id: socket.id, name: (name || role).slice(0, 18), role });
  socket.join(room.code);
  socket.data.roomCode = room.code;
  socket.emit("joined", { code: room.code, role });
  emitRoom(room);
}
function finish(room, outcome, message) {
  if (room.outcome) return;
  room.outcome = outcome;
  room.message = message;
  clearInterval(room.timer);
  room.timer = null;
  emitRoom(room);
}
function startMatch(room) {
  if (room.started || room.players.size !== MAX_PLAYERS) return;
  room.started = true;
  room.message = "Mission started! Use food to guide the tiger. Keep stress below 100.";
  room.timer = setInterval(() => {
    if (room.outcome) return;
    room.timeLeft--;
    room.tick++;
    // Gentle wandering makes the tiger feel alive.
    if (room.tick % 3 === 0 && room.food.length === 0) {
      room.tiger.x = Math.max(0, Math.min(8, room.tiger.x + (Math.random() < .5 ? -1 : 1)));
      room.tiger.y = Math.max(0, Math.min(5, room.tiger.y + (Math.random() < .5 ? -1 : 1)));
      room.stress = Math.min(100, room.stress + 1);
    }
    // Lure pulls tiger one step toward the nearest food, then toward rescue pen.
    if (room.tick % 2 === 0) {
      if (room.food.length) {
        const target = room.food[0];
        room.tiger.x += Math.sign(target.x - room.tiger.x);
        room.tiger.y += Math.sign(target.y - room.tiger.y);
        if (room.tiger.x === target.x && room.tiger.y === target.y) {
          room.food.shift();
          room.stress = Math.max(0, room.stress - 12);
          room.message = "The tiger reached the food and is calmer. Keep guiding it!";
        }
      } else if (room.tiger.x < 8) {
        room.tiger.x++;
        room.stress = Math.max(0, room.stress - 1);
      }
    }
    if (room.stress >= 100) finish(room, "lose", "The tiger became too stressed. Mission failed—try a calmer route.");
    else if (room.tiger.x >= 8 && room.tiger.y >= 4 && room.stress < 80)
      finish(room, "win", "Safe rescue! The tiger reached the protected enclosure.");
    else if (room.timeLeft <= 0) finish(room, "lose", "Time ran out before the safe rescue was completed.");
    emitRoom(room);
  }, 1000);
}

io.on("connection", socket => {
  socket.on("createRoom", ({ name } = {}) => createRoom(socket, name || "Player 1"));
  socket.on("joinRoom", ({ code: roomCode, name } = {}) => {
    const room = rooms.get(String(roomCode || "").toUpperCase());
    if (!room) return socket.emit("notice", "Room not found. Check the code and try again.");
    if (room.started) return socket.emit("notice", "This match has already started.");
    joinRoom(socket, room, name || "Player 2");
  });
  socket.on("startMatch", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    if (room.players.size !== MAX_PLAYERS) return socket.emit("notice", "Waiting for the second player to join.");
    startMatch(room);
    emitRoom(room);
  });
  socket.on("action", ({ type, x, y } = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !room.started || room.outcome) return;
    x = Math.max(0, Math.min(8, Number(x) || 0));
    y = Math.max(0, Math.min(5, Number(y) || 0));
    if (type === "food") {
      if (room.food.length >= 3) return socket.emit("notice", "Only three food lures can be active at once.");
      room.food.push({ x, y });
      room.stress = Math.max(0, room.stress - 3);
      room.message = "Food lure placed. The tiger will move toward it.";
    } else if (type === "barrier") {
      if (room.barriers.length >= 5) return socket.emit("notice", "You have used all five safe barriers.");
      room.barriers.push({ x, y });
      room.message = "Safe barrier placed. Barriers are guidance markers, not traps.";
    } else if (type === "calm") {
      room.stress = Math.max(0, room.stress - 15);
      room.message = "Veterinary team created a quiet calming zone. Stress reduced.";
    }
    emitRoom(room);
  });
  socket.on("disconnect", () => {
    const roomCode = socket.data.roomCode;
    const room = rooms.get(roomCode);
    if (!room) return;
    room.players.delete(socket.id);
    if (!room.players.size) {
      clearInterval(room.timer);
      rooms.delete(roomCode);
    } else {
      room.message = "A player disconnected. The room is waiting for them to return.";
      emitRoom(room);
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`TIGER RUSH is running on port ${PORT}`);
});
