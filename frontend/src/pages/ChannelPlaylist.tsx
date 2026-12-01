import { useOutletContext, useParams } from 'react-router-dom';
import PlaylistList from '../components/PlaylistList';
import { useEffect, useState } from 'react';
import { OutletContextType } from './Base';
import Pagination from '../components/Pagination';
import ScrollToTopOnNavigate from '../components/ScrollToTop';
import loadPlaylistList, { PlaylistsResponseType } from '../api/loader/loadPlaylistList';
import { LayoutGrid, List } from 'lucide-react';
import { useUserConfigStore } from '../stores/UserConfigStore';
import updateUserConfig, { UserConfigType } from '../api/actions/updateUserConfig';
import { ApiResponseType } from '../functions/APIClient';
import { ViewStylesType, ViewStylesEnum } from '../configuration/constants/ViewStyle';

const ChannelPlaylist = () => {
  const { channelId } = useParams();
  const { userConfig, setUserConfig } = useUserConfigStore();
  const { currentPage, setCurrentPage } = useOutletContext() as OutletContextType;

  const [refreshPlaylists, setRefreshPlaylists] = useState(false);

  const [playlistsResponse, setPlaylistsResponse] =
    useState<ApiResponseType<PlaylistsResponseType>>();

  const { data: playlistsResponseData } = playlistsResponse ?? {};

  const playlistList = playlistsResponseData?.data;
  const pagination = playlistsResponseData?.paginate;

  const viewStyle = userConfig.view_style_playlist;
  const showSubedOnly = userConfig.show_subed_only_playlists;

  const handleUserConfigUpdate = async (config: Partial<UserConfigType>) => {
    const updatedUserConfig = await updateUserConfig(config);
    const { data: updatedUserConfigData } = updatedUserConfig;

    if (updatedUserConfigData) {
      setUserConfig(updatedUserConfigData);
    }
  };

  useEffect(() => {
    (async () => {
      const playlists = await loadPlaylistList({
        channel: channelId,
        subscribed: showSubedOnly,
        page: currentPage,
      });

      setPlaylistsResponse(playlists);
      setRefreshPlaylists(false);
    })();
  }, [channelId, refreshPlaylists, showSubedOnly, currentPage]);

  return (
    <div className="page channel-content">
      <title>TA | Channel: Playlists</title>
      <ScrollToTopOnNavigate />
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
                setRefreshPlaylists(true);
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
        <PlaylistList playlistList={playlistList} setRefresh={setRefreshPlaylists} />
      </div>
      {pagination && <Pagination pagination={pagination} setPage={setCurrentPage} />}
    </div>
  );
};

export default ChannelPlaylist;
