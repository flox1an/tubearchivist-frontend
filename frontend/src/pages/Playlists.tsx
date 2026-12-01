import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';

import { LayoutGrid, List } from 'lucide-react';

import { OutletContextType } from './Base';
import loadPlaylistList, { PlaylistsResponseType } from '../api/loader/loadPlaylistList';
import Pagination from '../components/Pagination';
import PlaylistList from '../components/PlaylistList';
import updateBulkPlaylistSubscriptions from '../api/actions/updateBulkPlaylistSubscriptions';
import createCustomPlaylist from '../api/actions/createCustomPlaylist';
import ScrollToTopOnNavigate from '../components/ScrollToTop';
import useIsAdmin from '../functions/useIsAdmin';
import { useUserConfigStore } from '../stores/UserConfigStore';
import Notifications from '../components/Notifications';
import updateUserConfig, { UserConfigType } from '../api/actions/updateUserConfig';
import { ApiResponseType } from '../functions/APIClient';
import { ViewStylesEnum, ViewStylesType } from '../configuration/constants/ViewStyle';

const Playlists = () => {
  const { userConfig, setUserConfig } = useUserConfigStore();
  const { currentPage, setCurrentPage } = useOutletContext() as OutletContextType;
  const isAdmin = useIsAdmin();

  const [panel, setPanel] = useState<'subscribe' | 'create' | null>(null);
  const [refresh, setRefresh] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [playlistsToAddText, setPlaylistsToAddText] = useState('');
  const [customPlaylistsToAddText, setCustomPlaylistsToAddText] = useState('');

  const [playlistResponse, setPlaylistReponse] = useState<ApiResponseType<PlaylistsResponseType>>();

  const { data: playlistResponseData } = playlistResponse ?? {};

  const playlistList = playlistResponseData?.data;
  const pagination = playlistResponseData?.paginate;

  const viewStyle = userConfig.view_style_playlist;
  const showSubedOnly = userConfig.show_subed_only_playlists;

  useEffect(() => {
    (async () => {
      const playlist = await loadPlaylistList({
        page: currentPage,
        subscribed: showSubedOnly,
      });

      setPlaylistReponse(playlist);
      setRefresh(false);
      setShowNotification(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh, userConfig.show_subed_only_playlists, currentPage, pagination?.current_page]);

  const handleUserConfigUpdate = async (config: Partial<UserConfigType>) => {
    const updatedUserConfig = await updateUserConfig(config);
    const { data: updatedUserConfigData } = updatedUserConfig;

    if (updatedUserConfigData) {
      setUserConfig(updatedUserConfigData);
    }
  };

  return (
    <div className="page">
      <title>TA | Playlists</title>
      <ScrollToTopOnNavigate />
      <div className="page-head">
        <h1>
          Playlists{' '}
          {pagination?.total_hits != null && (
            <span className="collection-total">{pagination.total_hits}</span>
          )}
        </h1>
        {isAdmin && (
          <div className="collection-actions">
            <button
              onClick={() => setPanel(panel === 'create' ? null : 'create')}
              aria-expanded={panel === 'create'}
            >
              Create playlist
            </button>
            <button
              className="btn-primary"
              onClick={() => setPanel(panel === 'subscribe' ? null : 'subscribe')}
              aria-expanded={panel === 'subscribe'}
            >
              Subscribe
            </button>
          </div>
        )}
      </div>
      {isAdmin && panel === 'subscribe' && (
        <form
          className="collection-form"
          onSubmit={async e => {
            e.preventDefault();
            if (playlistsToAddText.trim()) {
              await updateBulkPlaylistSubscriptions(playlistsToAddText, true);
              setShowNotification(true);
              setPanel(null);
              setPlaylistsToAddText('');
            }
          }}
        >
          <label htmlFor="playlist-subscribe">Subscribe to playlists</label>
          <textarea
            id="playlist-subscribe"
            rows={3}
            value={playlistsToAddText}
            onChange={e => setPlaylistsToAddText(e.target.value)}
            placeholder="Playlist IDs or URLs"
          />
          <button className="btn-primary">Subscribe</button>
        </form>
      )}
      {isAdmin && panel === 'create' && (
        <form
          className="collection-form"
          onSubmit={async e => {
            e.preventDefault();
            if (customPlaylistsToAddText.trim()) {
              await createCustomPlaylist(customPlaylistsToAddText);
              setRefresh(true);
              setPanel(null);
              setCustomPlaylistsToAddText('');
            }
          }}
        >
          <label htmlFor="playlist-create">Playlist name</label>
          <input
            id="playlist-create"
            value={customPlaylistsToAddText}
            onChange={e => setCustomPlaylistsToAddText(e.target.value)}
          />
          <button className="btn-primary">Create</button>
        </form>
      )}
      <Notifications
        pageName="all"
        update={showNotification}
        setShouldRefresh={isDone => {
          if (!isDone) setRefresh(true);
        }}
      />
      <div className="collection-controls">
        <div className="collection-chips">
          {(
            [
              ['All', null],
              ['Subscribed', true],
              ['Not subscribed', false],
            ] as const
          ).map(([label, value]) => (
            <button
              key={label}
              className="chip"
              aria-pressed={showSubedOnly === value}
              onClick={() => {
                handleUserConfigUpdate({ show_subed_only_playlists: value });
                setRefresh(true);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div>
          <button
            className="icon-btn"
            aria-label="Grid view"
            aria-pressed={viewStyle === ViewStylesEnum.Grid}
            onClick={() =>
              handleUserConfigUpdate({ view_style_playlist: ViewStylesEnum.Grid as ViewStylesType })
            }
          >
            <LayoutGrid size={19} />
          </button>
          <button
            className="icon-btn"
            aria-label="List view"
            aria-pressed={viewStyle === ViewStylesEnum.List}
            onClick={() =>
              handleUserConfigUpdate({ view_style_playlist: ViewStylesEnum.List as ViewStylesType })
            }
          >
            <List size={19} />
          </button>
        </div>
      </div>
      <div className={`collection-grid ${viewStyle}`}>
        <PlaylistList playlistList={playlistList} setRefresh={setRefresh} />
      </div>
      {pagination && <Pagination pagination={pagination} setPage={setCurrentPage} />}
    </div>
  );
};

export default Playlists;
