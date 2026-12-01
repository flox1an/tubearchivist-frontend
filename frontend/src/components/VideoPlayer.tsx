import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Info,
  Maximize,
  Minimize,
  Monitor,
  Pause,
  PictureInPicture2,
  Play,
  Settings,
  Subtitles,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import updateVideoProgressById from '../api/actions/updateVideoProgressById';
import type { VideoResponseType } from '../api/loader/loadVideoById';
import getApiUrl from '../configuration/getApiUrl';
import formatTime from '../functions/formatTime';
import type { SponsorBlockType } from '../pages/Video';
import { useUiPrefsStore } from '../stores/UiPrefsStore';

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3];
// MP4 codec strings for the streams TubeArchivist reports, so the browser can be asked
// whether it decodes the file before it silently fails (Safari/iOS rejects VP9/AV1 with Opus).
const CODEC_MIME: Record<string, string> = {
  h264: 'avc1.640028',
  hevc: 'hvc1.1.6.L93.B0',
  vp9: 'vp09.00.10.08',
  av1: 'av01.0.08M.08',
  aac: 'mp4a.40.2',
  opus: 'opus',
};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const time = (value: number) => formatTime(Number.isFinite(value) ? Math.max(0, value) : 0);

type VideoPlayerProps = {
  video: VideoResponseType;
  sponsorBlock?: SponsorBlockType;
  autoplay?: boolean;
  onWatchStateChanged?: (status: boolean) => void;
  onVideoEnd?: () => void;
  seekToTimestamp?: number;
  setSeekToTimestamp?: (timestamp: number | undefined) => void;
};

export type SkippedSegmentType = { from: number; to: number };
export type SponsorSegmentsSkippedType = Record<string, SkippedSegmentType>;

// Labels and colors follow the SponsorBlock extension.
const SEGMENT_CATEGORIES: Record<string, { label: string; color: string }> = {
  sponsor: { label: 'Sponsor', color: '#00d400' },
  selfpromo: { label: 'Self-promotion', color: '#ffff00' },
  interaction: { label: 'Interaction reminder', color: '#cc00ff' },
  intro: { label: 'Intro', color: '#00ffff' },
  outro: { label: 'Outro', color: '#0202ed' },
  preview: { label: 'Preview / recap', color: '#008fd6' },
  music_offtopic: { label: 'Non-music section', color: '#ff9900' },
  filler: { label: 'Filler', color: '#7300ff' },
  poi_highlight: { label: 'Highlight', color: '#ff1684' },
  exclusive_access: { label: 'Exclusive access', color: '#008a5c' },
};

function Control({
  label,
  shortcut,
  children,
  onClick,
  active,
  disabled,
}: {
  label: string;
  shortcut?: string;
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="player-button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
      <span className="player-tooltip">
        {label}
        {shortcut && (
          <>
            {' '}
            <kbd>{shortcut}</kbd>
          </>
        )}
      </span>
    </button>
  );
}

const shortcuts = [
  ['Space / K', 'Play or pause'],
  ['J / L', 'Back / forward 10 seconds'],
  ['← / →', 'Back / forward 5 seconds'],
  ['↑ / ↓', 'Volume up / down'],
  ['M', 'Mute'],
  ['F', 'Fullscreen'],
  ['T', 'Theater mode'],
  ['C', 'Captions'],
  ['I', 'Picture in picture'],
  ['< / >', 'Slower / faster'],
  ['=', 'Normal speed'],
  ['0–9', 'Seek to 0–90%'],
  ['?', 'Show shortcuts'],
  ['Esc', 'Close shortcuts or exit theater'],
];

export default function VideoPlayer({
  video,
  sponsorBlock,
  autoplay = false,
  onWatchStateChanged,
  onVideoEnd,
  seekToTimestamp,
  setSeekToTimestamp,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  const bufferTimer = useRef<number | undefined>(undefined);
  const flashTimer = useRef<number | undefined>(undefined);
  const seekTimer = useRef<number | undefined>(undefined);
  const lastTap = useRef<{ zone: string; at: number } | null>(null);
  const lastReport = useRef(0);
  const lastVolume = useRef(1);
  const [params] = useSearchParams();
  const { theater, setTheater } = useUiPrefsStore();
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [visible, setVisible] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(() => {
    const n = Number(localStorage.getItem('playerVolume') ?? 1);
    return Number.isFinite(n) ? clamp(n, 0, 1) : 1;
  });
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(() => {
    const n = Number(localStorage.getItem('playerSpeed') || 1);
    return SPEEDS.includes(n) ? n : 1;
  });
  const [subtitle, setSubtitle] = useState(() => localStorage.getItem('playerSubtitleLang') || '');
  const [subtitleIndex, setSubtitleIndex] = useState(-1);
  const [remaining, setRemaining] = useState(false);
  const [settings, setSettings] = useState<'main' | 'speed' | 'subtitles' | null>(null);
  const [help, setHelp] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [flash, setFlash] = useState<'play' | 'pause' | null>(null);
  const [seekBubble, setSeekBubble] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [skipped, setSkipped] = useState<SponsorSegmentsSkippedType>({});
  const tracks = video.subtitles || [];
  const source = `${getApiUrl()}${video.media_url}`;
  const initialPosition = params.get('t') ?? String(video.player?.position || '');
  const codecs = [...new Set((video.streams || []).map(stream => stream.codec))];
  const codecProbe = (video.streams || []).map(stream => CODEC_MIME[stream.codec]).filter(Boolean);
  const unsupportedCodecs =
    codecProbe.length > 0 &&
    document.createElement('video').canPlayType(`video/mp4; codecs="${codecProbe.join(', ')}"`) ===
      '';

  const showControls = () => {
    setVisible(true);
    clearTimeout(hideTimer.current);
    if (videoRef.current && !videoRef.current.paused && !settings && !help && !dragging)
      hideTimer.current = setTimeout(() => setVisible(false), 2000);
  };
  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    const next = el.paused ? 'play' : 'pause';
    if (el.paused) void el.play().catch(() => {});
    else el.pause();
    setFlash(next);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 650);
    showControls();
  };
  const seek = (value: number) => {
    const el = videoRef.current;
    if (el && Number.isFinite(el.duration)) el.currentTime = clamp(value, 0, el.duration);
  };
  const seekBy = (delta: number) => {
    const el = videoRef.current;
    if (!el) return;
    seek(el.currentTime + delta);
    setSeekBubble(previous =>
      previous && Math.sign(previous) === Math.sign(delta) ? previous + delta : delta,
    );
    clearTimeout(seekTimer.current);
    seekTimer.current = setTimeout(() => setSeekBubble(0), 900);
    showControls();
  };
  const changeVolume = (value: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.volume = clamp(value, 0, 1);
    el.muted = false;
    if (el.volume > 0) lastVolume.current = el.volume;
  };
  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.muted || el.volume === 0) {
      el.muted = false;
      if (!el.volume) el.volume = lastVolume.current || 1;
    } else {
      lastVolume.current = el.volume;
      el.muted = true;
    }
  };
  const changeSpeed = (value: number) => {
    if (videoRef.current) videoRef.current.playbackRate = value;
    setSpeed(value);
    localStorage.setItem('playerSpeed', String(value));
  };
  const selectSubtitle = (lang: string, index = tracks.findIndex(track => track.lang === lang)) => {
    const el = videoRef.current;
    if (!el) return;
    Array.from(el.textTracks).forEach((track, trackIndex) => {
      track.mode = lang && trackIndex === index ? 'showing' : 'disabled';
    });
    setSubtitleIndex(lang ? index : -1);
    setSubtitle(lang);
    if (lang) localStorage.setItem('playerSubtitleLang', lang);
  };
  const toggleCaptions = () =>
    selectSubtitle(
      subtitle ? '' : localStorage.getItem('playerSubtitleLang') || tracks[0]?.lang || '',
    );
  const toggleFullscreen = () => {
    const el = videoRef.current as
      | (HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
          webkitExitFullscreen?: () => void;
          webkitDisplayingFullscreen?: boolean;
        })
      | null;
    if (el?.webkitDisplayingFullscreen) {
      el.webkitExitFullscreen?.();
    } else if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (document.fullscreenEnabled && rootRef.current?.requestFullscreen) {
      void rootRef.current.requestFullscreen().catch(() => {
        try {
          el?.webkitEnterFullscreen?.();
        } catch {
          // Native fullscreen can require a fresh user gesture.
        }
      });
    } else {
      try {
        el?.webkitEnterFullscreen?.();
      } catch {
        // Native fullscreen is unavailable until the video is ready.
      }
    }
  };
  const togglePip = () => {
    const el = videoRef.current;
    if (!el || !document.pictureInPictureEnabled) return;
    if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => {});
    else void el.requestPictureInPicture().catch(() => {});
  };
  const report = async (position: number) => {
    const response = await updateVideoProgressById({
      youtubeId: video.youtube_id,
      currentProgress: position,
    });
    if (response?.data?.watched && !video.player.watched) onWatchStateChanged?.(true);
  };

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.volume = volume;
    if (volume > 0) lastVolume.current = volume;
    el.playbackRate = speed;
    const saved = localStorage.getItem('playerSubtitleLang') || '';
    selectSubtitle(tracks.some(track => track.lang === saved) ? saved : '');
    lastReport.current = 0;
    setSkipped({});
    setStarted(false);
    setCurrent(0);
    setBuffered(0);
    // Settings are restored when the source changes, not on every control interaction.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  useEffect(() => {
    if (seekToTimestamp === undefined || !videoRef.current) return;
    const el = videoRef.current;
    const apply = () => {
      if (!Number.isFinite(el.duration) || seekToTimestamp > el.duration) return;
      el.currentTime = Math.max(0, seekToTimestamp);
      void el.play().catch(() => {});
      setSeekToTimestamp?.(undefined);
      window.scroll(0, 0);
    };
    apply();
    el.addEventListener('loadedmetadata', apply);
    return () => el.removeEventListener('loadedmetadata', apply);
  }, [seekToTimestamp, setSeekToTimestamp, source]);

  useEffect(() => {
    const el = videoRef.current;
    const update = () => setFullscreen(!!document.fullscreenElement);
    const enterNative = () => setFullscreen(true);
    const exitNative = () => setFullscreen(false);
    document.addEventListener('fullscreenchange', update);
    el?.addEventListener('webkitbeginfullscreen', enterNative);
    el?.addEventListener('webkitendfullscreen', exitNative);
    return () => {
      document.removeEventListener('fullscreenchange', update);
      el?.removeEventListener('webkitbeginfullscreen', enterNative);
      el?.removeEventListener('webkitendfullscreen', exitNative);
    };
  }, [source]);
  useEffect(() => {
    if (!playing || settings || help || dragging) return;
    hideTimer.current = setTimeout(() => setVisible(false), 2000);
    return () => clearTimeout(hideTimer.current);
  }, [playing, settings, help, dragging]);
  const controlsHidden = !visible && playing && !settings && !help && !dragging;
  useEffect(
    () => () => {
      clearTimeout(bufferTimer.current);
      clearTimeout(flashTimer.current);
      clearTimeout(seekTimer.current);
    },
    [],
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
        ) ||
        target?.isContentEditable ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (e.key === 'Escape') {
        if (help) setHelp(false);
        else if (settings) setSettings(null);
        else if (!document.fullscreenElement && theater) setTheater(false);
        showControls();
        return;
      }
      if (help) return;
      const key = e.key.toLowerCase();
      if (
        ![
          ' ',
          'k',
          'j',
          'l',
          'arrowleft',
          'arrowright',
          'arrowup',
          'arrowdown',
          'm',
          'f',
          't',
          'c',
          'i',
          '<',
          '>',
          '=',
          '?',
          ...'0123456789',
        ].includes(key)
      )
        return;
      e.preventDefault();
      showControls();
      switch (key) {
        case ' ':
        case 'k':
          togglePlay();
          break;
        case 'j':
          seekBy(-10);
          break;
        case 'l':
          seekBy(10);
          break;
        case 'arrowleft':
          seekBy(-5);
          break;
        case 'arrowright':
          seekBy(5);
          break;
        case 'arrowup':
          changeVolume((videoRef.current?.volume || 0) + 0.05);
          break;
        case 'arrowdown':
          changeVolume((videoRef.current?.volume || 0) - 0.05);
          break;
        case 'm':
          toggleMute();
          break;
        case 'f':
          toggleFullscreen();
          break;
        case 't':
          setTheater(!theater);
          break;
        case 'c':
          toggleCaptions();
          break;
        case 'i':
          togglePip();
          break;
        case '<':
          changeSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(speed) - 1)]);
          break;
        case '>':
          changeSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed) + 1)]);
          break;
        case '=':
          changeSpeed(1);
          break;
        case '?':
          setHelp(true);
          break;
        default:
          seek(((videoRef.current?.duration || 0) * Number(key)) / 10);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: video.title,
      artist: video.channel.channel_name,
      artwork: [{ src: `${getApiUrl()}${video.vid_thumb_url}` }],
    });
    navigator.mediaSession.setActionHandler('play', () => {
      void videoRef.current?.play().catch(() => {});
    });
    navigator.mediaSession.setActionHandler('pause', () => videoRef.current?.pause());
    navigator.mediaSession.setActionHandler('seekbackward', details =>
      seekBy(-(details.seekOffset || 10)),
    );
    navigator.mediaSession.setActionHandler('seekforward', details =>
      seekBy(details.seekOffset || 10),
    );
    return () => {
      ['play', 'pause', 'seekbackward', 'seekforward'].forEach(action =>
        navigator.mediaSession.setActionHandler(action as MediaSessionAction, null),
      );
    };
    // Media session is associated with the current video.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.youtube_id]);

  const updateHover = (event: PointerEvent<HTMLDivElement>, doSeek: boolean) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const fraction = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    setHover(fraction);
    if (doSeek) seek(fraction * duration);
  };
  const percentage = duration > 0 ? clamp((current / duration) * 100, 0, 100) : 0;
  const selectedLabel = tracks[subtitleIndex]?.name || 'Off';
  return (
    <>
      <div
        id="player"
        ref={rootRef}
        className={`player${theater ? ' is-theater' : ''}${controlsHidden ? ' controls-hidden' : ''}`}
        onMouseMove={showControls}
        onFocusCapture={showControls}
      >
        <video
          id="video-item"
          key={source}
          ref={videoRef}
          poster={`${getApiUrl()}${video.vid_thumb_url}`}
          crossOrigin="use-credentials"
          playsInline
          autoPlay={autoplay}
          onLoadedMetadata={e => {
            setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0);
          }}
          onDurationChange={e =>
            setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)
          }
          onPlay={() => {
            setPlaying(true);
            setStarted(true);
          }}
          onPlaying={() => {
            clearTimeout(bufferTimer.current);
            setBuffering(false);
          }}
          onWaiting={() => {
            clearTimeout(bufferTimer.current);
            bufferTimer.current = setTimeout(() => setBuffering(true), 200);
          }}
          onCanPlay={() => {
            clearTimeout(bufferTimer.current);
            setBuffering(false);
          }}
          onProgress={e => {
            const el = e.currentTarget;
            setBuffered(
              el.buffered.length && el.duration
                ? (el.buffered.end(el.buffered.length - 1) / el.duration) * 100
                : 0,
            );
          }}
          onVolumeChange={e => {
            setVolume(e.currentTarget.volume);
            setMuted(e.currentTarget.muted);
            localStorage.setItem('playerVolume', String(e.currentTarget.volume));
          }}
          onRateChange={e => {
            setSpeed(e.currentTarget.playbackRate);
            localStorage.setItem('playerSpeed', String(e.currentTarget.playbackRate));
          }}
          onTimeUpdate={e => {
            const el = e.currentTarget;
            const now = el.currentTime;
            setCurrent(now);
            sponsorBlock?.segments.forEach(segment => {
              const [from, to] = segment.segment;
              if (segment.actionType === 'skip' && now >= from && now <= from + 0.3) {
                el.currentTime = to;
                setSkipped(previous => ({ ...previous, [segment.UUID]: { from, to } }));
              }
              if (now > to + 10)
                setSkipped(previous => {
                  if (!previous[segment.UUID]) return previous;
                  const next = { ...previous };
                  delete next[segment.UUID];
                  return next;
                });
            });
            if (
              now >= 10 &&
              Math.abs(now - lastReport.current) >= 10 &&
              !(now < 10 && now === el.duration)
            ) {
              lastReport.current = now;
              void report(now);
            }
          }}
          onPause={e => {
            setPlaying(false);
            clearTimeout(bufferTimer.current);
            setBuffering(false);
            const el = e.currentTarget;
            if (!el.ended && el.currentTime >= 10 && el.currentTime <= el.duration * 0.95)
              void report(el.currentTime);
          }}
          onEnded={e => {
            setPlaying(false);
            setSkipped({});
            void report(e.currentTarget.currentTime);
            onVideoEnd?.();
          }}
        >
          <source src={`${source}#t=${initialPosition}`} type="video/mp4" id="video-source" />
          {tracks.map((track, index) => (
            <track
              key={`${track.lang}-${index}`}
              kind="subtitles"
              label={`${track.name}${track.source === 'auto' ? ' (auto)' : ''}`}
              srcLang={track.lang}
              src={`${getApiUrl()}${track.media_url}`}
            />
          ))}
        </video>
        <div
          className="player-touch"
          onClick={e => {
            if (e.detail !== 0) togglePlay();
          }}
          onTouchEnd={e => {
            e.preventDefault();
            const rect = e.currentTarget.getBoundingClientRect();
            const x = (e.changedTouches[0].clientX - rect.left) / rect.width;
            const zone = x < 0.25 ? 'left' : x > 0.75 ? 'right' : 'center';
            const now = Date.now();
            if (zone === 'center') {
              lastTap.current = null;
              if (!visible) showControls();
              else togglePlay();
            } else if (lastTap.current?.zone === zone && now - lastTap.current.at < 300) {
              seekBy(zone === 'left' ? -10 : 10);
              lastTap.current = { zone, at: now };
            } else {
              lastTap.current = { zone, at: now };
              showControls();
            }
          }}
        />
        {unsupportedCodecs && (
          <p className="player-unsupported">
            This device can't decode this video ({codecs.join(', ')}). Re-download it as H.264 with
            AAC audio to play it on iOS.
          </p>
        )}
        {!started && !playing && (
          <button
            type="button"
            className="player-big-play"
            aria-label="Play video"
            onClick={togglePlay}
          >
            <Play size={34} fill="currentColor" />
          </button>
        )}
        {flash && (
          <div className="player-flash" aria-hidden="true">
            {flash === 'play' ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
          </div>
        )}
        {buffering && <div className="player-spinner" role="status" aria-label="Buffering" />}
        {!!seekBubble && (
          <div
            className={`player-seek-bubble ${seekBubble < 0 ? 'back' : 'forward'}`}
            aria-live="polite"
          >
            {seekBubble > 0 ? '+' : ''}
            {seekBubble}s
          </div>
        )}
        <div className="player-controls" aria-hidden={controlsHidden}>
          <div
            className="player-progress"
            role="slider"
            tabIndex={0}
            aria-label="Video progress"
            aria-valuemin={0}
            aria-valuemax={Math.floor(duration)}
            aria-valuenow={Math.floor(current)}
            aria-valuetext={`${time(current)} of ${time(duration)}`}
            onPointerDown={e => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragging(true);
              updateHover(e, true);
            }}
            onPointerMove={e => updateHover(e, dragging)}
            onPointerUp={e => {
              updateHover(e, true);
              setDragging(false);
            }}
            onPointerCancel={() => setDragging(false)}
            onPointerLeave={() => {
              if (!dragging) setHover(null);
            }}
          >
            <div className="player-track">
              <span className="player-buffered" style={{ width: `${buffered}%` }} />
              {hover !== null && (
                <span className="player-hover-fill" style={{ width: `${hover * 100}%` }} />
              )}
              {sponsorBlock?.segments.map(segment => (
                <span
                  key={segment.UUID}
                  className="player-segment"
                  style={{
                    left: `${duration ? clamp((segment.segment[0] / duration) * 100, 0, 100) : 0}%`,
                    width: `${duration ? clamp(((segment.segment[1] - segment.segment[0]) / duration) * 100, 0, 100) : 0}%`,
                    background: SEGMENT_CATEGORIES[segment.category]?.color,
                  }}
                />
              ))}
              <span className="player-played" style={{ width: `${percentage}%` }} />
              <span className="player-scrubber" style={{ left: `${percentage}%` }} />
            </div>
            {hover !== null && (
              <span
                className="player-time-tooltip"
                style={{ left: `${clamp(hover * 100, 3, 97)}%` }}
              >
                {(() => {
                  const at = hover * duration;
                  const hovered = sponsorBlock?.segments.find(
                    s => at >= s.segment[0] && at <= s.segment[1],
                  );
                  return hovered ? (
                    <>
                      {SEGMENT_CATEGORIES[hovered.category]?.label ?? hovered.category}
                      <br />
                    </>
                  ) : null;
                })()}
                {time(hover * duration)}
              </span>
            )}
          </div>
          <div className="player-control-row">
            <div className="player-control-group">
              <Control label={playing ? 'Pause' : 'Play'} shortcut="K" onClick={togglePlay}>
                {playing ? <Pause /> : <Play />}
              </Control>
              <div className="player-volume">
                <Control
                  label={muted || !volume ? 'Unmute' : 'Mute'}
                  shortcut="M"
                  onClick={toggleMute}
                >
                  {muted || !volume ? <VolumeX /> : volume < 0.5 ? <Volume1 /> : <Volume2 />}
                </Control>
                <input
                  aria-label="Volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={muted ? 0 : volume}
                  onChange={e => changeVolume(Number(e.target.value))}
                />
              </div>
              <button
                type="button"
                className="player-time"
                onClick={() => setRemaining(!remaining)}
                aria-label={remaining ? 'Show elapsed time' : 'Show remaining time'}
              >
                {remaining ? '-' : ''}
                {time(remaining ? duration - current : current)} <span>/ {time(duration)}</span>
              </button>
            </div>
            <div className="player-control-group">
              <Control
                label={subtitle ? 'Turn captions off' : 'Turn captions on'}
                shortcut="C"
                active={!!subtitle}
                disabled={!tracks.length}
                onClick={toggleCaptions}
              >
                <Subtitles />
              </Control>
              <div className="player-settings">
                <Control label="Settings" onClick={() => setSettings(settings ? null : 'main')}>
                  <Settings />
                </Control>
                {settings && (
                  <div
                    className="player-menu"
                    role="menu"
                    onKeyDown={e => {
                      if (e.key === 'Escape') {
                        e.stopPropagation();
                        setSettings(null);
                      }
                    }}
                  >
                    {settings === 'main' ? (
                      <>
                        <button role="menuitem" onClick={() => setSettings('speed')}>
                          Speed{' '}
                          <span>
                            {speed}× <ChevronRight size={16} />
                          </span>
                        </button>
                        <button role="menuitem" onClick={() => setSettings('subtitles')}>
                          Subtitles{' '}
                          <span>
                            {selectedLabel} <ChevronRight size={16} />
                          </span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          role="menuitem"
                          className="player-menu-back"
                          onClick={() => setSettings('main')}
                        >
                          <ChevronLeft size={16} /> {settings === 'speed' ? 'Speed' : 'Subtitles'}
                        </button>
                        {settings === 'speed' ? (
                          SPEEDS.map(value => (
                            <button
                              key={value}
                              role="menuitemradio"
                              aria-checked={speed === value}
                              onClick={() => {
                                changeSpeed(value);
                                setSettings(null);
                              }}
                            >
                              {value}× {speed === value && <Check size={16} />}
                            </button>
                          ))
                        ) : (
                          <>
                            <button
                              role="menuitemradio"
                              aria-checked={!subtitle}
                              onClick={() => {
                                selectSubtitle('');
                                setSettings(null);
                              }}
                            >
                              Off {!subtitle && <Check size={16} />}
                            </button>
                            {tracks.map((track, index) => (
                              <button
                                key={`${track.lang}-${index}`}
                                role="menuitemradio"
                                aria-checked={subtitleIndex === index}
                                onClick={() => {
                                  selectSubtitle(track.lang, index);
                                  setSettings(null);
                                }}
                              >
                                {track.name}
                                {track.source === 'auto' ? ' (auto)' : ''}{' '}
                                {subtitleIndex === index && <Check size={16} />}
                              </button>
                            ))}
                          </>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
              {typeof document !== 'undefined' && document.pictureInPictureEnabled && (
                <div className="player-desktop">
                  <Control label="Picture in picture" shortcut="I" onClick={togglePip}>
                    <PictureInPicture2 />
                  </Control>
                </div>
              )}
              <div className="player-desktop">
                <Control
                  label={theater ? 'Exit theater mode' : 'Theater mode'}
                  shortcut="T"
                  active={theater}
                  onClick={() => setTheater(!theater)}
                >
                  <Monitor />
                </Control>
              </div>
              <Control
                label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                shortcut="F"
                onClick={toggleFullscreen}
              >
                {fullscreen ? <Minimize /> : <Maximize />}
              </Control>
            </div>
          </div>
        </div>
        {help && (
          <div className="player-dialog-backdrop" onClick={() => setHelp(false)}>
            <div
              className="player-dialog"
              role="dialog"
              aria-modal="true"
              aria-label="Keyboard shortcuts"
              onClick={e => e.stopPropagation()}
            >
              <div className="player-dialog-head">
                <h2>Keyboard shortcuts</h2>
                <Control label="Close shortcuts" onClick={() => setHelp(false)}>
                  <X />
                </Control>
              </div>
              <dl>
                {shortcuts.map(([key, description]) => (
                  <div key={key}>
                    <dt>
                      <kbd>{key}</kbd>
                    </dt>
                    <dd>{description}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </div>
      {sponsorBlock?.is_enabled && (
        <div id="sponsorblock" className="player-notices muted">
          {sponsorBlock.segments.length > 0 && (
            <details className="player-segment-list">
              <summary>
                {sponsorBlock.segments.length} SponsorBlock{' '}
                {sponsorBlock.segments.length === 1 ? 'segment' : 'segments'}
              </summary>
              <ul>
                {sponsorBlock.segments.map(segment => (
                  <li key={segment.UUID}>
                    <span
                      className="player-segment-swatch"
                      style={{ background: SEGMENT_CATEGORIES[segment.category]?.color }}
                      aria-hidden
                    />
                    <span>
                      {SEGMENT_CATEGORIES[segment.category]?.label ?? segment.category}
                      {', '}
                      {time(segment.segment[0])} to {time(segment.segment[1])}
                      {segment.actionType === 'skip' ? ' (skipped)' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {sponsorBlock.has_unlocked && (
            <p>
              <CircleHelp size={16} />{' '}
              <span>
                This video has unlocked sponsor segments. Go to{' '}
                <a
                  href={`https://www.youtube.com/watch?v=${video.youtube_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  this video on YouTube
                </a>{' '}
                and vote on the segments using the{' '}
                <a href="https://sponsor.ajay.app/" target="_blank" rel="noopener noreferrer">
                  SponsorBlock
                </a>{' '}
                extension.
              </span>
            </p>
          )}
          {Object.entries(skipped).map(([id, segment]) => (
            <p key={id}>
              <Info size={16} /> Skipped sponsor segment from {time(segment.from)} to{' '}
              {time(segment.to)}.
            </p>
          ))}
        </div>
      )}
    </>
  );
}
