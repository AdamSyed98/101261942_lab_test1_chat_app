require("dotenv").config();
const path = require("path");
const http = require("http");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const messagesRoutes = require("./routes/messages");

const GroupMessage = require("./models/GroupMessage");
const PrivateMessage = require("./models/PrivateMessage");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static + views
app.use("/public", express.static(path.join(__dirname, "public")));
app.use("/view", express.static(path.join(__dirname, "view")));
app.get("/", (req, res) => res.redirect("/view/login.html"));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/messages", messagesRoutes);

// Mongo connect
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((e) => console.error("MongoDB error:", e.message));

// Socket setup
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// username -> socketId map (for private messages)
const userSockets = new Map();

function nowString() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yyyy = d.getFullYear();
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${mm}-${dd}-${yyyy} ${String(hours).padStart(2, "0")}:${mins} ${ampm}`;
}

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  // store username -> socket.id for private messages
  socket.on("registerUser", ({ username }) => {
    if (username) userSockets.set(username, socket.id);
  });

  // join/leave rooms
  socket.on("joinRoom", ({ username, room }) => {
    socket.join(room);
    io.to(room).emit("system", {
      message: `${username} joined ${room}`,
      date_sent: nowString(),
    });
  });

  socket.on("leaveRoom", ({ username, room }) => {
    socket.leave(room);
    io.to(room).emit("system", {
      message: `${username} left ${room}`,
      date_sent: nowString(),
    });
  });

  // room message (group)
  socket.on("roomMessage", async ({ from_user, room, message }) => {
    const msg = { from_user, room, message, date_sent: nowString() };
    io.to(room).emit("roomMessage", msg);

    try {
      await GroupMessage.create(msg);
    } catch (e) {
      console.error("GroupMessage save error:", e.message);
    }
  });

  // private message (1-to-1)
  socket.on("privateMessage", async ({ from_user, to_user, message }) => {
    const msg = { from_user, to_user, message, date_sent: nowString() };

    const toSocketId = userSockets.get(to_user);
    if (toSocketId) io.to(toSocketId).emit("privateMessage", msg);

    // echo back to sender so their UI updates instantly
    socket.emit("privateMessage", msg);

    try {
      await PrivateMessage.create(msg);
    } catch (e) {
      console.error("PrivateMessage save error:", e.message);
    }
  });

  // typing indicator (private)
  socket.on("typingPrivate", ({ from_user, to_user, isTyping }) => {
    const toSocketId = userSockets.get(to_user);
    if (toSocketId) io.to(toSocketId).emit("typingPrivate", { from_user, isTyping });
  });

  socket.on("disconnect", () => {
    for (const [u, sid] of userSockets.entries()) {
      if (sid === socket.id) userSockets.delete(u);
    }
    console.log("Socket disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
