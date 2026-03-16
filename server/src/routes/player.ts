import express, { Request, Response } from 'express';
import db from '../db';
import * as playerService from '../services/player';

const router = express.Router();

interface CardRow {
  uid: string;
  playlist_id: number | null;
  playlist_items: string | null;
  item_index: number | null;
  position_seconds: number | null;
}

interface PlaylistItem {
  url: string;
  [key: string]: unknown;
}

// POST /api/player/play/:uid – start playback for a card
router.post('/play/:uid', async (req: Request, res: Response) => {
  const card = db.prepare(`
    SELECT c.*, p.items AS playlist_items, ps.item_index, ps.position_seconds
    FROM cards c
    LEFT JOIN playlists p ON c.playlist_id = p.id
    LEFT JOIN playback_state ps ON c.uid = ps.card_uid
    WHERE c.uid = ?
  `).get(req.params.uid) as CardRow | undefined;

  if (!card) return res.status(404).json({ error: 'Card not found' });
  if (!card.playlist_id) return res.status(400).json({ error: 'Card has no playlist assigned' });

  const items: PlaylistItem[] = JSON.parse(card.playlist_items || '[]');
  if (items.length === 0) return res.status(400).json({ error: 'Playlist is empty' });

  const itemIndex = card.item_index ?? 0;
  const positionSeconds = card.position_seconds ?? 0;
  const item = items[itemIndex];

  if (!item) return res.status(400).json({ error: 'Invalid item index in playlist' });

  try {
    await playerService.play({ uid: card.uid, url: item.url, positionSeconds });
    return res.json({ status: 'playing', item, itemIndex, positionSeconds });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return res.status(500).json({ error: message });
  }
});

// POST /api/player/pause
router.post('/pause', async (_req: Request, res: Response) => {
  try {
    const position = await playerService.pause();
    res.json({ status: 'paused', position_seconds: position });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: message });
  }
});

// POST /api/player/rewind/:uid – reset position to 0
router.post('/rewind/:uid', (req: Request, res: Response) => {
  const card = db.prepare('SELECT uid FROM cards WHERE uid = ?').get(req.params.uid);
  if (!card) return res.status(404).json({ error: 'Card not found' });

  db.prepare(`
    INSERT INTO playback_state (card_uid, item_index, position_seconds, completed)
    VALUES (?, 0, 0, 0)
    ON CONFLICT(card_uid) DO UPDATE SET item_index = 0, position_seconds = 0, completed = 0
  `).run(req.params.uid);

  return res.json({ status: 'rewound', card_uid: req.params.uid });
});

// GET /api/player/history
router.get('/history', (_req: Request, res: Response) => {
  const history = db.prepare(`
    SELECT ps.*, c.name AS card_name, p.name AS playlist_name
    FROM playback_state ps
    JOIN cards c ON ps.card_uid = c.uid
    LEFT JOIN playlists p ON c.playlist_id = p.id
    ORDER BY ps.last_watched DESC
  `).all();
  res.json(history);
});

export default router;
