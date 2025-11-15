const mongoose = require("../Configuration/Mongo-Config.js");
const { GroupChatCollection, GroupMessageCollection, GroupEventCollection } = require("../Models/Group-Chat.js");
const UserCollection = require("../Models/Users.js");

const createGroupChat = async (req, res) => {
  try {
    const myUserId = req.userId;
    const groupData = req.body;

    if (!mongoose.Types.ObjectId.isValid(myUserId))
      return res.status(400).json({ type: "error", message: "The user id is invalid." });

    if (!groupData.participants.includes(myUserId))
      groupData.participants.push(myUserId);

    const groupChat = await GroupChatCollection.create(groupData); // Create group chat

    // Log 'added' events for all participants except the creator
    const participantIds = groupData.participants.filter(
      id => id !== myUserId && mongoose.Types.ObjectId.isValid(id)
    );

    const groupEvents = participantIds.map(userId => ({
      group: groupChat._id,
      sender: myUserId,
      target: userId,
      eventType: 'added',
      meta: { message: `User added to group` }
    }));

    await GroupEventCollection.insertMany(groupEvents);
    return res.status(201).json({ type: "success", message: "Chat created successfully!", groupChat });
  } catch (error) {
    console.error("createGroupChat error:", error);
    return res.status(500).json({ type: "error", message: "Internal server error!" });
  }
};

const getAllGroupChatsByUser = async (req, res) => {
  try {
      const user = req.userId;

      if (!user)
          return res.status(400).json({ type: "warning", message: "User ID is required." });

      const groupChats = await GroupChatCollection.find({ participants: user }).sort({ updatedAt: -1 })
          .populate("admin", "username profilePicture")
          .populate("participants", "username profilePicture")
          .lean();
        
      const messagesPromises = groupChats.map(async chat => {
          const msgId = chat.lastMessage?.[user];
          if (msgId) {
              const message = await GroupMessageCollection.findById(msgId, "content sender createdAt")
              .populate("sender", "username").lean();
              chat.lastMessage = message || null;
          } else {
              chat.lastMessage = null;
          }

          return chat;
      });

      const resolvedChats = await Promise.all(messagesPromises);

      return res.status(200).json({ type: "success", message: "All Chats retrieved successfully!", groupChats: resolvedChats });
  } catch (error) {
      return res.status(500).json({ type: "error", message: "Failed to fetch chats." });
  }
};

const addGroupChatToFavourites = async (req, res) => {
  const userId = req.userId;
  const { chatId } = req.params;

  try {
    const group = await GroupChatCollection.findById(chatId);

    if (!group)
      return res.status(404).json({ type: 'error', message: 'Group chat not found.' });

    group.isFavourite.set(userId.toString(), true);
    await group.save();

    res.status(200).json({ type: "info", message: `Chat added to the favourites list.` });
  } catch (error) {
    console.error('Error adding to favourites:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};


const removeGroupChatFromFavourites = async (req, res) => {
  const userId = req.userId;
  const { chatId } = req.params;

  try {
    const group = await GroupChatCollection.findById(chatId);

    if (!group) {
      return res.status(404).json({ message: 'Group chat not found.' });
    }

    group.isFavourite.set(userId.toString(), false);
    await group.save();

    res.status(200).json({ type: "info", message: `Chat removed from the favourites list.` });
  } catch (error) {
    console.error('Error removing from favourites:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = {  createGroupChat, getAllGroupChatsByUser, addGroupChatToFavourites, removeGroupChatFromFavourites };