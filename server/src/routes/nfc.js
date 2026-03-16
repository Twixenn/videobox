const express = require('express');
const nfcService = require('../services/nfc');

const router = express.Router();

// POST /api/nfc/program-mode – puts the reader in program mode
// The next card scanned will be returned via response (polling) or Socket.io event
router.post('/program-mode', (req, res) => {
  nfcService.enterProgramMode();
  res.json({ status: 'waiting', message: 'Place a card on the reader to get its UID' });
});

// DELETE /api/nfc/program-mode – cancel program mode
router.delete('/program-mode', (req, res) => {
  nfcService.exitProgramMode();
  res.json({ status: 'idle' });
});

module.exports = router;
