import { NFC } from 'nfc-pcsc';
import { Server } from 'socket.io';
import db from '../db';

let io: Server | null = null;
let programMode = false;
let readerConnected = false;

export function init(socketIo: Server): void {
  io = socketIo;

  const nfc = new NFC();

  nfc.on('reader', (reader) => {
    console.log(`[NFC] Reader connected: ${reader.reader.name}`);
    readerConnected = true;
    io?.emit('nfc:reader-connected', { name: reader.reader.name });

    reader.on('card', async (card) => {
      const uid = card.uid.toUpperCase();
      console.log(`[NFC] Card detected: ${uid}`);

      if (programMode) {
        // In program mode – emit UID to webapp for card assignment
        io?.emit('nfc:program-uid', { uid });
        programMode = false;
        return;
      }

      // Normal playback mode
      const knownCard = db.prepare('SELECT uid FROM cards WHERE uid = ?').get(uid);

      if (!knownCard) {
        console.log(`[NFC] Unknown card: ${uid}`);
        io?.emit('nfc:unknown-card', { uid });
        return;
      }

      io?.emit('nfc:card-placed', { uid });

      // Trigger playback via the player service
      const playerService = await import('./player');
      try {
        await playerService.playCard(uid);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('[NFC] Playback error:', message);
        io?.emit('nfc:error', { uid, message });
      }
    });

    reader.on('card.off', (card) => {
      const uid = card.uid.toUpperCase();
      console.log(`[NFC] Card removed: ${uid}`);
      io?.emit('nfc:card-removed', { uid });

      void import('./player').then((playerService) => {
        playerService.pause().catch((err: unknown) => {
          const message = err instanceof Error ? err.message : String(err);
          console.error('[NFC] Pause error after card removal:', message);
        });
      });
    });

    reader.on('error', (err) => {
      console.error('[NFC] Reader error:', err.message);
      io?.emit('nfc:error', { message: err.message });
    });

    reader.on('end', () => {
      console.log('[NFC] Reader disconnected');
      readerConnected = false;
      io?.emit('nfc:reader-disconnected');
    });
  });

  nfc.on('error', (err) => {
    console.error('[NFC] NFC error:', err.message);
  });
}

export function enterProgramMode(): void {
  programMode = true;
  console.log('[NFC] Entered program mode');
}

export function exitProgramMode(): void {
  programMode = false;
  console.log('[NFC] Exited program mode');
}

export function getStatus(): { readerConnected: boolean; programMode: boolean } {
  return { readerConnected, programMode };
}
