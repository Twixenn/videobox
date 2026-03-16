import { useEffect, useState } from 'react';
import { api } from '../api';
import styles from './History.module.css';

export default function History() {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    api.getHistory().then(setHistory);
  }, []);

  function formatTime(seconds) {
    if (!seconds) return '0:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatDate(iso) {
    if (!iso) return '–';
    return new Date(iso).toLocaleString('sv-SE', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  }

  return (
    <div>
      <h1 className={styles.heading}>Historik</h1>

      {history.length === 0 && <p className={styles.empty}>Ingen uppspelningshistorik annu.</p>}

      <div className={styles.list}>
        {history.map((entry) => (
          <div key={entry.card_uid} className={styles.row}>
            <div className={styles.info}>
              <strong>{entry.card_name}</strong>
              {entry.playlist_name && <span className={styles.tag}>{entry.playlist_name}</span>}
            </div>
            <div className={styles.meta}>
              <span>Position: {formatTime(entry.position_seconds)}</span>
              <span>Avsnitt {(entry.item_index ?? 0) + 1}</span>
              <span>{entry.completed ? 'Fardigt' : 'Pagaende'}</span>
              <span className={styles.date}>{formatDate(entry.last_watched)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
