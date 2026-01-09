const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const {
  getMessagesByFriendId,
  createMessage,
  getChatList,
  messageSeen,
  deleteChat,
} = require("../controllers/chatController");

router.get("/:friendId", verifyToken, getMessagesByFriendId);

router.post("/", verifyToken, createMessage);

router.patch("/seen/:id", verifyToken, messageSeen);

router.delete("/delete/:friendId", verifyToken, deleteChat);

router.get("/list/getChatList", verifyToken, getChatList);

module.exports = router;
