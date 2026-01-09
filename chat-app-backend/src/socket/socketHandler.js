const Message = require("../models/Message");
const User = require("../models/User");

// Map<UserId, Set<SocketId>>
const userSocketMap = new Map();
const onlineUsers = new Set();

// Helper to add a socket for a user
const addSocket = (userId, socketId) => {
  if (!userSocketMap.has(userId)) {
    userSocketMap.set(userId, new Set());
  }
  userSocketMap.get(userId).add(socketId);
};

// Helper to remove a socket for a user
const removeSocket = (userId, socketId) => {
  if (userSocketMap.has(userId)) {
    const userSockets = userSocketMap.get(userId);
    userSockets.delete(socketId);
    if (userSockets.size === 0) {
      userSocketMap.delete(userId);
      return true; // User is completely offline
    }
  }
  return false; // User still has other open tabs
};

// Helper function to emit message to a user by their userId (to ALL their sockets)
const emitToUser = (io, userId, eventName, data) => {
  const normalizedUserId = userId.trim();
  const socketIds = userSocketMap.get(normalizedUserId);

  if (socketIds && socketIds.size > 0) {
    socketIds.forEach((socketId) => {
      io.to(socketId).emit(eventName, data);
    });
    return true;
  }
  return false;
};

// Helper function to emit message to multiple users
const emitToUsers = (io, userIds, eventName, data) => {
  userIds.forEach((userId) => {
    emitToUser(io, userId, eventName, data);
  });
};

// Helper function to notify friends about user status change
const notifyFriendsStatus = async (io, userId, online) => {
  try {
    const user = await User.findById(userId).populate("friends");
    if (!user) return;

    const friendIds = user.friends.map((f) => f._id.toString());
    emitToUsers(io, friendIds, "friendStatusUpdate", {
      userId,
      online,
      lastSeen: online ? null : new Date(),
    });
  } catch (error) {
    console.error("Status notification error:", error);
  }
};

const socketHandler = (io) => {
  io.on("connection", (socket) => {
    socket.on("register", async (userId) => {
      try {
        if (!userId) return;

        const normalizedUserId = userId.trim();
        socket.userId = normalizedUserId;

        // Add socket to the user's set
        addSocket(normalizedUserId, socket.id);

        // If they weren't online before (first tab opened), declare online
        if (!onlineUsers.has(normalizedUserId)) {
          onlineUsers.add(normalizedUserId);
          console.log(`User ${normalizedUserId} came ONLINE`);

          await User.findByIdAndUpdate(normalizedUserId, {
            $set: { online: true, lastSeen: null },
          });

          await notifyFriendsStatus(io, normalizedUserId, true);
        }

        // Send initial online list of friends to the user
        const user = await User.findById(normalizedUserId).populate("friends");
        if (user && user.friends) {
          const onlineFriends = [];
          user.friends.forEach(friend => {
            const friendId = friend._id.toString();
            if (onlineUsers.has(friendId)) {
              onlineFriends.push({ userId: friendId, online: true, lastSeen: null });
            }
          });

          if (onlineFriends.length > 0) {
            io.to(socket.id).emit("friendsOnlineList", onlineFriends);
          }
        }
      } catch (error) {
        console.error("Error during user registration:", error.message);
      }
    });

    socket.on("sendMessage", (message) => {
      if (!message || !message.receiver) return;

      const normalizedReceiverId = message.receiver.trim();
      const senderId = typeof message.sender === 'object' ? message.sender._id?.toString() || message.sender : message.sender.toString();

      // 1. Emit to Receiver (All tabs)
      emitToUser(io, normalizedReceiverId, "receiveMessage", message);

      // 2. Emit Notification to Receiver (All tabs) - For Sidebar Update
      emitToUser(io, normalizedReceiverId, "newMessageNotification", {
        senderId: senderId,
        senderUsername: message.senderUsername || (typeof message.sender === 'object' ? message.sender.username : "Birisi"),
        content: message.content,
        timestamp: message.timestamp,
        chatId: senderId,
      });

      // 3. Emit back to Sender (All existing tabs, incase they have multiple open)
      // This ensures sent message appears on other tabs of sender too
      emitToUser(io, senderId, "receiveMessage", message);
    });

    // Friend Request Events
    socket.on("sendRequestNotification", (model) => {
      if (!model || !model.receiver) return;
      emitToUser(io, model.receiver, "receiveRequestNotification", model);
    });

    socket.on("cancelRequestNotification", (model) => {
      if (!model || !model.receiver) return;
      emitToUser(io, model.receiver, "receiveCancelRequestNotification", model);
    });

    socket.on("sendRequestAcceptedData", (model) => {
      if (!model || !model.receiver || !model.requester) return;

      // Notify both receiver and requester to refresh chat components
      emitToUser(io, model.receiver, "refreshStartChatComponent", model);
      emitToUser(io, model.requester, "refreshStartChatComponent", model);
    });

    socket.on("messageSeen", async (messageId) => {
      // Allow passing array of IDs or single ID
      const messageIds = Array.isArray(messageId) ? messageId : [messageId];

      try {
        // Logic: Find messages, update them, notify sender AND receiver
        // We'll iterate for simplicity or use updateMany
        for (const id of messageIds) {
          const updatedMessage = await Message.findByIdAndUpdate(
            id,
            { seen: true, seenAt: new Date() },
            { new: true }
          );

          if (updatedMessage) {
            const senderId = updatedMessage.sender.toString();
            const receiverId = updatedMessage.receiver.toString();

            // Notify Sender: "Your message was read"
            emitToUser(io, senderId, "messageSeenUpdate", updatedMessage);

            // Notify Receiver (Self): "I read this message" (Updates badge on other tabs)
            emitToUser(io, receiverId, "messageSeenUpdate", updatedMessage);
          }
        }
      } catch (error) {
        console.error("Error updating message seen status:", error.message);
      }
    });

    // Typing indicators
    socket.on("typingStart", (data) => {
      if (!data?.receiverId || !socket.userId) return;
      emitToUser(io, data.receiverId, "userTyping", {
        userId: socket.userId,
        isTyping: true,
      });
    });

    socket.on("typingStop", (data) => {
      if (!data?.receiverId || !socket.userId) return;
      emitToUser(io, data.receiverId, "userTyping", {
        userId: socket.userId,
        isTyping: false,
      });
    });

    socket.on("disconnect", async () => {
      if (socket.userId) {
        const userId = socket.userId;
        const isCompletelyOffline = removeSocket(userId, socket.id); // Returns true only if NO sockets left

        if (isCompletelyOffline) {
          console.log(`User ${userId} gone OFFLINE (All tabs closed)`);
          onlineUsers.delete(userId);

          try {
            await User.findByIdAndUpdate(userId, {
              $set: { online: false, lastSeen: new Date() },
            });

            await notifyFriendsStatus(io, userId, false);
          } catch (error) {
            console.error("Error during user disconnect:", error.message);
          }
        }
      }
    });
  });
};

module.exports = socketHandler;
