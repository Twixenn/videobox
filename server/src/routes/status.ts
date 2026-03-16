import express, { Request, Response } from 'express';
import * as playerService from '../services/player';
import * as nfcService from '../services/nfc';

const router = express.Router();

// GET /api/status
router.get('/', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    player: playerService.getStatus(),
    nfc: nfcService.getStatus(),
    uptime: process.uptime(),
  });
});

export default router;
