import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import loadPlaylistById, { PlaylistResponseType } from '../api/loader/loadPlaylistById';
import { OutletContextType } from './Base';
import { VideoType } from './Home';
import Filterbar from '../components/Filterbar';
import VideoList from '../components/VideoList';
import Pagination, { PaginationType } from '../components/Pagination';
import Linkify from '../components/Linkify';
import { ViewStyleNames, ViewStyleNamesType } from '../configuration/constants/ViewStyle';
import updatePlaylistSubscription from '../api/actions/updatePlaylistSubscription';
import deletePlaylist from '../api/actions/deletePlaylist';
import Routes from '../configuration/routes/RouteList';
import queueReindex from '../api/actions/queueReindex';
import updateWatchedState from '../api/actions/updateWatchedState';
import ScrollToTopOnNavigate from '../components/ScrollToTop';
import PlaylistThumbnail from '../components/PlaylistThumbnail';
import { MoreVertical, Play } from 'lucide-react';
import LoadingIndicator from '../components/LoadingIndicator';
import loadVideoListByFilter, {
  VideoTypes,
  WatchTypes,
  WatchTypesEnum,
} from '../api/loader/loadVideoListByPage';
import useIsAdmin from '../functions/useIsAdmin';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { ApiResponseType } from '../functions/APIClient';
import NotFound from './NotFound';
import updatePlaylistSortOrder from '../api/actions/updatePlaylistSortOrder';
import { useFilterBarTempConf } from '../stores/FilterbarTempConf';
import { HideWatchedType, HideWatchedName } from '../configuration/constants/HideWatched';
import { playlistVideoUrl } from '../functions/playlist';
import { pollTasks } from '../stores/TaskStore';

export type VideoResponseType = {
  data?: VideoType[];
  paginate?: PaginationType;
};

const Playlist = () => {
  const { playlistId } = useParams();
  const navigate = useNavigate();

  const { userConfig } = useUserConfigStore();
  const { filterHeight } = useFilterBarTempConf();
  const { currentPage, setCurrentPage } = useOutletContext() as OutletContextType;
  const isAdmin = useIsAdmin();

  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [refresh, setRefresh] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [reindex, setReindex] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [playlistResponse, setPlaylistResponse] = useState<ApiResponseType<PlaylistResponseType>>();
  const [videoResponse, setVideoResponse] = useState<ApiResponseType<VideoResponseType>>();

  const { data: playlistResponseData, error: playlistResponseError } = playlistResponse ?? {};
  const { data: videoResponseData } = videoResponse ?? {};

  const playlist = playlistResponseData;
  const videos = videoResponseData?.data;
  const pagination = videoResponseData?.paginate;

  const entries = playlistResponseData?.playlist_entries ?? [];
  const videoArchivedCount = entries.filter(video => video.downloaded).length;
  const videoInPlaylistCount = entries.length;
  const viewStyle = userConfig.view_style_home;

  useEffect(() => {
    (async () => {
      const playlist = await loadPlaylistById(playlistId);
      const video = await loadVideoListByFilter({
        playlist: playlistId,
        page: currentPage,
        watch:
          userConfig.hide_watched_playlist === null
            ? null
            : ((userConfig.hide_watched_playlist
                ? WatchTypesEnum.Watched
                : WatchTypesEnum.Unwatched) as WatchTypes),
        type: userConfig.vid_type_filter as VideoTypes,
        height: filterHeight,
      });

      setPlaylistResponse(playlist);
      setVideoResponse(video);

      setRefresh(false);
    })();
  }, [
    playlistId,
    userConfig.hide_watched_playlist,
    userConfig.vid_type_filter,
    filterHeight,
    refresh,
    currentPage,
    pagination?.current_page,
  ]);

  const errorMessage = playlistResponseError?.error;

  if (errorMessage) {
    return <NotFound failType="playlist" />;
  }

  if (!playlist || !playlistId) return <LoadingIndicator />;

  const isCustomPlaylist = playlist.playlist_type === 'custom';

  const firstVideo = entries.find(entry => entry.downloaded);
  return (
    <div className="page playlist-page">
      <title>{`TA | Playlist: ${playlist.playlist_name}`}</title>
      <ScrollToTopOnNavigate />
      <aside className="playlist-panel">
        <div className="playlist-panel-image">
          <PlaylistThumbnail
            playlistId={playlistId}
            playlistThumbnail={playlist.playlist_thumbnail}
          />
        </div>
        <h1>{playlist.playlist_name}</h1>
        {!isCustomPlaylist && (
          <Link to={Routes.Channel(playlist.playlist_channel_id)}>{playlist.playlist_channel}</Link>
        )}
        <p className="muted">
          {videoInPlaylistCount.toLocaleString()} videos · {videoArchivedCount.toLocaleString()}{' '}
          archived
        </p>
        {playlist.playlist_description && (
          <div>
            <p
              className={
                descriptionExpanded ? 'playlist-description expanded' : 'playlist-description'
              }
            >
              <Linkify>{playlist.playlist_description}</Linkify>
            </p>
            <button
              className="btn-ghost"
              onClick={() => setDescriptionExpanded(!descriptionExpanded)}
            >
              {descriptionExpanded ? 'Show less' : 'Show more'}
            </button>
          </div>
        )}
        <div className="collection-actions">
          {firstVideo && (
            <Link
              className="playlist-play"
              to={playlistVideoUrl(firstVideo.youtube_id, playlistId)}
              onClick={() => {
                localStorage.setItem('playlistAutoplay', 'true');
                localStorage.setItem('playlistIdForAutoplay', playlistId);
              }}
            >
              <Play size={16} fill="currentColor" /> Play all
            </Link>
          )}
          {isAdmin && !isCustomPlaylist && (
            <button
              onClick={async () => {
                await updatePlaylistSubscription(playlistId, !playlist.playlist_subscribed);
                setRefresh(true);
              }}
            >
              {playlist.playlist_subscribed ? 'Unsubscribe' : 'Subscribe'}
            </button>
          )}
          <button
            onClick={async () => {
              await updateWatchedState({ id: playlistId, is_watched: true });
              setRefresh(true);
            }}
          >
            Mark watched
          </button>
          <div
            className="collection-menu"
            onKeyDown={e => {
              if (e.key === 'Escape') setMenuOpen(false);
            }}
          >
            <button
              className="icon-btn"
              aria-label="Playlist actions"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <MoreVertical size={20} />
            </button>
            {menuOpen && (
              <div className="menu" role="menu">
                <button
                  role="menuitem"
                  onClick={async () => {
                    await updateWatchedState({ id: playlistId, is_watched: false });
                    setRefresh(true);
                    setMenuOpen(false);
                  }}
                >
                  Mark unwatched
                </button>
                {isAdmin && !isCustomPlaylist && !reindex && (
                  <button
                    role="menuitem"
                    onClick={async () => {
                      await queueReindex([playlistId], 'playlist');
                      pollTasks();
                      setReindex(true);
                      setMenuOpen(false);
                    }}
                  >
                    Reindex playlist
                  </button>
                )}
                {isAdmin && !reindex && (
                  <button
                    role="menuitem"
                    onClick={async () => {
                      await queueReindex([playlistId], 'playlist', true);
                      pollTasks();
                      setReindex(true);
                      setMenuOpen(false);
                    }}
                  >
                    Reindex videos
                  </button>
                )}
                {isAdmin && (
                  <button
                    role="menuitem"
                    onClick={() => {
                      setShowDeleteConfirm(true);
                      setMenuOpen(false);
                    }}
                  >
                    Delete playlist
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        {reindex && <p className="muted">Reindex scheduled</p>}
        {isAdmin && (
          <label className="playlist-sort">
            New videos{' '}
            <select
              value={playlist.playlist_sort_order}
              onChange={async e => {
                await updatePlaylistSortOrder(playlistId, e.target.value as 'top' | 'bottom');
                setRefresh(true);
              }}
            >
              <option value="top">At top</option>
              <option value="bottom">At bottom</option>
            </select>
          </label>
        )}
        {showDeleteConfirm && (
          <div className="playlist-confirm">
            <p>Delete {playlist.playlist_name}?</p>
            <button
              onClick={async () => {
                await deletePlaylist(playlistId, false);
                navigate(Routes.Playlists);
              }}
            >
              Delete metadata
            </button>
            <button
              className="btn-danger"
              onClick={async () => {
                await deletePlaylist(playlistId, true);
                navigate(Routes.Playlists);
              }}
            >
              Delete with videos
            </button>
            <button onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
          </div>
        )}
      </aside>
      <section className="playlist-videos" aria-label="Playlist videos">
        <Filterbar
          viewStyle={ViewStyleNames.Home as ViewStyleNamesType}
          hideWatched={HideWatchedName.Playlist as HideWatchedType}
          showSort={false}
          showTypeFilter
        />
        <VideoList
          videoList={videos}
          viewStyle={viewStyle}
          playlistId={playlistId}
          showReorderButton={isCustomPlaylist}
          refreshVideoList={setRefresh}
        />
        {videoInPlaylistCount === 0 && (
          <p className="empty-state">
            {isCustomPlaylist ? (
              <>
                Visit the <Link to={Routes.Home}>home page</Link> to add videos.
              </>
            ) : (
              <>
                Visit the <Link to={Routes.Downloads}>downloads page</Link> to start downloading.
              </>
            )}
          </p>
        )}
        {pagination && <Pagination pagination={pagination} setPage={setCurrentPage} />}
      </section>
    </div>
  );
};

export default Playlist;
