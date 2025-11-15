const router = require("express").Router();
const { getSuggestedUsers, getUsersByNameOrEmail } = require("../controllers/Recommendations.js");

router.route("/suggested-users").get(getSuggestedUsers);
router.route("/fetch-users-by-name-or-email/:searchQuery").get(getUsersByNameOrEmail);

module.exports = router;