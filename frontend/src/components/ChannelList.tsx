import formatDate from '../functions/formatDates';
import { Link } from 'react-router-dom';
import { ChannelType } from '../pages/Channels';
import Routes from '../configuration/routes/RouteList';
import updateChannelSubscription from '../api/actions/updateChannelSubscription';
import ChannelIcon from './ChannelIcon';
import ChannelBanner from './ChannelBanner';
import LoadingIndicator from './LoadingIndicator';
import { useUserConfigStore } from '../stores/UserConfigStore';
import useIsAdmin from '../functions/useIsAdmin';

type ChannelListProps = {
  channelList: ChannelType[] | undefined;
  refreshChannelList: (refresh: boolean) => void;
};

const ChannelList = ({ channelList, refreshChannelList }: ChannelListProps) => {
  const { userConfig } = useUserConfigStore();
  const isAdmin = useIsAdmin();
  const viewStyle = userConfig.view_style_channel;

  if (!channelList) {
    return <LoadingIndicator />;
  }
  if (channelList.length === 0) return <p className="empty-state">No channels found.</p>;

  return (
    <>
      {channelList.map(channel => (
        <article key={channel.channel_id} className={`channel-card ${viewStyle}`}>
          <Link className="channel-card-banner" to={Routes.Channel(channel.channel_id)}>
            <ChannelBanner
              channelId={channel.channel_id}
              channelBannerUrl={channel.channel_tvart_url || channel.channel_banner_url}
            />
          </Link>
          <div className="channel-card-body">
            <Link className="channel-card-avatar" to={Routes.Channel(channel.channel_id)}>
              <ChannelIcon
                channelId={channel.channel_id}
                channelThumbUrl={channel.channel_thumb_url}
              />
            </Link>
            <div className="channel-card-info">
              <h3>
                <Link to={Routes.Channel(channel.channel_id)}>{channel.channel_name}</Link>
              </h3>
              {viewStyle !== 'list' && channel.channel_subs != null && (
                <p className="muted">{channel.channel_subs.toLocaleString()} subscribers</p>
              )}
              {channel.channel_subscribed && <span className="status-pill">Subscribed</span>}
              {viewStyle === 'list' && channel.channel_description && (
                <p className="channel-card-desc">{channel.channel_description}</p>
              )}
            </div>
            {viewStyle === 'list' && (
              <div className="channel-card-stats">
                <span>
                  {channel.channel_subs != null ? channel.channel_subs.toLocaleString() : '–'}{' '}
                  subscribers
                </span>
                <span>
                  {channel.channel_last_refresh
                    ? `Updated ${formatDate(channel.channel_last_refresh)}`
                    : ''}
                </span>
              </div>
            )}
            {isAdmin && (
              <button
                onClick={async () => {
                  await updateChannelSubscription(channel.channel_id, !channel.channel_subscribed);
                  refreshChannelList(true);
                }}
              >
                {channel.channel_subscribed ? 'Unsubscribe' : 'Subscribe'}
              </button>
            )}
          </div>
        </article>
      ))}
    </>
  );
};

export default ChannelList;
