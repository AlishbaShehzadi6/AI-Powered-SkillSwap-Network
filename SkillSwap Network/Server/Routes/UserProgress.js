const express = require('express');
const upload = require('../Services/upload.js');
const { initialiseUserProgress, calculateUserProgress, fetchUserProgress } = require('../Controllers/UserProgress.js');

const router = express.Router();

router.route('/').post(initialiseUserProgress).get(calculateUserProgress, fetchUserProgress);

module.exports = router;