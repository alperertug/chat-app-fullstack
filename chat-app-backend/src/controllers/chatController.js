const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const mongoose = require("mongoose");

// Helper to find or create a conversation
const findOrCreateConversation = async (userId, friendId) => {
  // Try to find existing conversation
  let conversation = await Conversation.findOne({
    participants: { $all: [userId, friendId] },
  });

  // If not found, create new one
  if (!conversation) {
    conversation = await Conversation.create({
      participants: [userId, friendId],
      lastMessage: null,
      clearedAt: {},
    });
  }

  return conversation;
};

const getMessagesByFriendId = async (req, res) => {
  const { friendId } = req.params;
  const userId = req.user.id;

  try {
    const conversation = await Conversation.findOne({
      participants: { $all: [userId, friendId] },
    });

    if (!conversation) {
      return res.status(200).json({ success: true, messages: [] });
    }

    // Reset unread count for current user
    if (conversation.unreadCounts && conversation.unreadCounts.get(userId) > 0) {
      conversation.unreadCounts.set(userId, 0);
      conversation.markModified("unreadCounts");
      await conversation.save();
    }

    // Filter messages: Conversation match + Not deleted
    const filter = { conversationId: conversation._id };

    if (conversation.clearedAt) {
      const myClearedTime = conversation.clearedAt.get(userId);
      if (myClearedTime) {
        filter.timestamp = { $gt: myClearedTime };
      }
    }

    const messages = await Message.find(filter)
      .sort({ timestamp: 1 })
      .populate("sender", "username")
      .populate("receiver", "username");

    res.status(200).json({ success: true, messages });
  } catch (error) {
    console.error("Error fetching messages:", error.message);
    res.status(500).json({ success: false, error: "Mesajlar alınamadı" });
  }
};

const createMessage = async (req, res) => {
  const { receiver, content } = req.body;
  const sender = req.user.id;

  try {
    // 1. Find or Create Conversation
    const conversation = await findOrCreateConversation(sender, receiver);

    // 2. Create Message linked to Conversation
    const message = await Message.create({
      conversationId: conversation._id,
      sender,
      receiver,
      content,
      timestamp: new Date(),
    });

    // 3. Update Conversation Last Message & Unread Count
    conversation.lastMessage = {
      content,
      sender,
      timestamp: message.timestamp,
      seen: false,
    };

    // Increment unread count for receiver
    const currentCount = conversation.unreadCounts ? (conversation.unreadCounts.get(receiver) || 0) : 0;
    if (!conversation.unreadCounts) conversation.unreadCounts = new Map();
    conversation.unreadCounts.set(receiver, currentCount + 1);

    conversation.markModified("lastMessage");
    conversation.markModified("unreadCounts");
    await conversation.save();

    // 4. Populate for response/socket
    const populatedMessage = await Message.findById(message._id)
      .populate("sender", "username")
      .populate("receiver", "username");

    res.status(201).json({ success: true, createdMessage: populatedMessage });
  } catch (error) {
    console.error("Error saving message:", error.message);
    res.status(500).json({ success: false, error: "Mesaj kaydedilemedi" });
  }
};

const getChatList = async (req, res) => {
  try {
    const userId = req.user.id;

    // Fetch conversations participated by user, sorted by updated time
    const conversations = await Conversation.find({
      participants: userId,
      lastMessage: { $ne: null } // Only show chats with messages
    })
      .sort({ updatedAt: -1 })
      .populate("participants", "username email online lastSeen") // Populate friend info
      .lean();

    const formattedChats = conversations
      .map((conv) => {
        // Identify friend
        const friend = conv.participants.find(
          (p) => p._id.toString() !== userId
        );

        if (!friend) return null; // Should not happen

        // Check deletion status
        const myClearedTime = conv.clearedAt ? conv.clearedAt[userId] : null;
        if (
          myClearedTime &&
          conv.lastMessage &&
          new Date(conv.lastMessage.timestamp) <= new Date(myClearedTime)
        ) {
          return null; // Don't show this chat (it was cleared and no new messages)
        }

        return {
          friendId: friend._id,
          friendUsername: friend.username,
          lastMessage: conv.lastMessage,
          unreadCount: conv.unreadCounts ? (conv.unreadCounts[userId] || 0) : 0,
        };
      })
      .filter((chat) => chat !== null);

    res.status(200).json({ success: true, chats: formattedChats });
  } catch (error) {
    console.error("Error fetching chats:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const deleteChat = async (req, res) => {
  const { friendId } = req.params;
  const userId = req.user.id;

  try {
    await Conversation.findOneAndUpdate(
      { participants: { $all: [userId, friendId] } },
      {
        $set: { [`clearedAt.${userId}`]: new Date() },
      }
    );

    res.status(200).json({ success: true, message: "Sohbet temizlendi" });
  } catch (error) {
    console.error("Error deleting chat:", error);
    res.status(500).json({ success: false, error: "Sohbet silinemedi" });
  }
};

const messageSeen = async (req, res) => {
  const messageId = req.params.id;

  try {
    const updatedMessage = await Message.findByIdAndUpdate(
      messageId,
      { seen: true, seenAt: new Date() },
      { new: true }
    );

    // Also update conversation if this was the last message
    if (updatedMessage) {
      // Optimization: We could check if this msg ID matches conversation.lastMessage
      // For now, simpler to just skip or do a lightweight update if needed.
      // Let's keep it simple.
    }

    if (!updatedMessage) {
      return res
        .status(404)
        .json({ success: false, error: "Mesaj bulunamadı" });
    }

    res.status(200).json({ success: true, updatedMessage });
  } catch (error) {
    console.error("Error updating message seen status:", error.message);
    res.status(500).json({ success: false, error: "Mesaj güncellenemedi" });
  }
};

module.exports = {
  getMessagesByFriendId,
  createMessage,
  getChatList,
  messageSeen,
  deleteChat,
};
