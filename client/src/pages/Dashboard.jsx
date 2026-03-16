import { useEffect, useState } from 'react';
import { api } from '../api';
import socket from '../socket';
import styles from './Dashboard.module.css';

export default function Dashboard() {
  const [status, setStatus] = useState(null);
  const [playerState, setPlayerState] = useState(null);
  const [nfcState, setNfcState] = useState(null);

  useEffect(() => {
    api.getStatus().then((s) => {
      setStatus(s);
      setPlayerState(s.player);
      setNfcState(s.nfc);
    });

    socket.on('player:playing', setPlayerState);
    socket.on('player:paused', setPlayerState);
    socket.on('player:position', (data) => {
      setPlayerState((prev) => prev ? { ...prev, positionSeconds: data.position_seconds } : prev);
    });
    socket.on('nfc:reader-connected', () => setNfcState((p) => ({ ...p, readerConnected: true })));
    socket.on('nfc:reader-disconnected', () => setNfcState((p) => ({ ...p, readerConnected: false })));
    socket.on('nfc:card-placed', (data) => setNfcState((p) => ({ ...p, lastCard: data.uid })));
    socket.on('nfc:unknown-card', (data) => setNfcState((p) => ({ ...p, lastCard: data.uid, unknown: true })));

    return () => {
      socket.off('player:playing');
      socket.off('player:paused');
      socket.off('player:position');
      socket.off('nfc:reader-connected');
      socket.off('nfc:reader-disconnected');
      socket.off('nfc:card-placed');
      socket.off('nfc:unknown-card');
    };
  }, []);

  function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`;
  }

  return (
    <div>
      <h1 className={styles.heading}>Status</h1>

      <div className={styles.grid}>
        <div className={styles.card}>
          <h2>Spelare</h2>
          {playerState ? (
            <>
              <p className={styles.badge} data-status={playerState.status}>
                {playerState.status === 'playing' ? 'Spelar' : playerState.status === 'paused' ? 'Pausad' : 'Inaktiv'}
              </p>
              {playerState.status !== 'idle' && (
                <>
                  <p className={styles.meta}>Position: {formatTime(playerState.positionSeconds ?? 0)}</p>
                  {playerState.url && <p className={styles.url}>{playerState.url}</p>}
                </>
              )}
              {playerState.status === 'playing' && (
                <button className={styles.btn} onClick={() => api.pause()}>Pausa</button>
              )}
            </>
          ) : (
            <p className={styles.meta}>Laddar...</p>
          )}
        </div>

        <div className={styles.card}>
          <h2>NFC-läsare</h2>
          {nfcState ? (
            <>
              <p className={styles.badge} data-status={nfcState.readerConnected ? 'connected' : 'disconnected'}>
                {nfcState.readerConnected ? 'Ansluten' : 'Frånkopplad'}
              </p>
              {nfcState.programMode && <p className={styles.meta}>Programmeringsläge aktivt</p>}
              {nfcState.lastCard && <p className={styles.meta}>Senaste kort: {nfcState.lastCard}</p>}
            </>
          ) : (
            <p className={styles.meta}>Laddar...</p>
          )}
        </div>

        {status && (
          <div className={styles.card}>
            <h2>System</h2>
            <p className={styles.meta}>Drifttid: {Math.floor(status.uptime / 60)} min</p>
          </div>
        )}
      </div>
    </div>
  );
}
