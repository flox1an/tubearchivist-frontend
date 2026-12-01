import { Link } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';
import updateChannelSubscription from '../api/actions/updateChannelSubscription';
import ChannelIcon from './ChannelIcon';
import useIsAdmin from '../functions/useIsAdmin';

type ChannelOverviewProps = {
  channelId: string;
  channelname: string;
  channelSubs: number;
  channelSubscribed: boolean;
  channelThumbUrl: string;
  setRefresh: (status: boolean) => void;
};

const ChannelOverview = ({
  channelId,
  channelSubs,
  channelSubscribed,
  channelname,
  channelThumbUrl,
  setRefresh,
}: ChannelOverviewProps) => {
  const isAdmin = useIsAdmin();

  return (
    <div className="watch-channel">
      <Link
        className="watch-channel-avatar"
        to={Routes.Channel(channelId)}
        aria-label={channelname}
      >
        <ChannelIcon channelId={channelId} channelThumbUrl={channelThumbUrl} />
      </Link>
      <div className="watch-channel-info">
        <Link to={Routes.ChannelVideo(channelId)}>
          <strong>{channelname}</strong>
        </Link>
        {channelSubs !== null && <span>{channelSubs.toLocaleString()} subscribers</span>}
      </div>
      {isAdmin && (
        <button
          onClick={async () => {
            await updateChannelSubscription(channelId, !channelSubscribed);
            setRefresh(true);
          }}
        >
          {channelSubscribed ? 'Unsubscribe' : 'Subscribe'}
        </button>
      )}
    </div>
  );
};

export default ChannelOverview;
