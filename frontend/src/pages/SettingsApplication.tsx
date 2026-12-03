import { useEffect, useState, type ReactNode } from 'react';
import loadSnapshots, { SnapshotListType } from '../api/loader/loadSnapshots';
import PaginationDummy from '../components/PaginationDummy';
import SettingsNavigation from '../components/SettingsNavigation';
import restoreSnapshot from '../api/actions/restoreSnapshot';
import queueSnapshot from '../api/actions/queueSnapshot';
import deleteApiToken from '../api/actions/deleteApiToken';
import loadAppsettingsConfig, { AppSettingsConfigType } from '../api/loader/loadAppsettingsConfig';
import updateAppsettingsConfig from '../api/actions/updateAppsettingsConfig';
import loadApiToken from '../api/loader/loadApiToken';
import InputConfig from '../components/InputConfig';
import ToggleConfig from '../components/ToggleConfig';
import updateCookie from '../api/actions/updateCookie';
import loadCookie, { CookieStateType } from '../api/loader/loadCookie';
import deleteCookie from '../api/actions/deleteCookie';
import validateCookie from '../api/actions/validateCookie';
import { useUserConfigStore } from '../stores/UserConfigStore';
import MembershipAppsettings from '../components/MembershipAppsettings';

type SettingsApplicationReponses = {
  snapshots?: SnapshotListType;
  appSettingsConfig?: AppSettingsConfigType;
  apiToken?: string;
  cookieState?: CookieStateType;
};

const SettingRow = ({ label, help, children }: { label: string; help?: ReactNode; children: ReactNode }) => (
  <div className="setting-row">
    <div className="setting-label"><strong>{label}</strong>{help && <small>{help}</small>}</div>
    <div className="setting-control">{children}</div>
  </div>
);

const SettingsApplication = () => {
  const { userConfig } = useUserConfigStore();
  const [response, setResponse] = useState<SettingsApplicationReponses>();
  const [refresh, setRefresh] = useState(false);
  const [visibleSnapshotCount, setVisibleSnapshotCount] = useState(10);
  const [confirmCookie, setConfirmCookie] = useState(false);
  const [confirmToken, setConfirmToken] = useState(false);
  const [confirmSnapshot, setConfirmSnapshot] = useState<string | null>(null);

  const snapshots = response?.snapshots;
  const appSettingsConfig = response?.appSettingsConfig;
  const apiToken = response?.apiToken;

  // Subscriptions
  const [videoPageSize, setVideoPageSize] = useState<number | null>(null);
  const [livePageSize, setLivePageSize] = useState<number | null>(null);
  const [shortPageSize, setShortPageSize] = useState<number | null>(null);
  const [playlistPageSize, setPlaylistPageSize] = useState<number | null>(null);
  const [isAutostart, setIsAutostart] = useState<boolean>(false);
  const [isExtractFlat, setIsExtractFlat] = useState<boolean>(false);

  // Downloads
  const [currentDownloadSpeed, setCurrentDownloadSpeed] = useState<number | null>(null);
  const [currentThrottledRate, setCurrentThrottledRate] = useState<number | null>(null);
  const [currentScrapingSleep, setCurrentScrapingSleep] = useState<number | null>(null);
  const [currentAutodelete, setCurrentAutodelete] = useState<number | null>(null);

  // Download Format
  const [downloadsFormat, setDownloadsFormat] = useState<string | null>(null);
  const [downloadsFormatSort, setDownloadsFormatSort] = useState<string | null>(null);
  const [downloadsExtractorLang, setDownloadsExtractorLang] = useState<string | null>(null);
  const [embedMetadata, setEmbedMetadata] = useState(false);

  // Subtitles
  const [subtitleLang, setSubtitleLang] = useState<string | null>(null);
  const [subtitleSource, setSubtitleSource] = useState<string | null>(null);
  const [indexSubtitles, setIndexSubtitles] = useState(false);

  // Comments
  const [commentsMax, setCommentsMax] = useState<string | null>(null);
  const [commentsSort, setCommentsSort] = useState<string>('');

  // Cookie
  const [cookieFormData, setCookieFormData] = useState<string>('');
  const [showCookieForm, setShowCookieForm] = useState<boolean>(false);
  const [potProviderUrl, setPotProviderUrl] = useState<string | null>(null);

  // Integrations
  const [showApiToken, setShowApiToken] = useState(false);
  const [downloadDislikes, setDownloadDislikes] = useState(false);
  const [enableSponsorBlock, setEnableSponsorBlock] = useState(false);
  const [enableCast, setEnableCast] = useState(false);

  // Snapshots
  const [enableSnapshots, setEnableSnapshots] = useState(false);
  const [isSnapshotQueued, setIsSnapshotQueued] = useState(false);
  const [restoringSnapshot, setRestoringSnapshot] = useState(false);

  const fetchData = async () => {
    const snapshotResponse = await loadSnapshots();
    const appSettingsConfig = await loadAppsettingsConfig();
    const apiTokenResponse = await loadApiToken();
    const cookieStateResponse = await loadCookie();

    const { data: snapshotResponseData } = snapshotResponse ?? {};
    const { data: appSettingsConfigData } = appSettingsConfig ?? {};
    const { data: apiTokenResponseData } = apiTokenResponse ?? {};
    const { data: cookieStateResponseData } = cookieStateResponse ?? {};

    // Subscriptions
    setVideoPageSize(appSettingsConfigData?.subscriptions.channel_size ?? null);
    setLivePageSize(appSettingsConfigData?.subscriptions.live_channel_size ?? null);
    setShortPageSize(appSettingsConfigData?.subscriptions.shorts_channel_size ?? null);
    setPlaylistPageSize(appSettingsConfigData?.subscriptions.playlist_size || null);
    setIsAutostart(appSettingsConfigData?.subscriptions.auto_start || false);
    setIsExtractFlat(appSettingsConfigData?.subscriptions.extract_flat || false);

    // Downloads
    setCurrentDownloadSpeed(appSettingsConfigData?.downloads.limit_speed || null);
    setCurrentThrottledRate(appSettingsConfigData?.downloads.throttledratelimit || null);
    setCurrentScrapingSleep(appSettingsConfigData?.downloads.sleep_interval || null);
    setCurrentAutodelete(appSettingsConfigData?.downloads.autodelete_days || null);

    // Download Format
    setDownloadsFormat(appSettingsConfigData?.downloads.format || null);
    setDownloadsFormatSort(appSettingsConfigData?.downloads.format_sort || null);
    setDownloadsExtractorLang(appSettingsConfigData?.downloads.extractor_lang || null);
    setEmbedMetadata(appSettingsConfigData?.downloads.add_metadata || false);

    // Subtitles
    setSubtitleLang(appSettingsConfigData?.downloads.subtitle || null);
    setSubtitleSource(appSettingsConfigData?.downloads.subtitle_source || null);
    setIndexSubtitles(appSettingsConfigData?.downloads.subtitle_index || false);

    // Comments
    setCommentsMax(appSettingsConfigData?.downloads.comment_max || null);
    setCommentsSort(appSettingsConfigData?.downloads.comment_sort || '');

    // Cookie
    setPotProviderUrl(appSettingsConfigData?.downloads.pot_provider_url || null);

    // Integrations
    setDownloadDislikes(appSettingsConfigData?.downloads.integrate_ryd || false);
    setEnableSponsorBlock(appSettingsConfigData?.downloads.integrate_sponsorblock || false);
    setEnableCast(appSettingsConfigData?.application.enable_cast || false);

    // Snapshots
    setEnableSnapshots(appSettingsConfigData?.application.enable_snapshot || false);

    setResponse({
      snapshots: snapshotResponseData,
      appSettingsConfig: appSettingsConfigData,
      apiToken: apiTokenResponseData?.token,
      cookieState: cookieStateResponseData,
    });
  };

  const handleUpdateConfig = async (
    configKey: string,
    configValue: string | boolean | number | null,
  ) => {
    const [group, key] = configKey.split('.');
    const updatedConfig = { [group]: { [key]: configValue } } as Partial<AppSettingsConfigType>;
    await updateAppsettingsConfig(updatedConfig);
    setRefresh(true);
  };

  const handleCookieUpdate = async () => {
    await updateCookie(cookieFormData);
    setCookieFormData('');
    setShowCookieForm(false);
    setRefresh(true);
  };

  const handleCookieRevoke = async () => {
    await deleteCookie();
    setRefresh(true);
  };

  const handleCookieValidate = async () => {
    await validateCookie();
    setRefresh(true);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, []);

  useEffect(() => {
    if (refresh) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchData();
      setRefresh(false);
    }
  }, [refresh]);

  return <>
    <title>TA | Application Settings</title>
    <div className="page settings-page">
      <h1>Application settings</h1><SettingsNavigation />
      {appSettingsConfig && <>
        <section className="settings-section"><header><h2 id="subscriptions">Subscriptions</h2></header><div className="settings-section-body">
          <SettingRow label="Videos page size" help={userConfig.show_help_text && 'Number of videos checked by a subscription scan; maximum recommended page size is 50.'}><InputConfig type="number" name="subscriptions.channel_size" value={videoPageSize} setValue={setVideoPageSize} oldValue={appSettingsConfig.subscriptions.channel_size} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Live streams page size" help={userConfig.show_help_text && 'Set to 0 to disable streams.'}><InputConfig type="number" name="subscriptions.live_channel_size" value={livePageSize} setValue={setLivePageSize} oldValue={appSettingsConfig.subscriptions.live_channel_size} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Shorts page size" help={userConfig.show_help_text && 'Set to 0 to disable shorts.'}><InputConfig type="number" name="subscriptions.shorts_channel_size" value={shortPageSize} setValue={setShortPageSize} oldValue={appSettingsConfig.subscriptions.shorts_channel_size} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Playlist page size"><InputConfig type="number" name="subscriptions.playlist_size" value={playlistPageSize} setValue={setPlaylistPageSize} oldValue={appSettingsConfig.subscriptions.playlist_size} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Autostart download subscriptions" help={userConfig.show_help_text && 'Automatically start downloading videos from subscriptions with priority.'}><ToggleConfig name="subscriptions.auto_start" value={isAutostart} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Fast add" help={userConfig.show_help_text && 'Extract and add videos in bulk for faster queueing, with less metadata extracted during adding.'}><ToggleConfig name="subscriptions.extract_flat" value={isExtractFlat} updateCallback={handleUpdateConfig} /></SettingRow>
        </div></section>
        <section className="settings-section"><header><h2 id="downloads">Downloads</h2></header><div className="settings-section-body">
          <SettingRow label="Download speed limit (B/s)" help={userConfig.show_help_text && 'Limit download speed to help avoid getting blocked by YouTube.'}><InputConfig type="number" name="downloads.limit_speed" value={currentDownloadSpeed} setValue={setCurrentDownloadSpeed} oldValue={appSettingsConfig.downloads.limit_speed} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Throttled rate limit (B/s)" help={userConfig.show_help_text && 'Restart a download if its speed falls below this limit.'}><InputConfig type="number" name="downloads.throttledratelimit" value={currentThrottledRate} setValue={setCurrentThrottledRate} oldValue={appSettingsConfig.downloads.throttledratelimit} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Sleep interval (s)" help={userConfig.show_help_text && 'Slow YouTube requests to reduce blocking. The interval is randomized ±50%; the minimum recommended value is 10 seconds.'}><InputConfig type="number" name="downloads.sleep_interval" value={currentScrapingSleep} setValue={setCurrentScrapingSleep} oldValue={appSettingsConfig.downloads.sleep_interval} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Auto delete watched (days)" help={userConfig.show_help_text && 'Deletes watched videos after this many days. Cleanup runs after downloads and can also be configured per channel.'}><InputConfig type="number" name="downloads.autodelete_days" value={currentAutodelete} setValue={setCurrentAutodelete} oldValue={appSettingsConfig.downloads.autodelete_days} updateCallback={handleUpdateConfig} /></SettingRow>
        </div></section>
        <section className="settings-section"><header><h2 id="format">Download format</h2></header><div className="settings-section-body">
          <SettingRow label="Download format for yt-dlp" help={userConfig.show_help_text && <>Equivalent to yt-dlp <code>-f</code>; also configurable per channel. Examples: <code>bestvideo[height&lt;=720]+bestaudio/best[height&lt;=720]</code> (720p), <code>bestvideo[height&lt;=1080]+bestaudio/best[height&lt;=1080]</code> (1080p), <code>bestvideo[height&lt;=1080][vcodec*=avc1]+bestaudio[acodec*=mp4a]/mp4</code> (iOS-compatible 1080p), or <code>bv*[vcodec~=av01]+ba[acodec~=mp4a]/bv*[vcodec~=av01]+ba/bv*[vcodec~=avc1]+ba[acodec~=mp4a]/bv*[vcodec~=avc1]+ba/bv*+ba/b</code> (AV1 with fallbacks). <a target="_blank" rel="noreferrer" href="https://github.com/yt-dlp/yt-dlp?tab=readme-ov-file#format-selection">Format selection details</a>.</>}><InputConfig type="text" name="downloads.format" value={downloadsFormat} setValue={setDownloadsFormat} oldValue={appSettingsConfig.downloads.format} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Sort download formats" help={userConfig.show_help_text && <>Equivalent to yt-dlp <code>--format-sort</code>; <code>res,codec:av1</code> prefers AV1. Not all codecs work in all browsers. <a target="_blank" rel="noreferrer" href="https://github.com/yt-dlp/yt-dlp?tab=readme-ov-file#sorting-formats">Sorting details</a>.</>}><InputConfig type="text" name="downloads.format_sort" value={downloadsFormatSort} setValue={setDownloadsFormatSort} oldValue={appSettingsConfig.downloads.format_sort} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Extractor language" help={userConfig.show_help_text && <>Use a two-letter ISO language code to change indexing when the uploader provides translations. <a target="_blank" rel="noreferrer" href="https://github.com/yt-dlp/yt-dlp#youtube">Details</a>.</>}><InputConfig type="text" name="downloads.extractor_lang" value={downloadsExtractorLang} setValue={setDownloadsExtractorLang} oldValue={appSettingsConfig.downloads.extractor_lang} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Embed metadata" help={userConfig.show_help_text && 'Add metadata and thumbnails directly to the MP4 file.'}><ToggleConfig name="downloads.add_metadata" value={embedMetadata} updateCallback={handleUpdateConfig} /></SettingRow>
        </div></section>
        <section className="settings-section"><header><h2 id="subtitles">Subtitles</h2></header><div className="settings-section-body">
          <SettingRow label="Subtitle language" help={userConfig.show_help_text && <>Enter comma-separated language codes, e.g. <code>en, de, zh-Hans</code>. Additional options appear after choosing a language.</>}><InputConfig type="text" name="downloads.subtitle" value={subtitleLang} setValue={setSubtitleLang} oldValue={appSettingsConfig.downloads.subtitle} updateCallback={handleUpdateConfig} /></SettingRow>
          {appSettingsConfig.downloads.subtitle && <><SettingRow label="Auto-generated subtitles" help={userConfig.show_help_text && 'Fall back to less accurate auto-generated YouTube subtitles.'}><input className="switch" aria-label="Auto-generated subtitles" type="checkbox" checked={subtitleSource === 'auto'} onChange={event => handleUpdateConfig('downloads.subtitle_source', event.target.checked ? 'auto' : 'user')} /></SettingRow><SettingRow label="Index subtitles" help={userConfig.show_help_text && 'Add full text to the Elasticsearch index; not recommended on low-end hardware.'}><ToggleConfig name="downloads.subtitle_index" value={indexSubtitles} updateCallback={handleUpdateConfig} /></SettingRow></>}
        </div></section>
        <section className="settings-section"><header><h2 id="comments">Comments</h2></header><div className="settings-section-body">
          <SettingRow label="Index comments" help={userConfig.show_help_text && <>Download and index comments for the video detail page. Format: <code>max-comments,max-parents,max-replies,max-replies-per-thread,max-depth</code>. <code>all,100,all,30,all</code> allows 100 parents and 30 replies per thread; <code>1000,all,all,50,2</code> allows 1000 comments, 50 replies per thread and two levels. Extraction is slow. Additional options appear after setting this value.</>}><InputConfig type="text" name="downloads.comment_max" value={commentsMax} setValue={setCommentsMax} oldValue={appSettingsConfig.downloads.comment_max} updateCallback={handleUpdateConfig} /></SettingRow>
          {appSettingsConfig.downloads.comment_max && <SettingRow label="Comment sort method" help={userConfig.show_help_text && 'Changes how comments are indexed.'}><select aria-label="Comment sort method" name="downloads.comment_sort" value={commentsSort} onChange={event => handleUpdateConfig('downloads.comment_sort', event.target.value)}><option value="top">Sort comments by top</option><option value="new">Sort comments by new</option></select></SettingRow>}
        </div></section>
        <section className="settings-section"><header><h2 id="cookie">Cookie</h2></header><div className="settings-section-body">
          <SettingRow label="Use your cookie for yt-dlp" help={userConfig.show_help_text && <>Import a Netscape-format cookie to authenticate YouTube requests and help avoid blocking. The <a href="https://github.com/tubearchivist/browser-extension" target="_blank" rel="noreferrer">Tube Archivist Companion browser extension</a> supports automatic import.</>}>
            <span className="setting-current">{response?.cookieState?.cookie_enabled ? <>Cookie enabled. Last validation: <b>{response.cookieState.validated_str}</b>.</> : 'Cookie disabled'}</span>
            {response?.cookieState?.cookie_enabled && <>{confirmCookie ? <><span>Delete cookie?</span><button className="btn-danger" onClick={async () => { await handleCookieRevoke(); setConfirmCookie(false); }}>Delete</button><button onClick={() => setConfirmCookie(false)}>Cancel</button></> : <button className="btn-danger" onClick={() => setConfirmCookie(true)}>Revoke</button>}<button onClick={handleCookieValidate}>Validate</button></>}
            {showCookieForm ? <><textarea aria-label="Cookie in Netscape format" rows={4} value={cookieFormData} onChange={e => setCookieFormData(e.currentTarget.value)} /><button className="btn-primary" onClick={handleCookieUpdate}>Submit</button><button onClick={() => setShowCookieForm(false)}>Cancel</button></> : <button onClick={() => setShowCookieForm(true)}>Update cookie</button>}
          </SettingRow>
          <SettingRow label="PO Token Provider URL" help={userConfig.show_help_text && <>URL of the PO Token Provider running outside Tube Archivist. See the <a target="_blank" rel="noreferrer" href="https://docs.tubearchivist.com/settings/application/#po-token-provider-url">user guide</a>.</>}><InputConfig type="text" name="downloads.pot_provider_url" value={potProviderUrl} setValue={setPotProviderUrl} oldValue={appSettingsConfig.downloads.pot_provider_url} updateCallback={handleUpdateConfig} /></SettingRow>
        </div></section>
        <section className="settings-section"><header><h2 id="integrations">Integrations</h2></header><div className="settings-section-body">
          <SettingRow label="Return YouTube Dislike" help={userConfig.show_help_text && <>A crowdsourced database of dislikes; consider contributing. <a href="https://returnyoutubedislike.com/" target="_blank" rel="noreferrer">Details</a>.</>}><ToggleConfig name="downloads.integrate_ryd" value={downloadDislikes} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="SponsorBlock" help={userConfig.show_help_text && <>A crowdsourced database of sponsored segment timestamps, also configurable per channel; consider contributing. <a href="https://sponsor.ajay.app/" target="_blank" rel="noreferrer">Details</a>.</>}><ToggleConfig name="downloads.integrate_sponsorblock" value={enableSponsorBlock} updateCallback={handleUpdateConfig} /></SettingRow>
          <SettingRow label="Enable Cast"><ToggleConfig name="application.enable_cast" value={enableCast} updateCallback={handleUpdateConfig} /></SettingRow>
        </div></section>
        <section className="settings-section"><header><h2>Snapshots</h2></header><div className="settings-section-body">
          <SettingRow label="Enable index snapshot" help={userConfig.show_help_text && 'Automatically create daily deduplicated index snapshots in Elasticsearch. Restoring replaces the current index; disabling snapshots deletes existing snapshots.'}><ToggleConfig name="application.enable_snapshot" value={enableSnapshots} updateCallback={handleUpdateConfig} /></SettingRow>
          {appSettingsConfig.application.enable_snapshot && snapshots && <SettingRow label="Snapshots"><span className="setting-current">Next: <b>{snapshots.next_exec_str}</b>; expire after <b>{snapshots.expire_after}</b>.</span>{isSnapshotQueued ? <span>Snapshot in progress</span> : <button onClick={async () => { setIsSnapshotQueued(true); await queueSnapshot(); }}>Create snapshot now</button>}{restoringSnapshot ? <span>Snapshot restore started</span> : snapshots.snapshots && <><div className="settings-table-wrap"><table className="data-table"><thead><tr><th>Created</th><th>Duration</th><th>State</th><th>Action</th></tr></thead><tbody>{snapshots.snapshots.slice(0, visibleSnapshotCount).map(snapshot => <tr key={snapshot.id}><td data-label="Created">{snapshot.start_date}</td><td data-label="Duration">{snapshot.duration_s}s</td><td data-label="State">{snapshot.state}</td><td data-label="Action"><div className="data-table-actions">{confirmSnapshot === snapshot.id ? <><span>Replace current index?</span> <button className="btn-danger" onClick={async () => { setRestoringSnapshot(true); await restoreSnapshot(snapshot.id); }}>Confirm restore</button> <button onClick={() => setConfirmSnapshot(null)}>Cancel</button></> : <button className="btn-danger" onClick={() => setConfirmSnapshot(snapshot.id)}>Restore</button>}</div></td></tr>)}</tbody></table></div>{visibleSnapshotCount < snapshots.snapshots.length && <button onClick={() => setVisibleSnapshotCount(visibleSnapshotCount + 10)}>Load more</button>}</>}</SettingRow>}
        </div></section>
        <section className="settings-section"><header><h2>API token</h2></header><div className="settings-section-body"><SettingRow label="API token" help={userConfig.show_help_text && 'Use this token to make automated requests to the Tube Archivist API.'}>{showApiToken && <input aria-label="API token" readOnly value={apiToken ?? ''} />}<button onClick={() => { setShowApiToken(!showApiToken); setConfirmToken(false); }}>{showApiToken ? 'Hide' : 'Show'}</button>{showApiToken && <><button onClick={() => navigator.clipboard.writeText(apiToken ?? '')}>Copy</button>{confirmToken ? <><span>Revoke API token?</span><button className="btn-danger" onClick={async () => { await deleteApiToken(); setShowApiToken(false); setConfirmToken(false); setRefresh(true); }}>Confirm revoke</button><button onClick={() => setConfirmToken(false)}>Cancel</button></> : <button className="btn-danger" onClick={() => setConfirmToken(true)}>Revoke</button>}</>}</SettingRow></div></section>
        <MembershipAppsettings show_help_text={userConfig.show_help_text} />
      </>}
    </div><PaginationDummy />
  </>;
};

export default SettingsApplication;
