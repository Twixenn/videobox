import express, { Request, Response } from 'express';
import db from '../db';

const router = express.Router();

// GET /api/cards
router.get('/', (_req: Request, res: Response) => {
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
router.get('/:uid', (req: Request, res: Response) => {
  const card = db.prepare(`
    SELECT c.*, p.name AS playlist_name, p.items AS playlist_items,
           ps.item_index, ps.position_seconds, ps.last_watched, ps.completed
    FROM cards c
    LEFT JOIN playlists p ON c.playlist_id = p.id
    LEFT JOIN playback_state ps ON c.uid = ps.card_uid
    WHERE c.uid = ?
  `).get(req.params.uid) as Record<string, unknown> | undefined;

  if (!card) return res.status(404).json({ error: 'Card not found' });

  if (card.playlist_items) {
    card.playlist_items = JSON.parse(card.playlist_items as string);
  }
  return res.json(card);
});

// POST /api/cards
router.post('/', (req: Request, res: Response) => {
  const { uid, name, playlist_id } = req.body as { uid?: string; name?: string; playlist_id?: number };
  if (!uid || !name) return res.status(400).json({ error: 'uid and name are required' });

  db.prepare('INSERT OR REPLACE INTO cards (uid, name, playlist_id) VALUES (?, ?, ?)').run(uid, name, playlist_id ?? null);

  const card = db.prepare('SELECT * FROM cards WHERE uid = ?').get(uid);
  return res.status(201).json(card);
});

// DELETE /api/cards/:uid
router.delete('/:uid', (req: Request, res: Response) => {
  const info = db.prepare('DELETE FROM cards WHERE uid = ?').run(req.params.uid);
  if (info.changes === 0) return res.status(404).json({ error: 'Card not found' });
  return res.status(204).end();
});

export default router;
