const { NFC } = require('nfc-pcsc');
const db = require('../db');

let io = null;
let programMode = false;
let readerConnected = false;

function init(socketIo) {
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
      const playerService = require('./player');
      try {
        await playerService.playCard(uid);
      } catch (err) {
        console.error('[NFC] Playback error:', err.message);
        io?.emit('nfc:error', { uid, message: err.message });
      }
    });

    reader.on('card.off', (card) => {
      const uid = card.uid.toUpperCase();
      console.log(`[NFC] Card removed: ${uid}`);
      io?.emit('nfc:card-removed', { uid });

      const playerService = require('./player');
      playerService.pause().catch((err) => {
        console.error('[NFC] Pause error after card removal:', err.message);
      });
    });

    reader.on('error', (err) => {
      console.error(`[NFC] Reader error:`, err.message);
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

function enterProgramMode() {
  programMode = true;
  console.log('[NFC] Entered program mode');
}

function exitProgramMode() {
  programMode = false;
  console.log('[NFC] Exited program mode');
}

function getStatus() {
  return {
    readerConnected,
    programMode,
  };
}

module.exports = { init, enterProgramMode, exitProgramMode, getStatus };
