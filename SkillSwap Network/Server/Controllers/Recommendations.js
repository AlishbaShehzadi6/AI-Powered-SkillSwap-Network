const mongoose = require('../Configuration/Mongo-Config');
const UserCollection = require('../Models/Users');
const { GridFSBucket } = require("mongodb");
const stream = require("stream");

let UserBucket;
const conn = mongoose.connection;

conn.once("open", () => {
  UserBucket = new GridFSBucket(conn.db, { bucketName: "user-media" });
});

const getSuggestedUsers = async (req, res) => {
    try {
        const userId = req.userId;
        const user = await UserCollection.findById(userId);
        if (!user) return res.status(404).json({ type: 'error', message: 'User not found!' });

        const suggestedUsers = await UserCollection.find({
            _id: { $ne: userId, $nin: user.following },
            $or: [
                { offeredSkills: { $in: user.desiredSkills } },
                { desiredSkills: { $in: user.offeredSkills } },
            ],
        }).populate("followers", "profilePicture username")
          .populate("following", "profilePicture username")
          .select("-__v -bannedDuration -password").limit(10);

        return res.json({ type: "success", suggestedUsers, message: "Suggested users retrieved successfully." });
    } catch (err) {
        return res.status(500).json({ type: 'error', message: err.message });
    }
};

const getUsersByNameOrEmail = async (req, res) => {
    try {
        const userId = req.userId;
        const { searchQuery } = req.params;

        const searchRegex = new RegExp(searchQuery, 'i'); // 'i' = case-insensitive

        const users = await UserCollection.find({
            _id: { $ne: userId }, // exclude self
            $or: [
                { username: { $regex: searchRegex } },
                { email: { $regex: searchRegex } },
            ],
        })
        .select("_id username profilePicture")
        .limit(10);

        return res.json({ type: "success", users, message: "Users matching search query retrieved successfully." });
    } catch (err) {
        return res.status(500).json({ type: 'error', message: err.message });
    }
};

module.exports = { getSuggestedUsers, getUsersByNameOrEmail };