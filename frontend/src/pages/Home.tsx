import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import Routes from '../configuration/routes/RouteList';
import Pagination from '../components/Pagination';
import loadVideoListByFilter, {
  VideoListByFilterResponseType,
  VideoTypes,
} from '../api/loader/loadVideoListByPage';
import VideoList from '../components/VideoList';
import { ChannelType } from './Channels';
import { OutletContextType } from './Base';
import Filterbar from '../components/Filterbar';
import { ViewStyleNames, ViewStyleNamesType } from '../configuration/constants/ViewStyle';
import ScrollToTopOnNavigate from '../components/ScrollToTop';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { ApiResponseType } from '../functions/APIClient';
import { useFilterBarTempConf } from '../stores/FilterbarTempConf';
import { HideWatchedName, HideWatchedType } from '../configuration/constants/HideWatched';
import { useUiPrefsStore } from '../stores/UiPrefsStore';
import LoadingIndicator from '../components/LoadingIndicator';
import { SponsorBlockType } from './Video';

export type PlayerType = {
  watched: boolean;
  duration: number;
  duration_str: string;
  progress: number;
  position: number;
};

export type StatsType = {
  view_count: number;
  like_count: number;
  dislike_count: number;
  average_rating: number;
};

export type StreamType = {
  type: string;
  index: number;
  codec: string;
  width?: number;
  height?: number;
  bitrate: number;
};

export type Subtitles = {
  ext: string;
  url: string;
  name: string;
  lang: string;
  source: string;
  media_url: string;
};

export type VideoType = {
  active: boolean;
  category: string[];
  channel: ChannelType;
  date_downloaded: number;
  description: string;
  comment_count?: number;
  media_size: number;
  media_url: string;
  player: PlayerType;
  published: string;
  sponsorblock?: SponsorBlockType;
  playlist: string[];
  stats: StatsType;
  streams: StreamType[] | undefined;
  subtitles: Subtitles[];
  tags: string[];
  title: string;
  vid_last_refresh: string;
  vid_thumb_url: string;
  vid_type: string;
  youtube_id: string;
};

export type DownloadsType = {
  limit_speed: boolean;
  sleep_interval: number;
  autodelete_days: boolean;
  format: boolean;
  format_sort: boolean;
  add_metadata: boolean;
  subtitle: boolean;
  subtitle_source: boolean;
  subtitle_index: boolean;
  comment_max: boolean;
  comment_sort: string;
  cookie_import: boolean;
  throttledratelimit: boolean;
  extractor_lang: boolean;
  integrate_ryd: boolean;
  integrate_sponsorblock: boolean;
};

export type ConfigType = {
  enable_cast: boolean;
  downloads: DownloadsType;
};

const Home = () => {
  const { userConfig } = useUserConfigStore();
  const { currentPage, setCurrentPage } = useOutletContext() as OutletContextType;
  const { filterHeight } = useFilterBarTempConf();
  const { continueCollapsed, setContinueCollapsed } = useUiPrefsStore();
  const rail = useRef<HTMLDivElement>(null);
  const [refresh, setRefresh] = useState(false);
  const [videoResponse, setVideoResponse] =
    useState<ApiResponseType<VideoListByFilterResponseType>>();
  const [continueVideos, setContinueVideos] = useState<VideoType[]>();

  useEffect(() => {
    let active = true;
    loadVideoListByFilter({
      page: currentPage,
      watch:
        userConfig.hide_watched === null ? null : userConfig.hide_watched ? 'watched' : 'unwatched',
      type: userConfig.vid_type_filter as VideoTypes,
      sort: userConfig.sort_by,
      order: userConfig.sort_order,
      height: filterHeight,
    }).then(result => {
      if (active) setVideoResponse(result);
    });
    return () => {
      active = false;
    };
  }, [
    currentPage,
    userConfig.hide_watched,
    userConfig.vid_type_filter,
    userConfig.sort_by,
    userConfig.sort_order,
    filterHeight,
    refresh,
  ]);

  useEffect(() => {
    let active = true;
    loadVideoListByFilter({ watch: 'continue' }).then(result => {
      if (active) setContinueVideos(result.data?.data);
    });
    return () => {
      active = false;
    };
  }, [refresh]);

  const refreshList = (value: boolean) => {
    if (value) setRefresh(current => !current);
  };
  const videos = videoResponse?.data?.data;
  const pagination = videoResponse?.data?.paginate;
  return (
    <div className="page home-page">
      <title>TubeArchivist</title>
      <ScrollToTopOnNavigate />
      <Filterbar
        viewStyle={ViewStyleNames.Home as ViewStyleNamesType}
        hideWatched={HideWatchedName.Home as HideWatchedType}
        showTypeFilter
      />
      {currentPage === 0 && !!continueVideos?.length && (
        <section className="continue-section">
          <div className="section-heading">
            <button
              className="section-toggle"
              onClick={() => setContinueCollapsed(!continueCollapsed)}
              aria-expanded={!continueCollapsed}
            >
              <h2>Continue Watching</h2>
              <ChevronDown size={20} className={continueCollapsed ? 'collapsed' : ''} />
            </button>
            {!continueCollapsed && (
              <div className="rail-controls">
                <button
                  className="icon-btn"
                  aria-label="Scroll left"
                  onClick={() => rail.current?.scrollBy({ left: -560, behavior: 'smooth' })}
                >
                  <ChevronLeft />
                </button>
                <button
                  className="icon-btn"
                  aria-label="Scroll right"
                  onClick={() => rail.current?.scrollBy({ left: 560, behavior: 'smooth' })}
                >
                  <ChevronRight />
                </button>
              </div>
            )}
          </div>
          {!continueCollapsed && (
            <div className="continue-rail" ref={rail}>
              <VideoList
                videoList={continueVideos}
                viewStyle="grid"
                refreshVideoList={refreshList}
              />
            </div>
          )}
        </section>
      )}
      <section className="latest-section">
        <div className="section-heading">
          <h1>Latest</h1>
          {pagination?.total_hits !== undefined && (
            <span className="muted">{pagination.total_hits.toLocaleString()} videos</span>
          )}
        </div>
        {!videoResponse ? (
          <LoadingIndicator />
        ) : videos?.length === 0 ? (
          <p className="empty-state">
            No videos found. Visit <Link to={Routes.Downloads}>Downloads</Link> to scan and download
            videos.
          </p>
        ) : (
          <VideoList
            videoList={videos}
            viewStyle={userConfig.view_style_home}
            shorts={userConfig.vid_type_filter === 'shorts'}
            refreshVideoList={refreshList}
          />
        )}
      </section>
      {pagination && <Pagination pagination={pagination} setPage={setCurrentPage} />}
    </div>
  );
};

export default Home;
