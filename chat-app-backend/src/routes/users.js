const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const {
  searchUser,
  getUserIsOnline,
} = require("../controllers/usersController");

router.get("/search", verifyToken, searchUser);

router.get("/isOnline/:id", verifyToken, getUserIsOnline);

module.exports = router;
