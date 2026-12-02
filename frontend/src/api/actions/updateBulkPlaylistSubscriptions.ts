import APIClient from '../../functions/APIClient';

const updateBulkPlaylistSubscriptions = async (playlistIds: string, status: boolean) => {
  const playlists = playlistIds
    .split('\n')
    .filter((id, _, lines) => lines.length === 1 || id.trim())
    .map(playlistId => ({ playlist_id: playlistId, playlist_subscribed: status }));

  return APIClient('/api/playlist/', {
    method: 'POST',
    body: { data: playlists },
  });
};

export default updateBulkPlaylistSubscriptions;
