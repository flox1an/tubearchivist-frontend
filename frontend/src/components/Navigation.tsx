import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Home,
  ListVideo,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import Routes from '../configuration/routes/RouteList';
import logOut from '../api/actions/logOut';
import useIsAdmin from '../functions/useIsAdmin';
import { useUiPrefsStore } from '../stores/UiPrefsStore';
import TaskMenu from './TaskMenu';

const SearchBox = ({ onDone }: { onDone?: () => void }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const urlQuery = location.pathname === Routes.Search ? (searchParams.get('q') ?? '') : '';
  const [query, setQuery] = useState(urlQuery);
  const [syncedQuery, setSyncedQuery] = useState(urlQuery);
  if (syncedQuery !== urlQuery) {
    setSyncedQuery(urlQuery);
    setQuery(urlQuery);
  }

  // "/" focuses search from anywhere, like YouTube
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== '/' || target.closest('input, textarea, select, [contenteditable]')) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `${Routes.Search}?q=${encodeURIComponent(trimmed)}` : Routes.Search);
    inputRef.current?.blur();
    onDone?.();
  };

  return (
    <form className="searchbox" role="search" onSubmit={submit}>
      <Search className="searchbox-icon" size={18} aria-hidden />
      <input
        ref={inputRef}
        type="search"
        aria-label="Search the archive"
        placeholder="Search videos, channels, playlists"
        value={query}
        onChange={event => setQuery(event.target.value)}
        autoFocus={!!onDone}
      />
      <kbd className="searchbox-kbd" aria-hidden>
        /
      </kbd>
    </form>
  );
};

const Navigation = () => {
  const isAdmin = useIsAdmin();
  const navigate = useNavigate();
  const { sidebarCollapsed, setSidebarCollapsed } = useUiPrefsStore();
  const [mobileSearch, setMobileSearch] = useState(false);

  const handleLogout = async () => {
    await logOut();
    navigate(Routes.Login);
  };

  const items = [
    { to: Routes.Home, label: 'Home', icon: Home, end: true },
    { to: Routes.Channels, label: 'Channels', icon: Users },
    { to: Routes.Playlists, label: 'Playlists', icon: ListVideo },
    ...(isAdmin ? [{ to: Routes.Downloads, label: 'Downloads', icon: Download }] : []),
  ];

  return (
    <>
      <header className={`topbar ${mobileSearch ? 'searching' : ''}`}>
        {mobileSearch ? (
          <>
            <button
              className="icon-btn"
              aria-label="Close search"
              onClick={() => setMobileSearch(false)}
            >
              <ArrowLeft size={20} />
            </button>
            <SearchBox onDone={() => setMobileSearch(false)} />
          </>
        ) : (
          <>
            <div className="topbar-start">
              <button
                className="icon-btn sidebar-toggle"
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              >
                {sidebarCollapsed ? <Menu size={20} /> : <X size={20} />}
              </button>
              <Link to={Routes.Home} className="brand" aria-label="TubeArchivist home">
                <span className="brand-mark" aria-hidden>
                  <svg viewBox="0 0 24 24" width="18" height="18">
                    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                  </svg>
                </span>
                <span className="brand-name">
                  Tube<b>Archivist</b>
                </span>
              </Link>
            </div>
            <div className="topbar-center">
              <SearchBox />
            </div>
            <div className="topbar-end">
              <button
                className="icon-btn mobile-only"
                aria-label="Search"
                onClick={() => setMobileSearch(true)}
              >
                <Search size={20} />
              </button>
              <TaskMenu />
              <NavLink to={Routes.SettingsDashboard} className="icon-btn" title="Settings">
                <Settings size={20} />
              </NavLink>
              <button className="icon-btn btn-danger" title="Log out" onClick={handleLogout}>
                <LogOut size={20} />
              </button>
            </div>
          </>
        )}
      </header>

      <nav className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`} aria-label="Main">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="sidebar-item">
            <Icon size={20} aria-hidden />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
};

export default Navigation;
