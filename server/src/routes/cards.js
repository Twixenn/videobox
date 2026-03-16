const express = require('express');
const db = require('../db');

const router = express.Router();

// GET /api/cards
router.get('/', (req, res) => {
  const cards = db.prepare(`
    SELECT c.*, p.name AS playlist_name, ps.item_index, ps.position_seconds, ps.last_watched, ps.completed
    FROM cards c
    LEFT JOIN playlists p ON c.playlist_id = p.id
    LEFT JOIN playback_state ps ON c.uid = ps.card_uid
    ORDER BY c.created_at DESC
  `).all();
  res.json(cards);
});

// GET /api/cards/:uid
router.get('/:uid', (req, res) => {
  const card = db.prepare(`
    SELECT c.*, p.name AS playlist_name, p.items AS playlist_items,
           ps.item_index, ps.position_seconds, ps.last_watched, ps.completed
    FROM cards c
    LEFT JOIN playlists p ON c.playlist_id = p.id
    LEFT JOIN playback_state ps ON c.uid = ps.card_uid
    WHERE c.uid = ?
  `).get(req.params.uid);

  if (!card) return res.status(404).json({ error: 'Card not found' });

  if (card.playlist_items) {
    card.playlist_items = JSON.parse(card.playlist_items);
  }
  res.json(card);
});

// POST /api/cards
router.post('/', (req, res) => {
  const { uid, name, playlist_id } = req.body;
  if (!uid || !name) return res.status(400).json({ error: 'uid and name are required' });

  const stmt = db.prepare('INSERT OR REPLACE INTO cards (uid, name, playlist_id) VALUES (?, ?, ?)');
  stmt.run(uid, name, playlist_id ?? null);

  const card = db.prepare('SELECT * FROM cards WHERE uid = ?').get(uid);
  res.status(201).json(card);
});

// DELETE /api/cards/:uid
router.delete('/:uid', (req, res) => {
  const info = db.prepare('DELETE FROM cards WHERE uid = ?').run(req.params.uid);
  if (info.changes === 0) return res.status(404).json({ error: 'Card not found' });
  res.status(204).end();
});

module.exports = router;
