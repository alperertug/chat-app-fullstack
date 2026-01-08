require("dotenv").config();
const http = require("http");
const express = require("express");
const connectDB = require("./config/db");
const { Server } = require("socket.io");
const socketHandler = require("./socket/socketHandler");
const userRoutes = require("./routes/auth");
const friendsRoutes = require("./routes/friends");
const usersRoutes = require("./routes/users");
const chatRoutes = require("./routes/chat");

const app = express();

connectDB();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const cors = require("cors");
app.use(cors());

app.use("/api/auth", userRoutes);
app.use("/api/friends", friendsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/chat", chatRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [process.env.FRONTEND_URL, process.env.FRONTEND_NETWORK_URL],
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});

socketHandler(io);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
