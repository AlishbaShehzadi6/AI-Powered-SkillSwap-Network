const express = require("express");
const router = express.Router();
const { 
    getNotificationsByUserId, sendSessionInitiationNotifications
} = require("../Controllers/Notification");

router.get("/", getNotificationsByUserId);
router.post("/notify-interested-users-for-session", sendSessionInitiationNotifications);

module.exports = router;