import express, { Request, Response } from 'express';
import * as nfcService from '../services/nfc';

const router = express.Router();

// POST /api/nfc/program-mode – puts the reader in program mode
// The next card scanned will be returned via response (polling) or Socket.io event
router.post('/program-mode', (_req: Request, res: Response) => {
  nfcService.enterProgramMode();
  res.json({ status: 'waiting', message: 'Place a card on the reader to get its UID' });
});

// DELETE /api/nfc/program-mode – cancel program mode
router.delete('/program-mode', (_req: Request, res: Response) => {
  nfcService.exitProgramMode();
  res.json({ status: 'idle' });
});

export default router;
