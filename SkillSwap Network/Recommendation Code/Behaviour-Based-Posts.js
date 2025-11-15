const User = require('../models/User');
const Post = require('../models/Post');
const mongoose = require('mongoose');

async function getBehaviorBasedRecommendations(currentUserId, limit = 10) {
  try {
    // 1. Get all post IDs the current user has interacted with
    const userInteractedPosts = await Post.find({
      $or: [
        { likes: currentUserId },
        { comments: { $elemMatch: { user: currentUserId } } },
        { views: { $elemMatch: { user: currentUserId } } },
        { sharedBy: currentUserId }
      ]
    }, '_id');

    const interactedPostIds = userInteractedPosts.map(p => p._id);

    // 2. Find other users who also interacted with those posts
    const similarUsers = await Post.aggregate([
      { $match: { _id: { $in: interactedPostIds } } },
      {
        $project: {
          interactedUsers: {
            $setUnion: [
              "$likes",
              "$comments.user",
              "$views.user",
              "$sharedBy"
            ]
          }
        }
      },
      { $unwind: "$interactedUsers" },
      { $match: { interactedUsers: { $ne: mongoose.Types.ObjectId(currentUserId) } } },
      {
        $group: {
          _id: null,
          users: { $addToSet: "$interactedUsers" }
        }
      }
    ]);

    const similarUserIds = similarUsers[0]?.users || [];

    // 3. Get posts those similar users interacted with (but current user hasn't seen)
    const recommendedPosts = await Post.find({
      $or: [
        { likes: { $in: similarUserIds } },
        { comments: { $elemMatch: { user: { $in: similarUserIds } } } },
        { views: { $elemMatch: { user: { $in: similarUserIds } } } },
        { sharedBy: { $in: similarUserIds } }
      ],
      _id: { $nin: interactedPostIds }
    })
    .sort({ createdAt: -1 }) // recent ones first
    .limit(limit);

    return recommendedPosts;

  } catch (error) {
    console.error("Error in behavior-based recommendation:", error);
    return [];
  }
}
