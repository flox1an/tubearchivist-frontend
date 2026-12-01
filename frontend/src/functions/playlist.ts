import type { PlaylistEntryType } from '../api/loader/loadPlaylistById';
import Routes from '../configuration/routes/RouteList.ts';

export const playlistVideoUrl = (videoId: string, playlistId?: string) =>
  `${Routes.Video(videoId)}${playlistId ? `?playlist=${encodeURIComponent(playlistId)}` : ''}`;

export const nextPlaylistVideo = (entries: PlaylistEntryType[], videoId: string) => {
  const current = entries.findIndex(entry => entry.youtube_id === videoId);
  return current < 0 ? undefined : entries.slice(current + 1).find(entry => entry.downloaded);
};
