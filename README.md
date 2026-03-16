# VideoBox

Digital VHS-upplevelse med NFC-kort och streamingtjänster.

## Struktur

```
videobox/
├── server/   # Node.js + Express + SQLite + NFC-lyssnare
└── client/   # React + Vite admin-gränssnitt
```

## Snabbstart

### Server (Raspberry Pi)
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

### Klient
```bash
cd client
npm install
npm run dev
```

Webb-appen öppnas på `http://<pi-ip>:5173`.
API:t körs på port `3001`.

## Hårdvara

- Raspberry Pi 4 (4 GB RAM)
- ACR122U NFC-kortläsare (USB)
- NTAG213 NFC-kort

## Fas 1 – Implementerat

- [x] REST API: kort, spellistor, uppspelning, NFC, status
- [x] SQLite-databas med WAL-mode
- [x] NFC-lyssnare via `nfc-pcsc`
- [x] Socket.io realtidsuppdateringar
- [x] React-app: Dashboard, Kort, Spellistor, Historik
- [x] Puppeteer-spelare med positionssparning var 10:e sekund
