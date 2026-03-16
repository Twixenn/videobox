import { Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Cards from './pages/Cards';
import Playlists from './pages/Playlists';
import History from './pages/History';
import styles from './App.module.css';

export default function App() {
  return (
    <div className={styles.layout}>
      <nav className={styles.nav}>
        <span className={styles.logo}>VideoBox</span>
        <NavLink to="/" end className={({ isActive }) => isActive ? styles.active : ''}>Status</NavLink>
        <NavLink to="/cards" className={({ isActive }) => isActive ? styles.active : ''}>Kort</NavLink>
        <NavLink to="/playlists" className={({ isActive }) => isActive ? styles.active : ''}>Spellistor</NavLink>
        <NavLink to="/history" className={({ isActive }) => isActive ? styles.active : ''}>Historik</NavLink>
      </nav>
      <main className={styles.main}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/cards" element={<Cards />} />
          <Route path="/playlists" element={<Playlists />} />
          <Route path="/history" element={<History />} />
        </Routes>
      </main>
    </div>
  );
}
