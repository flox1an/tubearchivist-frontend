import { NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';
import { OutletContextType } from './Base';
import Notifications from '../components/Notifications';
import { useEffect, useState } from 'react';
import ChannelBanner from '../components/ChannelBanner';
import loadChannelNav, { ChannelNavResponseType } from '../api/loader/loadChannelNav';
import loadChannelById, { ChannelResponseType } from '../api/loader/loadChannelById';
import useIsAdmin from '../functions/useIsAdmin';
import { ApiResponseType } from '../functions/APIClient';
import NotFound from './NotFound';
import ChannelIcon from '../components/ChannelIcon';
import loadChannelAggs from '../api/loader/loadChannelAggs';
import updateChannelSubscription from '../api/actions/updateChannelSubscription';

type ChannelParams = {
  channelId: string;
};

const ChannelBase = () => {
  const { channelId } = useParams() as ChannelParams;
  const { currentPage, setCurrentPage } = useOutletContext() as OutletContextType;
  const isAdmin = useIsAdmin();

  const [channelResponse, setChannelResponse] = useState<ApiResponseType<ChannelResponseType>>();
  const [channelNav, setChannelNav] = useState<ApiResponseType<ChannelNavResponseType>>();
  const [startNotification, setStartNotification] = useState(false);
  const [videoCount, setVideoCount] = useState<number>();

  const { data: channelResponseData, error: channelResponseError } = channelResponse ?? {};
  const { data: channelNavData } = channelNav ?? {};

  const channel = channelResponseData;
  const { has_streams, has_shorts, has_playlists, has_pending, has_ignored } = channelNavData || {};

  useEffect(() => {
    (async () => {
      const channelResponse = await loadChannelById(channelId);
      setChannelResponse(channelResponse);

      const channelNavResponse = await loadChannelNav(channelId);
      setChannelNav(channelNavResponse);
      const aggs = await loadChannelAggs(channelId);
      setVideoCount(aggs.data?.total_items.value);
    })();
  }, [channelId]);

  const errorMessage = channelResponseError?.error;

  if (errorMessage) {
    return <NotFound failType="channel" />;
  }

  if (!channelId) {
    return [];
  }

  return (
    <>
      <div className="page channel-header">
        <div className="channel-header-banner">
          <ChannelBanner channelId={channelId} channelBannerUrl={channel?.channel_banner_url} />
        </div>
        {channel && (
          <div className="channel-identity">
            <div className="channel-header-avatar">
              <ChannelIcon channelId={channelId} channelThumbUrl={channel.channel_thumb_url} />
            </div>
            <div>
              <h1>{channel.channel_name}</h1>
              <p className="muted">
                {channel.channel_subs != null &&
                  `${channel.channel_subs.toLocaleString()} subscribers`}
                {videoCount != null && ` · ${videoCount.toLocaleString()} videos`}
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={async () => {
                  await updateChannelSubscription(channelId, !channel.channel_subscribed);
                  setChannelResponse(await loadChannelById(channelId));
                }}
              >
                {channel.channel_subscribed ? 'Unsubscribe' : 'Subscribe'}
              </button>
            )}
          </div>
        )}
        <nav className="tabs" aria-label="Channel sections">
          <NavLink className="tab" end to={Routes.ChannelVideo(channelId)}>
            Videos
          </NavLink>
          {has_streams && (
            <NavLink className="tab" to={Routes.ChannelStream(channelId)}>
              Streams
            </NavLink>
          )}
          {has_shorts && (
            <NavLink className="tab" to={Routes.ChannelShorts(channelId)}>
              Shorts
            </NavLink>
          )}
          {has_playlists && (
            <NavLink className="tab" to={Routes.ChannelPlaylist(channelId)}>
              Playlists
            </NavLink>
          )}
          <NavLink className="tab" to={Routes.ChannelAbout(channelId)}>
            About
          </NavLink>
          {has_pending && isAdmin && (
            <NavLink className="tab" to={Routes.DownloadsByChannelId(channelId)}>
              Downloads
            </NavLink>
          )}
          {has_ignored && isAdmin && (
            <NavLink className="tab" to={Routes.IgnoredByChannelId(channelId)}>
              Ignored
            </NavLink>
          )}
        </nav>

        <Notifications
          pageName="channel"
          includeReindex={true}
          update={startNotification}
          setShouldRefresh={() => setStartNotification(false)}
        />
      </div>

      <Outlet
        context={{
          currentPage,
          setCurrentPage,
          startNotification,
          setStartNotification,
        }}
      />
    </>
  );
};

export default ChannelBase;
