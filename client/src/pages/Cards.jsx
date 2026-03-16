import { useEffect, useState } from 'react';
import { api } from '../api';
import socket from '../socket';
import styles from './Cards.module.css';

export default function Cards() {
  const [cards, setCards] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [programMode, setProgramMode] = useState(false);
  const [pendingUid, setPendingUid] = useState(null);
  const [form, setForm] = useState({ uid: '', name: '', playlist_id: '' });
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.getCards(), api.getPlaylists()]).then(([c, p]) => {
      setCards(c);
      setPlaylists(p);
    });

    socket.on('nfc:program-uid', ({ uid }) => {
      setPendingUid(uid);
      setProgramMode(false);
      setForm((f) => ({ ...f, uid }));
    });

    return () => socket.off('nfc:program-uid');
  }, []);

  async function startProgramMode() {
    await api.enterProgramMode();
    setProgramMode(true);
    setPendingUid(null);
  }

  async function cancelProgramMode() {
    await api.exitProgramMode();
    setProgramMode(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    try {
      const card = await api.createCard({
        uid: form.uid,
        name: form.name,
        playlist_id: form.playlist_id ? parseInt(form.playlist_id) : null,
      });
      setCards((prev) => [card, ...prev.filter((c) => c.uid !== card.uid)]);
      setForm({ uid: '', name: '', playlist_id: '' });
      setPendingUid(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(uid) {
    await api.deleteCard(uid);
    setCards((prev) => prev.filter((c) => c.uid !== uid));
  }

  async function handleRewind(uid) {
    await api.rewind(uid);
    setCards((prev) => prev.map((c) => c.uid === uid ? { ...c, position_seconds: 0, item_index: 0 } : c));
  }

  return (
    <div>
      <div className={styles.header}>
        <h1>Kort</h1>
        {!programMode ? (
          <button className={styles.btnPrimary} onClick={startProgramMode}>
            Programmera kort
          </button>
        ) : (
          <button className={styles.btnSecondary} onClick={cancelProgramMode}>
            Avbryt
          </button>
        )}
      </div>

      {programMode && (
        <div className={styles.notice}>
          Lagg ett NFC-kort pa lasaren for att lasa av dess UID...
        </div>
      )}

      {(pendingUid || form.uid) && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <h2>Registrera kort</h2>
          {error && <p className={styles.error}>{error}</p>}
          <label>
            UID
            <input
              value={form.uid}
              onChange={(e) => setForm((f) => ({ ...f, uid: e.target.value }))}
              placeholder="NFC-kortets UID"
              required
            />
          </label>
          <label>
            Namn
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="t.ex. Bamse-kortet"
              required
            />
          </label>
          <label>
            Spellista
            <select
              value={form.playlist_id}
              onChange={(e) => setForm((f) => ({ ...f, playlist_id: e.target.value }))}
            >
              <option value="">Ingen spellista</option>
              {playlists.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>
          <button type="submit" className={styles.btnPrimary}>Spara kort</button>
        </form>
      )}

      <div className={styles.list}>
        {cards.length === 0 && <p className={styles.empty}>Inga kort registrerade annu.</p>}
        {cards.map((card) => (
          <div key={card.uid} className={styles.item}>
            <div className={styles.itemInfo}>
              <strong>{card.name}</strong>
              <span className={styles.uid}>{card.uid}</span>
              {card.playlist_name && <span className={styles.tag}>{card.playlist_name}</span>}
            </div>
            <div className={styles.itemActions}>
              <button className={styles.btnSmall} onClick={() => handleRewind(card.uid)}>Spola tillbaka</button>
              <button className={`${styles.btnSmall} ${styles.danger}`} onClick={() => handleDelete(card.uid)}>Ta bort</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
