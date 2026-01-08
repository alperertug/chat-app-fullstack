const Message = require("../models/Message");
const mongoose = require("mongoose");

const getMessagesByFriendId = async (req, res) => {
  const { friendId } = req.params;
  const userId = req.user.id;

  try {
    const messages = await Message.find({
      $or: [
        { sender: userId, receiver: friendId },
        { sender: friendId, receiver: userId },
      ],
    }).sort({ timestamp: 1 });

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
    const message = await Message.create({
      sender,
      receiver,
      content,
      timestamp: new Date(),
    });

    // Populate sender info for socket notification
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
    if (!mongoose.Types.ObjectId.isValid(req.user.id)) {
      return res.status(400).send("Invalid user ID.");
    }
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const chats = await Message.aggregate([
      {
        $match: {
          $or: [{ sender: userId }, { receiver: userId }],
        },
      },
      {
        $sort: { timestamp: -1 },
      },
      {
        $group: {
          _id: {
            $cond: [
              { $lt: ["$sender", "$receiver"] },
              { sender: "$sender", receiver: "$receiver" },
              { sender: "$receiver", receiver: "$sender" },
            ],
          },
          lastMessage: { $first: "$$ROOT" },
        },
      },
      {
        $project: {
          _id: 0,
          friendId: {
            $cond: [
              { $eq: ["$_id.sender", userId] },
              "$_id.receiver",
              "$_id.sender",
            ],
          },
          lastMessage: {
            content: "$lastMessage.content",
            timestamp: "$lastMessage.timestamp",
            sender: "$lastMessage.sender",
            seen: "$lastMessage.seen",
          },
        },
      },
    ]);

    const populatedChats = await Message.populate(chats, {
      path: "friendId",
      select: "username",
      model: "User",
    });

    const formattedChats = populatedChats.map((chat) => ({
      friendId: chat.friendId._id.toString(),
      friendUsername: chat.friendId.username,
      lastMessage: chat.lastMessage
        ? {
            content: chat.lastMessage.content,
            timestamp: chat.lastMessage.timestamp,
            sender: chat.lastMessage.sender.toString(),
            seen: chat.lastMessage.seen,
          }
        : null,
    }));

    res.status(200).json({ success: true, chats: formattedChats });
  } catch (error) {
    console.error("Error fetching chats:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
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
};
