import APIClient from '../../functions/APIClient';

const updateBulkChannelSubscriptions = async (channelIds: string, status: boolean) => {
  const channels = channelIds
    .split('\n')
    .filter((id, _, lines) => lines.length === 1 || id.trim())
    .map(channelId => ({ channel_id: channelId, channel_subscribed: status }));

  return APIClient('/api/channel/', {
    method: 'POST',
    body: { data: channels },
  });
};

export default updateBulkChannelSubscriptions;
