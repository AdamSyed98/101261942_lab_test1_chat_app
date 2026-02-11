const express = require("express");
const PrivateMessage = require("../models/PrivateMessage");
const GroupMessage = require("../models/GroupMessage");
const { auth } = require("./middleware");

const router = express.Router();

// GET /api/messages/private/:withUser  -> last 50 DMs between me and withUser
router.get("/private/:withUser", auth, async (req, res) => {
  const me = req.user.username;
  const other = req.params.withUser;

  const msgs = await PrivateMessage.find({
    $or: [
      { from_user: me, to_user: other },
      { from_user: other, to_user: me }
    ]
  })
    .sort({ _id: -1 })
    .limit(50);

  res.json(msgs.reverse());
});

// (Optional but nice) GET /api/messages/group/:room -> last 50 room msgs
router.get("/group/:room", auth, async (req, res) => {
  const room = req.params.room;
  const msgs = await GroupMessage.find({ room }).sort({ _id: -1 }).limit(50);
  res.json(msgs.reverse());
});

module.exports = router;
