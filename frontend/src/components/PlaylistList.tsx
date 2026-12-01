import { Link } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';
import updatePlaylistSubscription from '../api/actions/updatePlaylistSubscription';
import PlaylistThumbnail from './PlaylistThumbnail';
import LoadingIndicator from './LoadingIndicator';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { PlaylistType } from '../api/loader/loadPlaylistById';
import { ListVideo } from 'lucide-react';
import useIsAdmin from '../functions/useIsAdmin';

type PlaylistListProps = {
  playlistList: PlaylistType[] | undefined;
  setRefresh: (status: boolean) => void;
};

const PlaylistList = ({ playlistList, setRefresh }: PlaylistListProps) => {
  const { userConfig } = useUserConfigStore();
  const isAdmin = useIsAdmin();
  const viewStyle = userConfig.view_style_playlist;

  if (!playlistList) {
    return <LoadingIndicator />;
  }
  if (playlistList.length === 0) return <p className="empty-state">No playlists found.</p>;

  return (
    <>
      {playlistList.map(playlist => (
        <article key={playlist.playlist_id} className={`playlist-card ${viewStyle}`}>
          <Link className="playlist-card-image" to={Routes.Playlist(playlist.playlist_id)}>
            <PlaylistThumbnail
              playlistId={playlist.playlist_id}
              playlistThumbnail={playlist.playlist_thumbnail}
            />
            <span className="playlist-count">
              <ListVideo size={16} /> {playlist.playlist_entries?.length ?? 0}
            </span>
          </Link>
          <div className="playlist-card-info">
            <h3>
              <Link to={Routes.Playlist(playlist.playlist_id)}>{playlist.playlist_name}</Link>
            </h3>
            {playlist.playlist_type !== 'custom' && (
              <Link className="muted" to={Routes.Channel(playlist.playlist_channel_id)}>
                {playlist.playlist_channel}
              </Link>
            )}
            {(playlist.playlist_type === 'custom' || playlist.playlist_subscribed) && (
              <span className="status-pill">
                {playlist.playlist_type === 'custom' ? 'Custom' : 'Subscribed'}
              </span>
            )}
            {isAdmin && playlist.playlist_type !== 'custom' && (
              <button
                onClick={async () => {
                  await updatePlaylistSubscription(
                    playlist.playlist_id,
                    !playlist.playlist_subscribed,
                  );
                  setRefresh(true);
                }}
              >
                {playlist.playlist_subscribed ? 'Unsubscribe' : 'Subscribe'}
              </button>
            )}
          </div>
        </article>
      ))}
    </>
  );
};

export default PlaylistList;
