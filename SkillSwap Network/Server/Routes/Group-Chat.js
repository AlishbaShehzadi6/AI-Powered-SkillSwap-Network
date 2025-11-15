const express = require("express");
const router = express.Router();
const { createGroupChat, getAllGroupChatsByUser, addGroupChatToFavourites, removeGroupChatFromFavourites } = require("../Controllers/Group-Chat.js");

router.route("/")
    .post(createGroupChat)
    .get(getAllGroupChatsByUser);

router.patch('/add-group-chat-to-favourites/:chatId', addGroupChatToFavourites);
router.patch('/remove-group-chat-from-favourites/:chatId', removeGroupChatFromFavourites);

module.exports = router;