const express = require('express');
const { createRoom, joinRoom } = require('../Controllers/Room.js');

const router = express.Router();

router.post('/create-room', createRoom);
router.put('/join-room/:sessionId', joinRoom);

module.exports = router;