const User = require("../models/User");
const Friendship = require("../models/Friendship");

const searchUser = async (req, res) => {
  const { username } = req.query;

  if (!username) {
    return res
      .status(400)
      .json({ success: false, message: "Kullanıcı adı gereklidir." });
  }

  try {
    const userId = req.user.id;

    const users = await User.find({
      username: { $regex: username, $options: "i" },
      _id: { $ne: userId }, // Kendi ID'sini hariç tutmak için
    })
      .select("_id username")
      .limit(10);

    const friendships = await Friendship.find({
      $or: [{ requester: userId }, { receiver: userId }],
    });

    const requestStatuses = {};
    friendships.forEach((friendship) => {
      if (friendship.requester.toString() === userId) {
        requestStatuses[friendship.receiver] =
          friendship.status === "pending" ? "requested" : "accepted";
      } else if (friendship.receiver.toString() === userId) {
        requestStatuses[friendship.requester] =
          friendship.status === "pending" ? "pending" : "accepted";
      }
    });

    const userResults = users.map((user) => ({
      _id: user._id,
      username: user.username,
      status: requestStatuses[user._id] || "none",
    }));
    res.status(200).json({ success: true, users: userResults });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getUserIsOnline = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("online lastSeen");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
        data: null,
      });
    }

    res.status(200).json({
      success: true,
      message: "User status received.",
      data: {
        online: user.online,
        lastSeen: user.lastSeen,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error.",
      data: null,
    });
  }
};

module.exports = { searchUser, getUserIsOnline };
