const express = require("express");
const app = express();
const http = require("http").createServer(app);
const io = require("socket.io")(http);

app.use(express.static("public"));

const waitingUsers = [];

io.on("connection", (socket) => {
  console.log("A user connected");

  socket.on("userInfo", (info) => {
    socket.userInfo = info;

    // If there is a waiting user, pair them
    if (waitingUsers.length > 0) {
      const match = waitingUsers.pop();

      socket.partner = match;
      match.partner = socket;

      socket.emit(
        "message",
        `You connected with a ${match.userInfo.gender}, age ${match.userInfo.age}`
      );
      match.emit(
        "message",
        `You connected with a ${info.gender}, age ${info.age}`
      );
    } else {
      // No one waiting, add to waiting list
      waitingUsers.push(socket);
      socket.emit("message", "Waiting for a partner...");
    }
  });

  socket.on("message", (msg) => {
    if (socket.partner) {
      socket.partner.emit("message", msg);
    }
  });

  socket.on("disconnect", () => {
    console.log("A user disconnected");

    // Remove from waiting list if still waiting
    const index = waitingUsers.indexOf(socket);
    if (index !== -1) {
      waitingUsers.splice(index, 1);
    }

    // Notify partner if connected
    if (socket.partner) {
      socket.partner.emit("message", "Your partner left the chat.");
      socket.partner.partner = null;
    }
  });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});