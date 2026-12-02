import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle, Download, ListPlus, MoreHorizontal, Star } from 'lucide-react';
import loadVideoById, { VideoResponseType } from '../api/loader/loadVideoById';
import loadVideoListByFilter from '../api/loader/loadVideoListByPage';
import VideoPlayer from '../components/VideoPlayer';
import Routes from '../configuration/routes/RouteList';
import Linkify from '../components/Linkify';
import loadSimilarVideosById from '../api/loader/loadSimilarVideosById';
import updateWatchedState from '../api/actions/updateWatchedState';
import humanFileSize from '../functions/humanFileSize';
import ScrollToTopOnNavigate from '../components/ScrollToTop';
import ChannelOverview from '../components/ChannelOverview';
import deleteVideo from '../api/actions/deleteVideo';
import capitalizeFirstLetter from '../functions/capitalizeFirstLetter';
import formatDate from '../functions/formatDates';
import formatNumbers from '../functions/formatNumbers';
import queueReindex from '../api/actions/queueReindex';
import GoogleCast from '../components/GoogleCast';
import loadPlaylistList, { PlaylistsResponseType } from '../api/loader/loadPlaylistList';
import PaginationDummy from '../components/PaginationDummy';
import updateCustomPlaylist from '../api/actions/updateCustomPlaylist';
import loadCommentsbyVideoId, { CommentsResponseType } from '../api/loader/loadCommentsbyVideoId';
import CommentBox from '../components/CommentBox';
import LoadingIndicator from '../components/LoadingIndicator';
import getApiUrl from '../configuration/getApiUrl';
import loadVideoNav, { VideoNavResponseType } from '../api/loader/loadVideoNav';
import useIsAdmin from '../functions/useIsAdmin';
import loadPlaylistById, { PlaylistType } from '../api/loader/loadPlaylistById';
import { useAppSettingsStore } from '../stores/AppSettingsStore';
import updateDownloadQueueStatusById from '../api/actions/updateDownloadQueueStatusById';
import { FileSizeUnits } from '../api/actions/updateUserConfig';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { useUiPrefsStore } from '../stores/UiPrefsStore';
import NotFound from './NotFound';
import { ApiResponseType } from '../functions/APIClient';
import VideoThumbnail from '../components/VideoThumbail';
import bitsToBytes from '../functions/bitsToBytes';
import { nextPlaylistVideo, playlistVideoUrl } from '../functions/playlist';
import { pollTasks } from '../stores/TaskStore';

const isInPlaylist = (videoId: string, playlist: PlaylistType) => {
  return playlist.playlist_entries.some(entry => {
    return entry.youtube_id === videoId;
  });
};

type VideoParams = {
  videoId: string;
};

type PlaylistNavPreviousItemType = {
  youtube_id: string;
  vid_thumb: string;
  idx: number;
  title: string;
};

type PlaylistNavNextItemType = {
  youtube_id: string;
  vid_thumb: string;
  idx: number;
  title: string;
};

type PlaylistNavItemType = {
  playlist_meta: {
    current_idx: string;
    playlist_id: string;
    playlist_name: string;
    playlist_channel: string;
  };
  playlist_previous: PlaylistNavPreviousItemType;
  playlist_next: PlaylistNavNextItemType;
};

export type PlaylistNavType = PlaylistNavItemType[];

export type SponsorBlockSegmentType = {
  category: string;
  actionType: string;
  segment: number[];
  UUID: string;
  videoDuration: number;
  locked: number;
  votes: number;
};

export type SponsorBlockType = {
  last_refresh: number;
  has_unlocked: boolean;
  is_enabled: boolean;
  segments: SponsorBlockSegmentType[];
  message?: string;
};

const Video = () => {
  const { videoId } = useParams() as VideoParams;
  const [searchParams] = useSearchParams();
  const activePlaylistId = searchParams.get('playlist');
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();
  const { appSettingsConfig } = useAppSettingsStore();
  const { userConfig } = useUserConfigStore();
  const theater = useUiPrefsStore(state => state.theater);
  const [seekToTimestamp, setSeekToTimestamp] = useState<number>();
  const [playlistAutoplay, setPlaylistAutoplay] = useState(
    localStorage.getItem('playlistAutoplay') === 'true',
  );
  const [playlistIdForAutoplay, setPlaylistIDForAutoplay] = useState(
    localStorage.getItem('playlistIdForAutoplay') ?? '',
  );
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAddToPlaylist, setShowAddToPlaylist] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [refreshVideoList, setRefreshVideoList] = useState(false);
  const [reindex, setReindex] = useState(false);
  const [videoResponse, setVideoResponse] = useState<ApiResponseType<VideoResponseType>>();
  const [similarVideos, setSimilarVideos] = useState<ApiResponseType<VideoResponseType[]>>();
  const [videoPlaylistNav, setVideoPlaylistNav] =
    useState<ApiResponseType<VideoNavResponseType[]>>();
  const [customPlaylistsResponse, setCustomPlaylistsResponse] =
    useState<ApiResponseType<PlaylistsResponseType>>();
  const [activePlaylist, setActivePlaylist] = useState<{
    id: string;
    response: ApiResponseType<PlaylistType>;
  }>();
  const [commentsResponse, setCommentsResponse] = useState<ApiResponseType<CommentsResponseType>>();
  const playlistListRef = useRef<HTMLOListElement>(null);
  const { data: video, error: videoError } = videoResponse ?? {};

  useEffect(() => {
    (async () => {
      if (refreshVideoList || videoId !== video?.youtube_id) {
        const videoRes = await loadVideoById(videoId);
        setVideoResponse(videoRes);
        let similar = await loadSimilarVideosById(videoId);
        if (!similar.data?.length) {
          // no similar hits: fall back to the channel's latest videos (minus this one)
          const channelId = videoRes.data?.channel.channel_id;
          const latest = channelId
            ? await loadVideoListByFilter({ channel: channelId })
            : undefined;
          similar = { ...similar, data: latest?.data?.data?.filter(v => v.youtube_id !== videoId) };
        }
        const playlists = await loadPlaylistList({ type: 'custom' });
        const nav = await loadVideoNav(videoId);
        try {
          setCommentsResponse(await loadCommentsbyVideoId(videoId));
        } catch (e) {
          console.log('Comments not found', e);
        }
        setSimilarVideos(similar);
        setVideoPlaylistNav(nav);
        setCustomPlaylistsResponse(playlists);
        setRefreshVideoList(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, refreshVideoList]);

  useEffect(() => {
    let active = true;
    if (activePlaylistId) {
      loadPlaylistById(activePlaylistId)
        .then(response => {
          if (active) setActivePlaylist({ id: activePlaylistId, response });
        })
        .catch(() => {
          if (active)
            setActivePlaylist({
              id: activePlaylistId,
              response: { status: 0, error: { error: 'Playlist could not be loaded.' } },
            });
        });
    }
    return () => {
      active = false;
    };
  }, [activePlaylistId]);

  useEffect(() => {
    const list = playlistListRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !current) return;
    const offset = current.getBoundingClientRect().top - list.getBoundingClientRect().top;
    list.scrollTop += offset - (list.clientHeight - current.offsetHeight) / 2;
  }, [videoId, activePlaylist?.response.data?.playlist_id]);

  useEffect(() => {
    localStorage.setItem('playlistAutoplay', playlistAutoplay.toString());
    localStorage.setItem('playlistIdForAutoplay', playlistAutoplay ? playlistIdForAutoplay : '');
  }, [playlistAutoplay, playlistIdForAutoplay]);

  if (videoError?.error) return <NotFound failType="video" />;
  if (!video)
    return (
      <div className="page">
        <LoadingIndicator />
      </div>
    );

  const useSiUnits = userConfig.file_size_unit === FileSizeUnits.Metric;
  const playlistResponse =
    activePlaylist?.id === activePlaylistId ? activePlaylist.response : undefined;
  const playlist = playlistResponse?.data;
  const playlistIndex =
    playlist?.playlist_entries.findIndex(entry => entry.youtube_id === videoId) ?? -1;
  const refresh = () => setRefreshVideoList(true);

  return (
    <div
      className={`watch-page${theater ? ' is-theater' : ''}`}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          setShowActions(false);
          setShowAddToPlaylist(false);
          setShowDeleteConfirm(false);
        }
      }}
    >
      <title>{`TA | ${video.title}`}</title>
      <ScrollToTopOnNavigate />
      <div className="watch-layout">
        <div className="watch-main">
          <div className="watch-player">
            <VideoPlayer
              video={video}
              sponsorBlock={video.sponsorblock}
              autoplay={
                playlistAutoplay &&
                (!activePlaylistId || playlistIdForAutoplay === activePlaylistId)
              }
              seekToTimestamp={seekToTimestamp}
              setSeekToTimestamp={setSeekToTimestamp}
              onWatchStateChanged={refresh}
              onVideoEnd={() => {
                if (!playlistAutoplay) return;
                if (activePlaylistId) {
                  if (playlistIdForAutoplay !== activePlaylistId || !playlist) return;
                  const next = nextPlaylistVideo(playlist.playlist_entries, videoId);
                  if (next) navigate(playlistVideoUrl(next.youtube_id, activePlaylistId));
                  return;
                }
                const next = videoPlaylistNav?.data?.find(
                  item => item.playlist_meta.playlist_id === playlistIdForAutoplay,
                )?.playlist_next?.youtube_id;
                if (next) navigate(Routes.Video(next));
              }}
            />
          </div>
          <main className="watch-info">
            <h1>{video.title}</h1>
            <div className="watch-byline">
              <ChannelOverview
                channelId={video.channel.channel_id}
                channelname={video.channel.channel_name}
                channelSubs={video.channel.channel_subs}
                channelSubscribed={video.channel.channel_subscribed}
                channelThumbUrl={video.channel.channel_thumb_url}
                setRefresh={setRefreshVideoList}
              />
              <div className="watch-actions">
                {appSettingsConfig.application.enable_cast && (
                  <GoogleCast video={video} setRefresh={refresh} onWatchStateChanged={refresh} />
                )}
                <button
                  className={video.player.watched ? 'watch-watched' : ''}
                  aria-label={video.player.watched ? 'Watched' : 'Mark watched'}
                  title={video.player.watched ? 'Mark as unwatched' : 'Mark as watched'}
                  aria-pressed={video.player.watched}
                  onClick={async () => {
                    await updateWatchedState({ id: videoId, is_watched: !video.player.watched });
                    refresh();
                  }}
                >
                  <CheckCircle size={18} />{' '}
                  <span className="watch-label">
                    {video.player.watched ? 'Watched' : 'Mark watched'}
                  </span>
                </button>
                <div className="watch-menu-wrap">
                  <button
                    aria-label="Save to playlist"
                    title="Save to playlist"
                    aria-expanded={showAddToPlaylist}
                    onClick={() => {
                      setShowAddToPlaylist(!showAddToPlaylist);
                      setShowActions(false);
                    }}
                  >
                    <ListPlus size={18} /> <span className="watch-label">Save</span>
                  </button>
                  {showAddToPlaylist && (
                    <div className="menu watch-menu" role="menu" aria-label="Save to playlist">
                      {customPlaylistsResponse?.data?.data?.map(playlist => (
                        <button
                          key={playlist.playlist_id}
                          role="menuitemcheckbox"
                          aria-checked={isInPlaylist(videoId, playlist)}
                          onClick={async () => {
                            await updateCustomPlaylist(
                              isInPlaylist(videoId, playlist) ? 'remove' : 'create',
                              playlist.playlist_id,
                              videoId,
                            );
                            refresh();
                          }}
                        >
                          <span className="watch-check">
                            {isInPlaylist(videoId, playlist) && <Check size={16} />}
                          </span>
                          {playlist.playlist_name}
                        </button>
                      ))}
                      <Link to={Routes.Playlists}>Create playlist</Link>
                    </div>
                  )}
                </div>
                <a
                  className="watch-action-link"
                  download=""
                  aria-label="Download video file"
                  title="Download video file"
                  href={`${getApiUrl()}${video.media_url}`}
                >
                  <Download size={18} /> <span className="watch-label">Download</span>
                </a>
                {isAdmin && (
                  <div className="watch-menu-wrap">
                    <button
                      className="icon-btn"
                      aria-label="More video actions"
                      aria-expanded={showActions}
                      onClick={() => {
                        setShowActions(!showActions);
                        setShowAddToPlaylist(false);
                        setShowDeleteConfirm(false);
                      }}
                    >
                      <MoreHorizontal size={20} />
                    </button>
                    {showActions && (
                      <div className="menu watch-menu" role="menu">
                        <button
                          role="menuitem"
                          disabled={reindex}
                          onClick={async () => {
                            await queueReindex([video.youtube_id], 'video');
                            pollTasks();
                            setReindex(true);
                          }}
                        >
                          {reindex ? 'Reindex scheduled' : 'Reindex'}
                        </button>
                        {!showDeleteConfirm ? (
                          <button
                            role="menuitem"
                            className="watch-danger"
                            onClick={() => setShowDeleteConfirm(true)}
                          >
                            Delete video
                          </button>
                        ) : (
                          <div className="watch-confirm">
                            <p>Delete this video?</p>
                            <button
                              role="menuitem"
                              className="watch-danger"
                              onClick={async () => {
                                await deleteVideo(videoId);
                                navigate(Routes.Channel(video.channel.channel_id));
                              }}
                            >
                              Delete
                            </button>
                            <button
                              role="menuitem"
                              className="watch-danger"
                              onClick={async () => {
                                await deleteVideo(videoId);
                                await updateDownloadQueueStatusById(videoId, 'ignore-force');
                                navigate(Routes.Channel(video.channel.channel_id));
                              }}
                            >
                              Delete and ignore
                            </button>
                            <button role="menuitem" onClick={() => setShowDeleteConfirm(false)}>
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <section className="watch-description" aria-label="Video description">
              <div className="watch-stats">
                <strong>{formatNumbers(video.stats.view_count)} views</strong>
                <span>·</span>
                <strong>{formatDate(video.published)}</strong>
                <span>·</span>
                <span>{formatNumbers(video.stats.like_count)} likes</span>
                {appSettingsConfig.downloads.integrate_ryd && (
                  <>
                    <span>·</span>
                    <span>{formatNumbers(video.stats.dislike_count)} dislikes</span>
                  </>
                )}
                {video.stats.average_rating > 0 && (
                  <>
                    <span>·</span>
                    <span className="watch-rating">
                      <Star size={15} /> {video.stats.average_rating.toFixed(1)} / 5
                    </span>
                  </>
                )}
              </div>
              {video.description && (
                <>
                  <div
                    className={`watch-description-text${descriptionExpanded ? '' : ' is-collapsed'}`}
                  >
                    <Linkify onTimestampClick={setSeekToTimestamp}>{video.description}</Linkify>
                  </div>
                  <button
                    className="watch-more"
                    onClick={() => setDescriptionExpanded(!descriptionExpanded)}
                  >
                    {descriptionExpanded ? 'Show less' : '…more'}
                  </button>
                </>
              )}
              {descriptionExpanded && (
                <>
                  {video.tags?.length > 0 && (
                    <div className="watch-tags">
                      {video.tags.map(tag => (
                        <span className="chip" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="watch-file-details">
                    <h2>File details</h2>
                    {video.media_size > 0 && (
                      <p>File size: {humanFileSize(video.media_size, useSiUnits)}</p>
                    )}
                    {video.streams?.map(stream => (
                      <p key={stream.index}>
                        {capitalizeFirstLetter(stream.type)}: {stream.codec} ·{' '}
                        {humanFileSize(bitsToBytes(stream.bitrate), useSiUnits)}/s
                        {stream.width ? ` · ${stream.width} × ${stream.height}` : ''}
                      </p>
                    ))}
                    <p>Downloaded: {formatDate(video.date_downloaded * 1000)}</p>
                    <p>Last refreshed: {formatDate(video.vid_last_refresh)}</p>
                    <p>
                      YouTube:{' '}
                      {video.active ? (
                        <a
                          href={`https://www.youtube.com/watch?v=${video.youtube_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Active
                        </a>
                      ) : (
                        'Deactivated'
                      )}
                    </p>
                  </div>
                </>
              )}
              {!video.description && (
                <button
                  className="watch-more"
                  onClick={() => setDescriptionExpanded(!descriptionExpanded)}
                >
                  {descriptionExpanded ? 'Show less' : 'File details'}
                </button>
              )}
            </section>
            <section className="watch-comments">
              <h2>
                {video.comment_count
                  ? `${formatNumbers(video.comment_count)} comments`
                  : 'No comments'}
              </h2>
              {commentsResponse?.data?.map(comment => (
                <CommentBox
                  key={comment.comment_id}
                  comment={comment}
                  onTimestampClick={setSeekToTimestamp}
                />
              ))}
            </section>
          </main>
        </div>
        <aside className="watch-rail" aria-label="Playlist and recommendations">
          {activePlaylistId && (
            <section className="watch-playlist" aria-label="Playlist">
              {playlist ? (
                <>
                  <Link to={Routes.Playlist(playlist.playlist_id)}>
                    <strong>{playlist.playlist_name}</strong>
                  </Link>
                  <span className="watch-rail-meta">
                    {playlistIndex >= 0 ? `Video ${playlistIndex + 1} of ` : ''}
                    {playlist.playlist_entries.length}
                  </span>
                  <label className="watch-autoplay">
                    <input
                      type="checkbox"
                      checked={playlistAutoplay && playlistIdForAutoplay === playlist.playlist_id}
                      onChange={event => {
                        setPlaylistIDForAutoplay(event.target.checked ? playlist.playlist_id : '');
                        setPlaylistAutoplay(event.target.checked);
                      }}
                    />
                    Autoplay
                  </label>
                  <ol className="watch-playlist-items" ref={playlistListRef}>
                    {playlist.playlist_entries.map((entry, index) => (
                      <li key={`${entry.youtube_id}-${index}`}>
                        {entry.downloaded ? (
                          <Link
                            className="watch-playlist-item"
                            aria-current={entry.youtube_id === videoId ? 'true' : undefined}
                            to={playlistVideoUrl(entry.youtube_id, playlist.playlist_id)}
                          >
                            <span className="watch-playlist-index">{index + 1}</span>
                            <VideoThumbnail
                              videoThumbUrl={`/media/thumb/video/${entry.youtube_id}.jpg`}
                            />
                            <span className="watch-compact-text">
                              <strong>{entry.title}</strong>
                              <span>{entry.uploader}</span>
                            </span>
                          </Link>
                        ) : (
                          <div className="watch-playlist-item is-unavailable">
                            <span className="watch-playlist-index">{index + 1}</span>
                            <VideoThumbnail videoThumbUrl={null} />
                            <span className="watch-compact-text">
                              <strong>{entry.title}</strong>
                              <span>Not archived</span>
                            </span>
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                </>
              ) : playlistResponse ? (
                <p>Playlist could not be loaded.</p>
              ) : (
                <LoadingIndicator />
              )}
            </section>
          )}
          <h2>Up next</h2>
          {!activePlaylistId &&
            videoPlaylistNav?.data?.map(item => (
              <section className="watch-playlist" key={item.playlist_meta.playlist_id}>
                <Link to={Routes.Playlist(item.playlist_meta.playlist_id)}>
                  <strong>{item.playlist_meta.playlist_name}</strong>
                </Link>
                <span className="watch-rail-meta">Video {item.playlist_meta.current_idx + 1}</span>
                <label className="watch-autoplay">
                  <input
                    type="checkbox"
                    checked={
                      playlistAutoplay && playlistIdForAutoplay === item.playlist_meta.playlist_id
                    }
                    onChange={event => {
                      setPlaylistIDForAutoplay(
                        event.target.checked ? item.playlist_meta.playlist_id : '',
                      );
                      setPlaylistAutoplay(event.target.checked);
                    }}
                  />{' '}
                  Autoplay
                </label>
                {[
                  ['Previous', item.playlist_previous],
                  ['Next', item.playlist_next],
                ].map(
                  ([label, entry]) =>
                    typeof entry !== 'string' &&
                    entry && (
                      <Link
                        className="watch-nav-row"
                        key={label as string}
                        to={Routes.Video(entry.youtube_id)}
                      >
                        <VideoThumbnail videoThumbUrl={entry.vid_thumb} />
                        <span className="watch-compact-text">
                          <span>{label as string}</span>
                          <strong>{entry.title}</strong>
                        </span>
                      </Link>
                    ),
                )}
              </section>
            ))}
          {similarVideos?.data?.map(item => (
            <Link
              className="watch-compact"
              key={item.youtube_id}
              to={Routes.Video(item.youtube_id)}
            >
              <div className="watch-compact-thumb">
                <VideoThumbnail videoThumbUrl={item.vid_thumb_url} />
                <span>{item.player.duration_str}</span>
              </div>
              <div className="watch-compact-text">
                <strong>{item.title}</strong>
                <span>{item.channel.channel_name}</span>
                <span>{formatDate(item.published)}</span>
              </div>
            </Link>
          ))}
        </aside>
      </div>
      <PaginationDummy />
    </div>
  );
};

export default Video;
