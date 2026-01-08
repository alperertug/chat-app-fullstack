const express = require("express");
const verifyToken = require("../middleware/authMiddleware");
const router = express.Router();
const {
  sendRequest,
  cancelRequest,
  checkRequestStatus,
  getNotifications,
  acceptRequest,
  rejectRequest,
  getFriends,
} = require("../controllers/friendsController");

router.get("/getUserFriends", verifyToken, getFriends);

router.post("/send-request", verifyToken, sendRequest);

router.delete("/cancel-request", verifyToken, cancelRequest);

router.post("/accept", verifyToken, acceptRequest);

router.post("/reject", verifyToken, rejectRequest);

router.get("/request-status/:receiverId", verifyToken, checkRequestStatus);

router.get("/notifications", verifyToken, getNotifications);

module.exports = router;
