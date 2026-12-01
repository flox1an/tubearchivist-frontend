import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  MoreVertical,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import Routes from '../configuration/routes/RouteList';
import { VideoType } from '../pages/Home';
import updateWatchedState from '../api/actions/updateWatchedState';
import deleteVideoProgressById from '../api/actions/deleteVideoProgressById';
import updateCustomPlaylist from '../api/actions/updateCustomPlaylist';
import formatDate from '../functions/formatDates';
import VideoThumbnail from './VideoThumbail';
import ChannelIcon from './ChannelIcon';
import { ViewStylesType } from '../configuration/constants/ViewStyle';
import { useVideoSelectionStore } from '../stores/VideoSelectionStore';
import { playlistVideoUrl } from '../functions/playlist';

type VideoListItemProps = {
  video: VideoType;
  viewStyle: ViewStylesType;
  playlistId?: string;
  showReorderButton?: boolean;
  refreshVideoList: (refresh: boolean) => void;
  shorts?: boolean;
};

type MenuAction = { label: string; icon: typeof Eye; run: () => Promise<unknown> };

const VideoListItem = ({
  video,
  viewStyle,
  playlistId,
  showReorderButton = false,
  refreshVideoList,
  shorts = false,
}: VideoListItemProps) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { selectedVideoIds, appendVideoId, removeVideoId, showSelection } =
    useVideoSelectionStore();

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (
        event instanceof KeyboardEvent
          ? event.key === 'Escape'
          : !menuRef.current?.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [menuOpen]);

  const { player, channel } = video;
  // Shorts in the grid are narrow: drop duration, date, and the actions menu to leave room for the title.
  const compact = shorts && viewStyle !== 'list';
  const isSelected = selectedVideoIds.includes(video.youtube_id);
  const progress = player.watched ? 100 : (player.progress ?? 0);
  const videoUrl = playlistVideoUrl(video.youtube_id, playlistId);

  const actions: MenuAction[] = [
    {
      label: player.watched ? 'Mark as unwatched' : 'Mark as watched',
      icon: player.watched ? EyeOff : Eye,
      run: () => updateWatchedState({ id: video.youtube_id, is_watched: !player.watched }),
    },
    ...(player.progress && !player.watched
      ? [
          {
            label: 'Clear watch progress',
            icon: RotateCcw,
            run: () => deleteVideoProgressById(video.youtube_id),
          },
        ]
      : []),
    ...(showReorderButton && playlistId
      ? (
          [
            ['top', 'Move to top', ArrowUpToLine],
            ['up', 'Move up', ChevronUp],
            ['down', 'Move down', ChevronDown],
            ['bottom', 'Move to bottom', ArrowDownToLine],
            ['remove', 'Remove from playlist', Trash2],
          ] as const
        ).map(([action, label, icon]) => ({
          label,
          icon,
          run: () => updateCustomPlaylist(action, playlistId, video.youtube_id),
        }))
      : []),
  ];

  return (
    <article
      className={`vcard ${viewStyle} ${shorts ? 'is-short' : ''} ${player.watched ? 'is-watched' : ''}`}
    >
      <Link
        to={videoUrl}
        className="vcard-thumb"
        onClick={event => {
          if (!showSelection) return;
          event.preventDefault();
          if (isSelected) removeVideoId(video.youtube_id);
          else appendVideoId(video.youtube_id);
        }}
      >
        <VideoThumbnail videoThumbUrl={video.vid_thumb_url} />
        {!compact && player.duration_str && (
          <span className="vcard-duration">{player.duration_str}</span>
        )}
        {player.watched && (
          <span className="vcard-stamp">
            <Check size={12} strokeWidth={3} /> Watched
          </span>
        )}
        {progress > 0 && (
          <span className="vcard-progress" aria-hidden>
            <span style={{ width: `${progress}%` }} />
          </span>
        )}
        {showSelection && (
          <span className={`vcard-select ${isSelected ? 'on' : ''}`} aria-hidden>
            {isSelected && <Check size={16} strokeWidth={3} />}
          </span>
        )}
      </Link>

      <div className="vcard-body">
        {viewStyle !== 'list' && (
          <Link
            to={Routes.Channel(channel.channel_id)}
            className="vcard-avatar"
            aria-label={channel.channel_name}
          >
            <ChannelIcon
              channelId={channel.channel_id}
              channelThumbUrl={channel.channel_thumb_url}
            />
          </Link>
        )}
        <div className="vcard-text">
          <Link to={videoUrl} className="vcard-title" title={video.title}>
            {video.title}
          </Link>
          <div className="vcard-byline">
            <Link to={Routes.Channel(channel.channel_id)} className="vcard-channel">
              {channel.channel_name}
            </Link>
            {!compact && (
              <span className="vcard-meta">
                {formatDate(video.published)}
                {viewStyle === 'list' && video.stats?.view_count > 0 && (
                  <>
                    {' '}
                    ·{' '}
                    {Intl.NumberFormat(undefined, { notation: 'compact' }).format(
                      video.stats.view_count,
                    )}{' '}
                    views
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        {!compact && (
          <div className="vcard-menu" ref={menuRef}>
            <button
              className="icon-btn"
              aria-label="More actions"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(open => !open)}
            >
              <MoreVertical size={18} />
            </button>
            {menuOpen && (
              <div className="menu" role="menu">
                {actions.map(({ label, icon: Icon, run }) => (
                  <button
                    key={label}
                    role="menuitem"
                    onClick={async () => {
                      setMenuOpen(false);
                      await run();
                      refreshVideoList(true);
                    }}
                  >
                    <Icon size={16} aria-hidden /> {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
};

export default VideoListItem;
