const express = require('express');
const db = require('../db');

const router = express.Router();

// GET /api/playlists
router.get('/', (req, res) => {
  const playlists = db.prepare('SELECT * FROM playlists ORDER BY created_at DESC').all();
  res.json(playlists.map(p => ({ ...p, items: JSON.parse(p.items) })));
});

// GET /api/playlists/:id
router.get('/:id', (req, res) => {
  const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id);
  if (!playlist) return res.status(404).json({ error: 'Playlist not found' });
  res.json({ ...playlist, items: JSON.parse(playlist.items) });
});

// POST /api/playlists
router.post('/', (req, res) => {
  const { name, items = [] } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });

  const stmt = db.prepare('INSERT INTO playlists (name, items) VALUES (?, ?)');
  const info = stmt.run(name, JSON.stringify(items));

  const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ ...playlist, items: JSON.parse(playlist.items) });
});

// PUT /api/playlists/:id
router.put('/:id', (req, res) => {
  const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id);
  if (!playlist) return res.status(404).json({ error: 'Playlist not found' });

  const { name, items } = req.body;
  db.prepare('UPDATE playlists SET name = ?, items = ? WHERE id = ?').run(
    name ?? playlist.name,
    items !== undefined ? JSON.stringify(items) : playlist.items,
    req.params.id
  );

  const updated = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id);
  res.json({ ...updated, items: JSON.parse(updated.items) });
});

// DELETE /api/playlists/:id
router.delete('/:id', (req, res) => {
  const info = db.prepare('DELETE FROM playlists WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Playlist not found' });
  res.status(204).end();
});

module.exports = router;
