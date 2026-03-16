import { useEffect, useState } from 'react';
import { api } from '../api';
import styles from './Playlists.module.css';

const EMPTY_FORM = { name: '', items: [] };
const EMPTY_ITEM = { title: '', url: '', service: 'svt', thumbnail: '' };

export default function Playlists() {
  const [playlists, setPlaylists] = useState([]);
  const [editing, setEditing] = useState(null); // null | playlist object
  const [form, setForm] = useState(EMPTY_FORM);
  const [newItem, setNewItem] = useState(EMPTY_ITEM);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getPlaylists().then(setPlaylists);
  }, []);

  function openNew() {
    setEditing({});
    setForm(EMPTY_FORM);
    setNewItem(EMPTY_ITEM);
    setError(null);
  }

  function openEdit(playlist) {
    setEditing(playlist);
    setForm({ name: playlist.name, items: [...playlist.items] });
    setNewItem(EMPTY_ITEM);
    setError(null);
  }

  function closeEditor() {
    setEditing(null);
  }

  function addItem() {
    if (!newItem.title || !newItem.url) return;
    setForm((f) => ({ ...f, items: [...f.items, { ...newItem }] }));
    setNewItem(EMPTY_ITEM);
  }

  function removeItem(index) {
    setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== index) }));
  }

  function moveItem(index, direction) {
    const items = [...form.items];
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    setForm((f) => ({ ...f, items }));
  }

  async function handleSave() {
    setError(null);
    if (!form.name) { setError('Namn krävs'); return; }
    try {
      if (editing.id) {
        const updated = await api.updatePlaylist(editing.id, form);
        setPlaylists((prev) => prev.map((p) => p.id === updated.id ? updated : p));
      } else {
        const created = await api.createPlaylist(form);
        setPlaylists((prev) => [created, ...prev]);
      }
      closeEditor();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    await api.deletePlaylist(id);
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
  }

  const SERVICES = ['svt', 'disney', 'netflix', 'youtube', 'viaplay'];

  return (
    <div>
      <div className={styles.header}>
        <h1>Spellistor</h1>
        <button className={styles.btnPrimary} onClick={openNew}>Ny spellista</button>
      </div>

      {editing !== null && (
        <div className={styles.editor}>
          <h2>{editing.id ? 'Redigera spellista' : 'Ny spellista'}</h2>
          {error && <p className={styles.error}>{error}</p>}

          <label className={styles.label}>
            Namn
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="t.ex. Bamse-filmer"
            />
          </label>

          <h3 className={styles.subheading}>Innehall ({form.items.length} objekt)</h3>

          {form.items.map((item, i) => (
            <div key={i} className={styles.itemRow}>
              <span className={styles.itemTitle}>{item.title}</span>
              <span className={styles.itemService}>{item.service}</span>
              <div className={styles.itemActions}>
                <button className={styles.btnIcon} onClick={() => moveItem(i, -1)} disabled={i === 0}>↑</button>
                <button className={styles.btnIcon} onClick={() => moveItem(i, 1)} disabled={i === form.items.length - 1}>↓</button>
                <button className={`${styles.btnIcon} ${styles.danger}`} onClick={() => removeItem(i)}>✕</button>
              </div>
            </div>
          ))}

          <div className={styles.addItem}>
            <input
              placeholder="Titel"
              value={newItem.title}
              onChange={(e) => setNewItem((n) => ({ ...n, title: e.target.value }))}
            />
            <input
              placeholder="URL"
              value={newItem.url}
              onChange={(e) => setNewItem((n) => ({ ...n, url: e.target.value }))}
            />
            <select
              value={newItem.service}
              onChange={(e) => setNewItem((n) => ({ ...n, service: e.target.value }))}
            >
              {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button className={styles.btnSecondary} onClick={addItem}>Lagg till</button>
          </div>

          <div className={styles.editorActions}>
            <button className={styles.btnPrimary} onClick={handleSave}>Spara</button>
            <button className={styles.btnSecondary} onClick={closeEditor}>Avbryt</button>
          </div>
        </div>
      )}

      <div className={styles.list}>
        {playlists.length === 0 && <p className={styles.empty}>Inga spellistor annu.</p>}
        {playlists.map((p) => (
          <div key={p.id} className={styles.row}>
            <div>
              <strong>{p.name}</strong>
              <span className={styles.count}>{p.items.length} objekt</span>
            </div>
            <div className={styles.rowActions}>
              <button className={styles.btnSmall} onClick={() => openEdit(p)}>Redigera</button>
              <button className={`${styles.btnSmall} ${styles.danger}`} onClick={() => handleDelete(p.id)}>Ta bort</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
