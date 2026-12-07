import express from "express";
import http from "http";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

app.use(express.static("pub"));

const conversations = new Map();
const users = new Map();

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on('call-user', ({ to, offer }) => {
    const reciever = users.get(to);

    if (reciever) {
        io.to(reciever).emit('incoming-call', {
            from: socket.id,
            offer
        });
    }
  });

  socket.on('accept-call', ({ to, answer }) => {
    io.to(to).emit('call-accepted', {
        answer,
        from: socket.id
    });
  });

  socket.on('register', (userId) => {
    users.set(userId, socket.id);
});

  socket.on("join-chat", ({ room }) => {
    socket.join(room);
    const history = conversations.get(room) || [];
    socket.emit("chat-history", history);
  });

  socket.on("send-message", (data) => {
    const { room, message, sender } = data;

    if (!socket.rooms.has(room)) return;
    if (!message?.trim()) return;

    const newMessage = {
      sender,
      message,
      time: new Date().toLocaleTimeString()
    };

    if (!conversations.has(room)) {
      conversations.set(room, []);
    }

    conversations.get(room).push(newMessage);

    io.to(room).emit("receive-message", newMessage);

  });

  socket.on("disconnect", () => {
    console.log("User disconnected");
  });

});

server.listen(3000, () => {
  console.log("Server running on port 3000");
});
