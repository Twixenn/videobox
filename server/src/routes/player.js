const express = require('express');
const db = require('../db');
const playerService = require('../services/player');

const router = express.Router();

// POST /api/player/play/:uid – start playback for a card
router.post('/play/:uid', async (req, res) => {
  const card = db.prepare(`
    SELECT c.*, p.items AS playlist_items, ps.item_index, ps.position_seconds
    FROM cards c
    LEFT JOIN playlists p ON c.playlist_id = p.id
    LEFT JOIN playback_state ps ON c.uid = ps.card_uid
    WHERE c.uid = ?
  `).get(req.params.uid);

  if (!card) return res.status(404).json({ error: 'Card not found' });
  if (!card.playlist_id) return res.status(400).json({ error: 'Card has no playlist assigned' });

  const items = JSON.parse(card.playlist_items || '[]');
  if (items.length === 0) return res.status(400).json({ error: 'Playlist is empty' });

  const itemIndex = card.item_index ?? 0;
  const positionSeconds = card.position_seconds ?? 0;
  const item = items[itemIndex];

  if (!item) return res.status(400).json({ error: 'Invalid item index in playlist' });

  try {
    await playerService.play({ uid: card.uid, url: item.url, positionSeconds });
    res.json({ status: 'playing', item, itemIndex, positionSeconds });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/player/pause
router.post('/pause', async (req, res) => {
  try {
    const position = await playerService.pause();
    res.json({ status: 'paused', position_seconds: position });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/player/rewind/:uid – reset position to 0
router.post('/rewind/:uid', (req, res) => {
  const card = db.prepare('SELECT uid FROM cards WHERE uid = ?').get(req.params.uid);
  if (!card) return res.status(404).json({ error: 'Card not found' });

  db.prepare(`
    INSERT INTO playback_state (card_uid, item_index, position_seconds, completed)
    VALUES (?, 0, 0, 0)
    ON CONFLICT(card_uid) DO UPDATE SET item_index = 0, position_seconds = 0, completed = 0
  `).run(req.params.uid);

  res.json({ status: 'rewound', card_uid: req.params.uid });
});

// GET /api/history
router.get('/history', (req, res) => {
  const history = db.prepare(`
    SELECT ps.*, c.name AS card_name, p.name AS playlist_name
    FROM playback_state ps
    JOIN cards c ON ps.card_uid = c.uid
    LEFT JOIN playlists p ON c.playlist_id = p.id
    ORDER BY ps.last_watched DESC
  `).all();
  res.json(history);
});

module.exports = router;
