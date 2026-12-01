import { useOutletContext } from 'react-router-dom';
import loadChannelList, { ChannelsListResponse } from '../api/loader/loadChannelList';
import { LayoutGrid, List } from 'lucide-react';
import { useEffect, useState } from 'react';
import Pagination from '../components/Pagination';
import { OutletContextType } from './Base';
import ChannelList from '../components/ChannelList';
import ScrollToTopOnNavigate from '../components/ScrollToTop';
import Notifications from '../components/Notifications';
import updateBulkChannelSubscriptions from '../api/actions/updateBulkChannelSubscriptions';
import useIsAdmin from '../functions/useIsAdmin';
import { useUserConfigStore } from '../stores/UserConfigStore';
import updateUserConfig, { UserConfigType } from '../api/actions/updateUserConfig';
import { ApiResponseType } from '../functions/APIClient';
import { ViewStylesEnum, ViewStylesType } from '../configuration/constants/ViewStyle';

type ChannelOverwritesType = {
  download_format: string | null;
  autodelete_days: number | null;
  index_playlists: boolean | null;
  integrate_sponsorblock: boolean | null;
  subscriptions_channel_size: number | null;
  subscriptions_live_channel_size: number | null;
  subscriptions_shorts_channel_size: number | null;
};

export type ChannelType = {
  channel_active: boolean;
  channel_banner_url: string;
  channel_description: string;
  channel_id: string;
  channel_last_refresh: string;
  channel_name: string;
  channel_overwrites?: ChannelOverwritesType;
  channel_subs: number;
  channel_subscribed: boolean;
  channel_tags?: string[];
  channel_thumb_url: string;
  channel_tvart_url: string;
};

const Channels = () => {
  const { userConfig, setUserConfig } = useUserConfigStore();
  const { currentPage, setCurrentPage } = useOutletContext() as OutletContextType;
  const isAdmin = useIsAdmin();

  const [channelListResponse, setChannelListResponse] =
    useState<ApiResponseType<ChannelsListResponse>>();
  const [showAddForm, setShowAddForm] = useState(false);
  const [refresh, setRefresh] = useState(true);
  const [showNotification, setShowNotification] = useState(false);
  const [channelsToSubscribeTo, setChannelsToSubscribeTo] = useState('');

  const { data: channelListResponseData } = channelListResponse ?? {};

  const channels = channelListResponseData?.data;
  const pagination = channelListResponseData?.paginate;

  const handleUserConfigUpdate = async (config: Partial<UserConfigType>) => {
    const updatedUserConfig = await updateUserConfig(config);
    const { data: updatedUserConfigData } = updatedUserConfig;

    if (updatedUserConfigData) {
      setUserConfig(updatedUserConfigData);
    }
  };

  useEffect(() => {
    (async () => {
      const channelListResponse = await loadChannelList(currentPage, userConfig.show_subed_only);

      setChannelListResponse(channelListResponse);
      setShowNotification(false);
      setRefresh(false);
    })();
  }, [refresh, userConfig.show_subed_only, currentPage, pagination?.current_page]);

  return (
    <div className="page">
      <title>TA | Channels</title>
      <ScrollToTopOnNavigate />
      <div className="page-head">
        <h1>
          Channels{' '}
          {pagination?.total_hits != null && (
            <span className="collection-total">{pagination.total_hits}</span>
          )}
        </h1>
        {isAdmin && (
          <button
            className="btn-primary"
            aria-expanded={showAddForm}
            onClick={() => setShowAddForm(!showAddForm)}
          >
            Subscribe
          </button>
        )}
      </div>
      {isAdmin && showAddForm && (
        <form
          className="collection-form"
          onSubmit={async e => {
            e.preventDefault();
            if (channelsToSubscribeTo.trim()) {
              await updateBulkChannelSubscriptions(channelsToSubscribeTo, true);
              setShowNotification(true);
              setShowAddForm(false);
              setChannelsToSubscribeTo('');
            }
          }}
        >
          <label htmlFor="channel-subscribe">Subscribe to channels</label>
          <textarea
            id="channel-subscribe"
            rows={3}
            value={channelsToSubscribeTo}
            onChange={e => setChannelsToSubscribeTo(e.target.value)}
            placeholder="Channel IDs, URLs or video URLs"
          />
          <button className="btn-primary">Subscribe</button>
        </form>
      )}
      <Notifications
        pageName="all"
        update={showNotification}
        setShouldRefresh={isDone => {
          if (!isDone) setRefresh(true);
        }}
      />
      <div className="collection-controls">
        <div className="collection-chips">
          {(
            [
              ['All', null],
              ['Subscribed', true],
              ['Not subscribed', false],
            ] as const
          ).map(([label, value]) => (
            <button
              key={label}
              className="chip"
              aria-pressed={userConfig.show_subed_only === value}
              onClick={() => {
                handleUserConfigUpdate({ show_subed_only: value });
                setRefresh(true);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div>
          <button
            className="icon-btn"
            aria-label="Grid view"
            aria-pressed={userConfig.view_style_channel === ViewStylesEnum.Grid}
            onClick={() =>
              handleUserConfigUpdate({ view_style_channel: ViewStylesEnum.Grid as ViewStylesType })
            }
          >
            <LayoutGrid size={19} />
          </button>
          <button
            className="icon-btn"
            aria-label="List view"
            aria-pressed={userConfig.view_style_channel === ViewStylesEnum.List}
            onClick={() =>
              handleUserConfigUpdate({ view_style_channel: ViewStylesEnum.List as ViewStylesType })
            }
          >
            <List size={19} />
          </button>
        </div>
      </div>
      <div className={`collection-grid ${userConfig.view_style_channel}`}>
        <ChannelList channelList={channels} refreshChannelList={setRefresh} />
      </div>
      {pagination && <Pagination pagination={pagination} setPage={setCurrentPage} />}
    </div>
  );
};

export default Channels;
