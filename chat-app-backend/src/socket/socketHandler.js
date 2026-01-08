const Message = require("../models/Message");
const User = require("../models/User");

const userSocketMap = new Map();
const onlineUsers = new Set();

// Helper function to emit message to a user by their userId
const emitToUser = (io, userSocketMap, userId, eventName, data) => {
  const normalizedUserId = userId.trim();
  const socketId = userSocketMap.get(normalizedUserId);

  if (socketId) {
    io.to(socketId).emit(eventName, data);
    return true;
  } else {
    console.log(`User with ID ${normalizedUserId} is not connected.`);
    return false;
  }
};

// Helper function to emit message to multiple users
const emitToUsers = (io, userSocketMap, userIds, eventName, data) => {
  userIds.forEach((userId) => {
    emitToUser(io, userSocketMap, userId, eventName, data);
  });
};

// Helper function to notify friends about user status change
const notifyFriendsStatus = async (io, userSocketMap, userId, online) => {
  try {
    const user = await User.findById(userId).populate("friends");
    if (!user) {
      console.error(`User with ID ${userId} not found.`);
      return;
    }

    const friendIds = user.friends.map((f) => f._id.toString());
    emitToUsers(io, userSocketMap, friendIds, "friendStatusUpdate", {
      userId,
      online,
      lastSeen: online ? null : new Date(),
    });
  } catch (error) {
    console.error("Status notification error:", error);
  }
};

// Helper function to validate and send notification to receiver
const sendNotificationToReceiver = (
  io,
  userSocketMap,
  model,
  eventName,
  errorMessage
) => {
  if (!model || !model.receiver) {
    console.error(errorMessage);
    return;
  }

  emitToUser(io, userSocketMap, model.receiver, eventName, model);
};

const socketHandler = (io) => {
  io.on("connection", (socket) => {
    // console.log(`User connected: ${socket.id}`);

    socket.on("register", async (userId) => {
      try {
        if (!userId) {
          console.error("Register event received without userId.");
          return;
        }

        const normalizedUserId = userId.trim();
        userSocketMap.set(normalizedUserId, socket.id);
        socket.userId = normalizedUserId;
        console.log(`User registered with ID: ${normalizedUserId}`);

        onlineUsers.add(normalizedUserId);

        await User.findByIdAndUpdate(normalizedUserId, {
          $set: { online: true, lastSeen: null },
        });

        await notifyFriendsStatus(io, userSocketMap, normalizedUserId, true);
      } catch (error) {
        console.error("Error during user registration:", error.message);
      }
    });

    socket.on("sendMessage", (message) => {
      if (!message || !message.receiver) {
        console.error("sendMessage event received with invalid message object.");
        return;
      }

      const normalizedReceiverId = message.receiver.trim();
      const receiverSocketId = userSocketMap.get(normalizedReceiverId);

      if (receiverSocketId) {
        // Send message notification
        io.to(receiverSocketId).emit("receiveMessage", message);
        // Send new message notification for chat list update
        const senderId = typeof message.sender === 'object' ? message.sender._id?.toString() || message.sender : message.sender.toString();
        io.to(receiverSocketId).emit("newMessageNotification", {
          senderId: senderId,
          senderUsername: message.senderUsername || (typeof message.sender === 'object' ? message.sender.username : "Birisi"),
          content: message.content,
          timestamp: message.timestamp,
          chatId: senderId,
        });
      } else {
        console.log(
          `Receiver with ID ${normalizedReceiverId} is not connected.`
        );
      }
    });

    // Typing indicator events
    socket.on("typingStart", (data) => {
      if (!data || !data.receiverId) {
        console.error("typingStart event received with invalid data.");
        return;
      }

      const normalizedReceiverId = data.receiverId.trim();
      const receiverSocketId = userSocketMap.get(normalizedReceiverId);

      if (receiverSocketId && socket.userId) {
        io.to(receiverSocketId).emit("userTyping", {
          userId: socket.userId,
          isTyping: true,
        });
      }
    });

    socket.on("typingStop", (data) => {
      if (!data || !data.receiverId) {
        console.error("typingStop event received with invalid data.");
        return;
      }

      const normalizedReceiverId = data.receiverId.trim();
      const receiverSocketId = userSocketMap.get(normalizedReceiverId);

      if (receiverSocketId && socket.userId) {
        io.to(receiverSocketId).emit("userTyping", {
          userId: socket.userId,
          isTyping: false,
        });
      }
    });

    socket.on("sendRequestNotification", (model) => {
      sendNotificationToReceiver(
        io,
        userSocketMap,
        model,
        "receiveRequestNotification",
        "sendRequestNotification event received with invalid message object."
      );
    });

    socket.on("cancelRequestNotification", (model) => {
      sendNotificationToReceiver(
        io,
        userSocketMap,
        model,
        "receiveCancelRequestNotification",
        "cancelRequestNotification event received with invalid message object."
      );
    });

    socket.on("sendRequestAcceptedData", (model) => {
      if (!model || !model.receiver || !model.requester) {
        console.error(
          "sendRequestAcceptedData event received with invalid message object."
        );
        return;
      }

      // Notify both receiver and requester
      emitToUser(
        io,
        userSocketMap,
        model.receiver,
        "refreshStartChatComponent",
        model
      );
      emitToUser(
        io,
        userSocketMap,
        model.requester,
        "refreshStartChatComponent",
        model
      );
    });

    socket.on("messageSeen", async (messageId) => {
      try {
        const updatedMessage = await Message.findByIdAndUpdate(
          messageId,
          { seen: true, seenAt: new Date() },
          { new: true }
        );

        if (!updatedMessage) {
          console.error(`Message with ID ${messageId} not found.`);
          return;
        }

        const senderId = updatedMessage.sender.toString();
        emitToUser(io, userSocketMap, senderId, "messageSeenUpdate", updatedMessage);
      } catch (error) {
        console.error("Error updating message seen status:", error.message);
      }
    });

    socket.on("disconnect", async () => {
      console.log(`User disconnected: ${socket.id}`);
      if (socket.userId) {
        const userId = socket.userId;
        userSocketMap.delete(userId);
        console.log(`User with ID ${userId} removed from userSocketMap.`);

        onlineUsers.delete(userId);

        try {
          await User.findByIdAndUpdate(userId, {
            $set: { online: false, lastSeen: new Date() },
          });

          await notifyFriendsStatus(io, userSocketMap, userId, false);
        } catch (error) {
          console.error("Error during user disconnect:", error.message);
        }
      }
    });
  });
};

module.exports = socketHandler;
