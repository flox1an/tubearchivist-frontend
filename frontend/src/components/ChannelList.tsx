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

  const subscribeButton = (channel: ChannelType) =>
    isAdmin && (
      <button
        onClick={async () => {
          await updateChannelSubscription(channel.channel_id, !channel.channel_subscribed);
          refreshChannelList(true);
        }}
      >
        {channel.channel_subscribed ? 'Unsubscribe' : 'Subscribe'}
      </button>
    );

  if (viewStyle === 'list') {
    return (
      <div className="video-table-wrap">
        <table className="channel-table">
          <thead>
            <tr>
              <th className="col-channel">Channel</th>
              <th className="col-desc">Description</th>
              <th className="col-num">Subscribers</th>
              <th className="col-updated">Updated</th>
              {isAdmin && <th className="col-action" aria-label="Actions" />}
            </tr>
          </thead>
          <tbody>
            {channelList.map(channel => (
              <tr key={channel.channel_id}>
                <td>
                  <div className="channel-table-name">
                    <Link className="channel-card-avatar" to={Routes.Channel(channel.channel_id)}>
                      <ChannelIcon
                        channelId={channel.channel_id}
                        channelThumbUrl={channel.channel_thumb_url}
                      />
                    </Link>
                    <div className="channel-table-title">
                      <Link to={Routes.Channel(channel.channel_id)}>{channel.channel_name}</Link>
                      {channel.channel_subscribed && (
                        <span className="status-pill">Subscribed</span>
                      )}
                      <span className="channel-table-subs">
                        {channel.channel_subs != null
                          ? `${channel.channel_subs.toLocaleString()} subscribers`
                          : ''}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="col-desc">
                  <div className="channel-table-desc" title={channel.channel_description}>
                    {channel.channel_description}
                  </div>
                </td>
                <td className="col-num">
                  {channel.channel_subs != null ? channel.channel_subs.toLocaleString() : '–'}
                </td>
                <td className="col-updated">
                  {channel.channel_last_refresh ? formatDate(channel.channel_last_refresh) : ''}
                </td>
                {isAdmin && <td className="col-action">{subscribeButton(channel)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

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
              {channel.channel_subs != null && (
                <p className="muted">{channel.channel_subs.toLocaleString()} subscribers</p>
              )}
              {channel.channel_subscribed && <span className="status-pill">Subscribed</span>}
            </div>
            {subscribeButton(channel)}
          </div>
        </article>
      ))}
    </>
  );
};

export default ChannelList;
