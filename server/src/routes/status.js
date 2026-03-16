const express = require('express');
const playerService = require('../services/player');
const nfcService = require('../services/nfc');

const router = express.Router();

// GET /api/status
router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    player: playerService.getStatus(),
    nfc: nfcService.getStatus(),
    uptime: process.uptime(),
  });
});

module.exports = router;
