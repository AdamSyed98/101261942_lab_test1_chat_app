const express = require("express");
const User = require("../models/User");
const { auth } = require("./middleware");

const router = express.Router();

// GET /api/users  -> list users (for DM dropdown)
router.get("/", auth, async (req, res) => {
  const users = await User.find({}, { _id: 0, username: 1 }).sort({ username: 1 });
  res.json(users.map(u => u.username));
});

module.exports = router;
