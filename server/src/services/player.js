const db = require('../db');

const POSITION_SAVE_INTERVAL = parseInt(process.env.POSITION_SAVE_INTERVAL ?? '10000', 10);

let browser = null;
let page = null;
let io = null;

let state = {
  status: 'idle', // idle | playing | paused
  cardUid: null,
  url: null,
  positionSeconds: 0,
};

let saveInterval = null;

function setIo(socketIo) {
  io = socketIo;
}

async function getBrowser() {
  if (!browser) {
    // Puppeteer is loaded lazily so the server can start without it on dev machines
    const puppeteer = require('puppeteer');
    browser = await puppeteer.launch({
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium-browser',
      headless: false,
      args: [
        '--kiosk',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-infobars',
        '--disable-extensions',
        '--autoplay-policy=no-user-gesture-required',
      ],
      defaultViewport: null,
    });
  }
  return browser;
}

async function play({ uid, url, positionSeconds = 0 }) {
  const b = await getBrowser();

  if (!page || page.isClosed()) {
    page = await b.newPage();
  }

  state = { status: 'playing', cardUid: uid, url, positionSeconds };
  io?.emit('player:playing', state);

  await page.goto(url, { waitUntil: 'networkidle2' });

  // Seek to saved position if > 5 seconds (avoid seeking to beginning)
  if (positionSeconds > 5) {
    await seekTo(positionSeconds);
  }

  startPositionSaving(uid);
}

async function playCard(uid) {
  const card = db.prepare(`
    SELECT c.*, p.items AS playlist_items, ps.item_index, ps.position_seconds
    FROM cards c
    LEFT JOIN playlists p ON c.playlist_id = p.id
    LEFT JOIN playback_state ps ON c.uid = ps.card_uid
    WHERE c.uid = ?
  `).get(uid);

  if (!card) throw new Error(`Card not found: ${uid}`);
  if (!card.playlist_id) throw new Error('Card has no playlist assigned');

  const items = JSON.parse(card.playlist_items || '[]');
  if (items.length === 0) throw new Error('Playlist is empty');

  const itemIndex = card.item_index ?? 0;
  const positionSeconds = card.position_seconds ?? 0;
  const item = items[itemIndex];
  if (!item) throw new Error('Invalid item index in playlist');

  await play({ uid, url: item.url, positionSeconds });
}

async function pause() {
  stopPositionSaving();

  let position = state.positionSeconds;

  if (page && !page.isClosed()) {
    try {
      position = await getCurrentPosition();
    } catch {
      // Page may not have a video element yet
    }
    try {
      await page.evaluate(() => {
        const video = document.querySelector('video');
        if (video) video.pause();
      });
    } catch {
      // Ignore
    }
  }

  if (state.cardUid) {
    savePosition(state.cardUid, position);
  }

  state = { ...state, status: 'paused', positionSeconds: position };
  io?.emit('player:paused', state);

  return position;
}

async function getCurrentPosition() {
  if (!page || page.isClosed()) return 0;
  return page.evaluate(() => {
    const video = document.querySelector('video');
    return video ? video.currentTime : 0;
  });
}

async function seekTo(seconds) {
  if (!page || page.isClosed()) return;
  await page.evaluate((t) => {
    const video = document.querySelector('video');
    if (video) video.currentTime = t;
  }, seconds);
}

function savePosition(uid, seconds) {
  db.prepare(`
    INSERT INTO playback_state (card_uid, position_seconds, last_watched)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(card_uid) DO UPDATE SET
      position_seconds = excluded.position_seconds,
      last_watched = excluded.last_watched
  `).run(uid, seconds);
}

function startPositionSaving(uid) {
  stopPositionSaving();
  saveInterval = setInterval(async () => {
    try {
      const position = await getCurrentPosition();
      savePosition(uid, position);
      state.positionSeconds = position;
      io?.emit('player:position', { uid, position_seconds: position });
    } catch {
      // Ignore – browser may have navigated away
    }
  }, POSITION_SAVE_INTERVAL);
}

function stopPositionSaving() {
  if (saveInterval) {
    clearInterval(saveInterval);
    saveInterval = null;
  }
}

function getStatus() {
  return { ...state };
}

module.exports = { play, playCard, pause, getStatus, setIo };
