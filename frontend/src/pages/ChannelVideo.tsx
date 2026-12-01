import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { OutletContextType } from './Base';
import VideoList from '../components/VideoList';
import Routes from '../configuration/routes/RouteList';
import Pagination from '../components/Pagination';
import Filterbar from '../components/Filterbar';
import { ViewStyleNames, ViewStyleNamesType } from '../configuration/constants/ViewStyle';
import loadChannelById, { ChannelResponseType } from '../api/loader/loadChannelById';
import ScrollToTopOnNavigate from '../components/ScrollToTop';
import updateWatchedState from '../api/actions/updateWatchedState';
import { MoreVertical } from 'lucide-react';
import loadVideoListByFilter, {
  VideoListByFilterResponseType,
  VideoTypes,
  WatchTypes,
  WatchTypesEnum,
} from '../api/loader/loadVideoListByPage';
import loadChannelAggs, { ChannelAggsType } from '../api/loader/loadChannelAggs';
import humanFileSize from '../functions/humanFileSize';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { FileSizeUnits } from '../api/actions/updateUserConfig';
import { ApiResponseType } from '../functions/APIClient';
import { useFilterBarTempConf } from '../stores/FilterbarTempConf';
import { HideWatchedName, HideWatchedType } from '../configuration/constants/HideWatched';

type ChannelParams = {
  channelId: string;
};

type ChannelVideoProps = {
  videoType: VideoTypes;
};

const ChannelVideo = ({ videoType }: ChannelVideoProps) => {
  const { channelId } = useParams() as ChannelParams;
  const { userConfig } = useUserConfigStore();
  const { currentPage, setCurrentPage } = useOutletContext() as OutletContextType;

  const [refresh, setRefresh] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { filterHeight } = useFilterBarTempConf();

  const [channelResponse, setChannelResponse] = useState<ApiResponseType<ChannelResponseType>>();
  const [videoResponse, setVideoReponse] =
    useState<ApiResponseType<VideoListByFilterResponseType>>();
  const [videoAggsResponse, setVideoAggsResponse] = useState<ApiResponseType<ChannelAggsType>>();

  const { data: channelResponseData } = channelResponse ?? {};
  const { data: videoResponseData } = videoResponse ?? {};
  const { data: videoAggsResponseData } = videoAggsResponse ?? {};

  const channel = channelResponseData;
  const videoList = videoResponseData?.data;
  const pagination = videoResponseData?.paginate;
  const videoAggs = videoAggsResponseData;

  const hasVideos = videoResponseData?.data?.length !== 0;
  const useSiUnits = userConfig.file_size_unit === FileSizeUnits.Metric;

  const viewStyle = userConfig.view_style_home;

  useEffect(() => {
    (async () => {
      const channelResponse = await loadChannelById(channelId);
      const videos = await loadVideoListByFilter({
        channel: channelId,
        page: currentPage,
        watch:
          userConfig.hide_watched_channel === null
            ? null
            : ((userConfig.hide_watched_channel
                ? WatchTypesEnum.Watched
                : WatchTypesEnum.Unwatched) as WatchTypes),
        sort: userConfig.sort_by,
        order: userConfig.sort_order,
        type: videoType,
        height: filterHeight,
      });
      const channelAggs = await loadChannelAggs(channelId);

      setChannelResponse(channelResponse);
      setVideoReponse(videos);
      setVideoAggsResponse(channelAggs);
      setRefresh(false);
    })();
  }, [
    refresh,
    userConfig.sort_by,
    userConfig.sort_order,
    userConfig.hide_watched_channel,
    filterHeight,
    currentPage,
    channelId,
    pagination?.current_page,
    videoType,
  ]);

  return (
    channel && (
      <div className="page channel-content">
        <title>{`TA | Channel: ${channel.channel_name}`}</title>
        <ScrollToTopOnNavigate />
        <div className="channel-summary">
          <p className="muted">
            {videoAggs && (
              <>
                {videoAggs.total_items.value.toLocaleString()} videos ·{' '}
                {videoAggs.total_duration.value_str} ·{' '}
                {humanFileSize(videoAggs.total_size.value, useSiUnits)}
              </>
            )}
          </p>
          <div
            className="collection-menu"
            onKeyDown={e => {
              if (e.key === 'Escape') setMenuOpen(false);
            }}
          >
            <button
              className="icon-btn"
              aria-label="Video actions"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <MoreVertical size={20} />
            </button>
            {menuOpen && (
              <div className="menu" role="menu">
                {[true, false].map(watched => (
                  <button
                    key={String(watched)}
                    role="menuitem"
                    onClick={async () => {
                      await updateWatchedState({ id: channelId, is_watched: watched });
                      setRefresh(true);
                      setMenuOpen(false);
                    }}
                  >
                    Mark all {watched ? 'watched' : 'unwatched'}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <Filterbar
          viewStyle={ViewStyleNames.Home as ViewStyleNamesType}
          hideWatched={HideWatchedName.Channel as HideWatchedType}
        />
        <VideoList
          videoList={videoList}
          viewStyle={viewStyle}
          shorts={videoType === 'shorts'}
          refreshVideoList={setRefresh}
        />
        {!hasVideos && (
          <p className="empty-state">
            Try the <Link to={Routes.Downloads}>downloads page</Link> to start the scan and download
            tasks.
          </p>
        )}
        {pagination && <Pagination pagination={pagination} setPage={setCurrentPage} />}
      </div>
    )
  );
};

export default ChannelVideo;
