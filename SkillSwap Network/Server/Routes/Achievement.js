const express = require('express');
const router = express.Router();
const { addAchievement, getAllAchievements } = require('../Controllers/Achievement.js');

router.route('/').post(addAchievement).get(getAllAchievements);

module.exports = router;
