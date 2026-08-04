const express = require("express");
const router = express.Router();
const chatbotCtrl = require("../controllers/chatbot");

// POST /api/chat
router.post("/", chatbotCtrl.handleChat);

module.exports = router;
