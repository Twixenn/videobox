import express, { Request, Response } from 'express';
import db from '../db';

const router = express.Router();

interface PlaylistRow {
  id: number;
  name: string;
  items: string;
  created_at: string;
}

// GET /api/playlists
router.get('/', (_req: Request, res: Response) => {
  const playlists = db.prepare('SELECT * FROM playlists ORDER BY created_at DESC').all() as PlaylistRow[];
  res.json(playlists.map((p) => ({ ...p, items: JSON.parse(p.items) })));
});

// GET /api/playlists/:id
router.get('/:id', (req: Request, res: Response) => {
  const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id) as PlaylistRow | undefined;
  if (!playlist) return res.status(404).json({ error: 'Playlist not found' });
  return res.json({ ...playlist, items: JSON.parse(playlist.items) });
});

// POST /api/playlists
router.post('/', (req: Request, res: Response) => {
  const { name, items = [] } = req.body as { name?: string; items?: unknown[] };
  if (!name) return res.status(400).json({ error: 'name is required' });

  const info = db.prepare('INSERT INTO playlists (name, items) VALUES (?, ?)').run(name, JSON.stringify(items));

  const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(info.lastInsertRowid) as PlaylistRow;
  return res.status(201).json({ ...playlist, items: JSON.parse(playlist.items) });
});

// PUT /api/playlists/:id
router.put('/:id', (req: Request, res: Response) => {
  const playlist = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id) as PlaylistRow | undefined;
  if (!playlist) return res.status(404).json({ error: 'Playlist not found' });

  const { name, items } = req.body as { name?: string; items?: unknown[] };
  db.prepare('UPDATE playlists SET name = ?, items = ? WHERE id = ?').run(
    name ?? playlist.name,
    items !== undefined ? JSON.stringify(items) : playlist.items,
    req.params.id,
  );

  const updated = db.prepare('SELECT * FROM playlists WHERE id = ?').get(req.params.id) as PlaylistRow;
  return res.json({ ...updated, items: JSON.parse(updated.items) });
});

// DELETE /api/playlists/:id
router.delete('/:id', (req: Request, res: Response) => {
  const info = db.prepare('DELETE FROM playlists WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Playlist not found' });
  return res.status(204).end();
});

export default router;
