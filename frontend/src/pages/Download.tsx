import { useEffect, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { ChevronDown, Download as DownloadIcon, LayoutGrid, List, LoaderCircle, Plus, RefreshCw, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { ConfigType } from './Home';
import loadDownloadQueue from '../api/loader/loadDownloadQueue';
import { OutletContextType } from './Base';
import Pagination, { PaginationType } from '../components/Pagination';
import { ViewStylesEnum, ViewStylesType } from '../configuration/constants/ViewStyle';
import updateDownloadQueue from '../api/actions/updateDownloadQueue';
import updateTaskByName from '../api/actions/updateTaskByName';
import { pollTasks, useOnTasksTick, useTaskRunning } from '../stores/TaskStore';
import ScrollToTopOnNavigate from '../components/ScrollToTop';
import '../styles/downloads.css';
import DownloadListItem from '../components/DownloadListItem';
import loadDownloadAggs, { DownloadAggsType } from '../api/loader/loadDownloadAggs';
import { useUserConfigStore } from '../stores/UserConfigStore';
import updateUserConfig, { UserConfigType } from '../api/actions/updateUserConfig';
import { ApiResponseType } from '../functions/APIClient';
import deleteDownloadQueueByFilter from '../api/actions/deleteDownloadQueueByFilter';
import updateDownloadQueueByFilter, {
  DownloadQueueStatus,
} from '../api/actions/updateDownloadQueueByFilter';

export type DownloadItem = {
  auto_start: boolean;
  channel_id: string;
  channel_indexed: boolean;
  channel_name: string;
  duration: string;
  message?: string;
  published: string | null;
  status: string;
  timestamp: number | null;
  title: string;
  vid_thumb_url: string | null;
  vid_type: string;
  youtube_id: string;
  _index: string;
  _score: number;
};

export type DownloadResponseType = {
  data?: DownloadItem[];
  config?: ConfigType;
  paginate?: PaginationType;
};

const Download = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { userConfig, setUserConfig } = useUserConfigStore();
  const { currentPage, setCurrentPage } = useOutletContext() as OutletContextType;

  const channelFilterFromUrl = searchParams.get('channel');
  const ignoredOnlyParam = searchParams.get('ignored');
  const vidTypeFilterFromUrl = searchParams.get('vid-type');
  const errorFilterFromUrl = searchParams.get('error');

  const [refreshNonce, setRefreshNonce] = useState(0);
  const [showHiddenForm, setShowHiddenForm] = useState(false);
  const [addAsAutoStart, setAddAsAutoStart] = useState(false);
  const [addAsFlat, setAddAsFlat] = useState(false);
  const [addAsForce, setAddAsForce] = useState(false);
  const [showQueueActions, setShowQueueActions] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const downloadPending = useTaskRunning('download:run');
  const rescanPending = useTaskRunning('download:scan');

  const [lastVideoCount, setLastVideoCount] = useState(0);

  const [downloadQueueText, setDownloadQueueText] = useState('');

  const [downloadResponse, setDownloadResponse] = useState<ApiResponseType<DownloadResponseType>>();
  const [downloadAggsResponse, setDownloadAggsResponse] =
    useState<ApiResponseType<DownloadAggsType>>();

  const { data: downloadResponseData } = downloadResponse ?? {};
  const { data: downloadAggsResponseData } = downloadAggsResponse ?? {};

  const downloadList = downloadResponseData?.data;
  const pagination = downloadResponseData?.paginate;
  const channelAggsList = downloadAggsResponseData?.buckets;

  const downloadCount = pagination?.total_hits;

  const viewStyle = userConfig.view_style_downloads;
  const showIgnored =
    ignoredOnlyParam !== null ? ignoredOnlyParam === 'true' : userConfig.show_ignored_only;

  const showIgnoredFilter = showIgnored ? 'ignore' : 'pending';

  const isGridView = viewStyle === ViewStylesEnum.Grid;

  const handleUserConfigUpdate = async (config: Partial<UserConfigType>) => {
    const updatedUserConfig = await updateUserConfig(config);
    const { data: updatedUserConfigData } = updatedUserConfig;

    if (updatedUserConfigData) {
      setUserConfig(updatedUserConfigData);
    }
  };

  const refreshDownloadQueue = () => {
    setRefreshNonce(current => current + 1);
  };

  useOnTasksTick(refreshDownloadQueue);

  useEffect(() => {
    (async () => {
      const videosResponse = await loadDownloadQueue(
        currentPage,
        channelFilterFromUrl,
        vidTypeFilterFromUrl,
        errorFilterFromUrl,
        showIgnored,
        searchInput,
      );
      const { data: channelResponseData } = videosResponse ?? {};
      const videoCount = channelResponseData?.paginate?.total_hits;

      if (videoCount && lastVideoCount !== videoCount) {
        setLastVideoCount(videoCount);
      }

      setDownloadResponse(videosResponse);
    })();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    channelFilterFromUrl,
    vidTypeFilterFromUrl,
    errorFilterFromUrl,
    currentPage,
    showIgnored,
    searchInput,
    refreshNonce,
  ]);

  useEffect(() => {
    (async () => {
      const downloadAggs = await loadDownloadAggs(showIgnored);

      setDownloadAggsResponse(downloadAggs);
    })();
  }, [lastVideoCount, showIgnored]);

  const handleBulkStatusUpdate = async (status: DownloadQueueStatus) => {
    await updateDownloadQueueByFilter(
      showIgnoredFilter,
      channelFilterFromUrl,
      vidTypeFilterFromUrl,
      errorFilterFromUrl,
      status,
    );
    refreshDownloadQueue();
  };

  // The bulk endpoints accept status, channel, type and (update only) error, but not the
  // search text. While a search is active, "all" would reach beyond the visible results.
  const bulkBlockedBySearch = searchInput.trim() !== '';
  const activeFilters = [
    showIgnored ? 'ignored' : 'pending',
    vidTypeFilterFromUrl,
    channelFilterFromUrl && channelAggsList?.find(c => c.key[1] === channelFilterFromUrl)?.key[0],
    errorFilterFromUrl === 'true' ? 'errors only' : null,
    errorFilterFromUrl === 'false' ? 'without errors' : null,
  ].filter(Boolean);
  const hasQueueFilters = !!(vidTypeFilterFromUrl || channelFilterFromUrl || errorFilterFromUrl || searchInput);
  const clearQueueFilters = () => {
    const params = new URLSearchParams(searchParams);
    ['vid-type', 'channel', 'error', 'page'].forEach(key => params.delete(key));
    setSearchInput('');
    setSearchParams(params);
  };

  const setFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (value === null) params.delete(key);
    else params.set(key, value);
    params.delete('page');
    setSearchParams(params);
  };

  return (
    <div className="page downloads-page">
      <title>TA | Downloads</title>
      <ScrollToTopOnNavigate />
      <div className="page-head downloads-head">
        <div><h1>Downloads</h1><span className="muted">{downloadCount ?? 0}{downloadCount === 10000 ? '+' : ''} items</span></div>
        <div className="downloads-head-actions">
          <button className="btn-primary" disabled={downloadPending} onClick={async () => { await updateTaskByName('download_pending'); pollTasks(); }}>
            {downloadPending ? <LoaderCircle className="downloads-spin" size={17} /> : <DownloadIcon size={17} />}{downloadPending ? 'Downloading…' : 'Download queue'}
          </button>
          <button disabled={rescanPending} onClick={async () => { await updateTaskByName('update_subscribed'); pollTasks(); }}>
            <RefreshCw className={rescanPending ? 'downloads-spin' : ''} size={17} />{rescanPending ? 'Rescanning…' : 'Rescan subscriptions'}
          </button>
          <button aria-expanded={showHiddenForm} onClick={() => setShowHiddenForm(!showHiddenForm)}><Plus size={17} /> Add to queue</button>
        </div>
      </div>
      <div id="downloadControl" />
      {showHiddenForm && (
        <form className="downloads-add" onSubmit={async event => {
          event.preventDefault();
          if (!downloadQueueText.trim()) return;
          await updateDownloadQueue({ youtubeIdStrings: downloadQueueText, autostart: addAsAutoStart, flat: addAsFlat, force: addAsForce });
          setDownloadQueueText(''); refreshDownloadQueue(); setShowHiddenForm(false);
        }}>
          <label htmlFor="downloads-urls"><strong>Video, channel or playlist URLs or IDs</strong></label>
          <textarea id="downloads-urls" value={downloadQueueText} onChange={event => setDownloadQueueText(event.target.value)} rows={4} placeholder="Enter URLs or IDs, one per line" />
          <div className="downloads-options">
            {([
              ['Autostart', 'Start downloading after adding.', addAsAutoStart, setAddAsAutoStart],
              ['Flat', 'Add quickly without fetching full metadata.', addAsFlat, setAddAsFlat],
              ['Force', 'Download videos again.', addAsForce, setAddAsForce],
            ] as const).map(([label, help, checked, setChecked]) => (
              <label key={label} className="downloads-option"><input className="switch" type="checkbox" checked={checked} onChange={event => setChecked(event.target.checked)} /><span><strong>{label}</strong>{userConfig.show_help_text && <small>{help}</small>}</span></label>
            ))}
          </div>
          <button className="btn-primary" type="submit" disabled={!downloadQueueText.trim()}><Plus size={16} /> Add to queue</button>
        </form>
      )}
      <div className="downloads-toolbar-wrap" onKeyDown={event => { if (event.key === 'Escape') { setShowQueueActions(false); setShowDeleteConfirm(false); } }}>
      <button className="chip downloads-filters-toggle" aria-expanded={filtersOpen} aria-controls="downloads-toolbar" onClick={() => setFiltersOpen(!filtersOpen)}>
        <SlidersHorizontal size={16} /> Filters{activeFilters.length > 1 || searchInput ? ` (${activeFilters.length - 1 + (searchInput ? 1 : 0)})` : ''}
      </button>
      <div id="downloads-toolbar" className={`downloads-toolbar${filtersOpen ? ' open' : ''}`}>
        <div className="downloads-filter-group" aria-label="Queue status">
          {([['Pending', false], ['Ignored', true]] as const).map(([label, value]) => <button key={label} className="chip" aria-pressed={showIgnored === value} onClick={() => { handleUserConfigUpdate({ show_ignored_only: value }); setFilter('ignored', String(value)); }}>{label}</button>)}
        </div>
        <div className="downloads-filter-group" aria-label="Video type">
          {([['All', null], ['Videos', 'videos'], ['Streams', 'streams'], ['Shorts', 'shorts']] as const).map(([label, value]) => <button key={label} className="chip" aria-pressed={vidTypeFilterFromUrl === value} onClick={() => setFilter('vid-type', value)}>{label}</button>)}
        </div>
        <button className="chip" aria-pressed={errorFilterFromUrl === 'true'} onClick={() => setFilter('error', errorFilterFromUrl === 'true' ? null : 'true')}>Errors only</button>
        {errorFilterFromUrl === 'false' && <button className="chip" aria-pressed="true" onClick={() => setFilter('error', null)}>No errors ×</button>}
        <select aria-label="Filter by channel" value={channelFilterFromUrl || 'all'} onChange={event => setFilter('channel', event.target.value === 'all' ? null : event.target.value)}>
          <option value="all">All channels</option>
          {channelAggsList?.map(channel => <option key={channel.key[1]} value={channel.key[1]}>{channel.key[0]} ({channel.doc_count})</option>)}
        </select>
        <label className="downloads-search"><Search size={16} /><input type="search" aria-label="Search queue" placeholder="Search queue" value={searchInput} onChange={event => setSearchInput(event.target.value)} /></label>
        <div className="downloads-views" aria-label="View style">
          <button className="icon-btn" aria-label="Grid view" aria-pressed={isGridView} onClick={() => handleUserConfigUpdate({ view_style_downloads: ViewStylesEnum.Grid as ViewStylesType })}><LayoutGrid size={18} /></button>
          <button className="icon-btn" aria-label="List view" aria-pressed={!isGridView} onClick={() => handleUserConfigUpdate({ view_style_downloads: ViewStylesEnum.List as ViewStylesType })}><List size={18} /></button>
        </div>
        {isGridView && <div className="downloads-density"><button aria-label="Fewer grid columns" disabled={userConfig.grid_items <= 3} onClick={() => handleUserConfigUpdate({ grid_items: userConfig.grid_items - 1 })}>−</button><button aria-label="More grid columns" disabled={userConfig.grid_items >= 7} onClick={() => handleUserConfigUpdate({ grid_items: userConfig.grid_items + 1 })}>+</button></div>}
      </div>
        <div className="downloads-menu">
          <button className="chip" aria-expanded={showQueueActions} onClick={() => { setShowQueueActions(!showQueueActions); setShowDeleteConfirm(false); }}>Bulk actions <ChevronDown size={16} /></button>
          {showQueueActions && <div className="menu" role="menu">
            <p className="downloads-scope">
              {bulkBlockedBySearch
                ? 'Clear the search to use bulk actions. They cannot be limited to search results.'
                : <>Applies to all {downloadCount ?? 0}{downloadCount === 10000 ? '+' : ''} items: {activeFilters.join(', ')}.</>}
            </p>
            {showIgnored ? <button role="menuitem" disabled={bulkBlockedBySearch} onClick={() => { handleBulkStatusUpdate('pending'); setShowQueueActions(false); }}>Add all to pending</button> : <>
              <button role="menuitem" disabled={bulkBlockedBySearch} onClick={() => { handleBulkStatusUpdate('ignore'); setShowQueueActions(false); }}>Ignore all</button>
              <button role="menuitem" disabled={bulkBlockedBySearch} onClick={() => { handleBulkStatusUpdate('priority'); setShowQueueActions(false); }}>Download all now</button>
              <button role="menuitem" disabled={bulkBlockedBySearch} onClick={() => { handleBulkStatusUpdate('clear_error'); setShowQueueActions(false); }}>Clear errors</button>
            </>}
            {showDeleteConfirm ? <div className="downloads-confirm"><span>Forget {downloadCount ?? 0} items ({activeFilters.join(', ')})? This removes them from the queue.</span><button className="btn-danger" onClick={async () => { await deleteDownloadQueueByFilter(showIgnoredFilter, channelFilterFromUrl, vidTypeFilterFromUrl); refreshDownloadQueue(); setShowDeleteConfirm(false); setShowQueueActions(false); }}>Confirm forget</button><button onClick={() => setShowDeleteConfirm(false)}>Cancel</button></div> : <button role="menuitem" className="downloads-danger" disabled={bulkBlockedBySearch || !!errorFilterFromUrl} title={errorFilterFromUrl ? 'Forget cannot be limited to errors. Remove the error filter first.' : undefined} onClick={() => setShowDeleteConfirm(true)}><Trash2 size={16} /> Forget all</button>}
          </div>}
        </div>
      </div>
      {downloadList && (downloadList.length ? <div className={`vgrid ${isGridView ? 'grid' : 'list'} downloads-grid`} style={isGridView ? { gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, max(200px, calc(${100 / userConfig.grid_items}% - 16px))), 1fr))` } : undefined}>
        {downloadList.map(download => <DownloadListItem key={`${download.channel_id}_${download.timestamp}_${download.youtube_id}`} download={download} setRefresh={refreshDownloadQueue} />)}
      </div> : <div className="empty-state">
        {hasQueueFilters
          ? <>Nothing in the queue matches {activeFilters.join(', ')}{searchInput && <> and “{searchInput}”</>}. <button className="btn-ghost" onClick={clearQueueFilters}>Clear filters</button></>
          : 'Queue is empty. Add videos or rescan your subscriptions.'}
      </div>)}
      {pagination && <Pagination pagination={pagination} setPage={setCurrentPage} />}
    </div>
  );
};

export default Download;
