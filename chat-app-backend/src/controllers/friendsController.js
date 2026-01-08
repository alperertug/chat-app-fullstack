const Friendship = require("../models/Friendship");
const User = require("../models/User");

const sendRequest = async (req, res) => {
  const senderId = req.user.id;
  const { receiverId } = req.body;

  if (!receiverId) {
    return res.status(400).json({ error: "Alıcı ID gereklidir." });
  }

  try {
    const existingRequest = await Friendship.findOne({
      requester: senderId,
      receiver: receiverId,
      status: "pending",
    });

    if (existingRequest) {
      return res
        .status(400)
        .json({ error: "Bu kullanıcıya zaten bekleyen bir isteğiniz var." });
    }

    const friendship = new Friendship({
      requester: senderId,
      receiver: receiverId,
    });

    await friendship.save();

    res.status(201).json({
      success: true,
      message: "Arkadaşlık isteği başarıyla gönderildi.",
      model: friendship,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Sunucu hatası." });
  }
};

const cancelRequest = async (req, res) => {
  const senderId = req.user.id;
  const { receiverId } = req.body;

  if (!receiverId) {
    return res.status(400).json({ error: "Alıcı ID gereklidir." });
  }

  try {
    const existingRequest = await Friendship.findOneAndDelete({
      requester: senderId,
      receiver: receiverId,
    });

    if (!existingRequest) {
      return res.status(404).json({ error: "Arkadaşlık isteği bulunamadı." });
    }

    res.status(200).json({
      success: true,
      message: "Arkadaşlık isteği geri alındı.",
      model: existingRequest,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Sunucu hatası." });
  }
};

const checkRequestStatus = async (req, res) => {
  const senderId = req.user.id;
  const { receiverId } = req.params;

  try {
    const existingRequest = await Friendship.findOne({
      requester: senderId,
      receiver: receiverId,
    });
    if (existingRequest) {
      return res.status(200).json({ status: existingRequest.status });
    }

    res.status(200).json({ status: "none" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Sunucu hatası." });
  }
};

const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const pendingFriendships = await Friendship.find({
      receiver: userId,
      status: "pending",
    });

    const notifications = await Promise.all(
      pendingFriendships.map(async (friendship) => {
        const user = await User.findById(friendship.requester).select(
          "username"
        );
        return {
          friendshipId: friendship._id,
          username: user?.username,
        };
      })
    );

    res.status(200).json({ success: true, notifications });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Sunucu hatası." });
  }
};

const acceptRequest = async (req, res) => {
  try {
    const { friendshipId } = req.body;
    const userId = req.user.id;

    if (!friendshipId) {
      return res
        .status(400)
        .json({ success: false, message: "Friendship ID gerekli." });
    }

    const friendship = await Friendship.findById(friendshipId);

    if (!friendship) {
      return res
        .status(404)
        .json({ success: false, message: "Arkadaşlık isteği bulunamadı." });
    }

    if (friendship.receiver.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Bu isteği kabul etme yetkiniz yok.",
      });
    }

    friendship.status = "accepted";
    await friendship.save();

    const requesterId = friendship.requester;

    await User.findByIdAndUpdate(userId, {
      $addToSet: { friends: requesterId }, // Tekrar eklenmesini önlemek için
    });
    await User.findByIdAndUpdate(requesterId, {
      $addToSet: { friends: userId },
    });

    res.status(200).json({
      success: true,
      message: "Arkadaşlık isteği kabul edildi ve iki taraf arkadaş oldu.",
      model: friendship,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Sunucu hatası." });
  }
};

const rejectRequest = async (req, res) => {
  try {
    const friendshipId = req.body.friendshipId;

    await Friendship.findByIdAndDelete(friendshipId);

    res.status(200).json({ success: true, message: "İstek reddedildi." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Sunucu hatası." });
  }
};

const getFriends = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).populate(
      "friends",
      "username email"
    );

    if (!user) {
      return res.status(404).json({ message: "Kullanıcı bulunamadı." });
    }

    return res.status(200).json({
      success: true,
      message: "Arkadaşlar başarılı şekilde alındı.",
      users: user.friends,
    });
  } catch (error) {
    console.error("Arkadaşlar alınırken hata oluştu:", error);
    return res.status(500).json({ message: "Bir hata oluştu." });
  }
};

module.exports = {
  sendRequest,
  cancelRequest,
  checkRequestStatus,
  getNotifications,
  acceptRequest,
  rejectRequest,
  getFriends,
};
