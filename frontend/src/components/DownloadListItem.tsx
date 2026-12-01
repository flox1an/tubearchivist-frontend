import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Download, EyeOff, ListPlus, Trash2 } from 'lucide-react';
import type { DownloadItem } from '../pages/Download';
import Routes from '../configuration/routes/RouteList';
import formatDate from '../functions/formatDates';
import deleteDownloadById from '../api/actions/deleteDownloadById';
import updateDownloadQueueStatusById from '../api/actions/updateDownloadQueueStatusById';
import { useUserConfigStore } from '../stores/UserConfigStore';
import VideoThumbnail from './VideoThumbail';

type DownloadListItemProps = { download: DownloadItem; setRefresh: () => void };

const DownloadListItem = ({ download, setRefresh }: DownloadListItemProps) => {
  const { userConfig } = useUserConfigStore();
  const ignored = download.status === 'ignore';
  const [hideDownload, setHideDownload] = useState(false);
  const [confirmForget, setConfirmForget] = useState(false);
  return (
    <article className={`vcard download-card ${userConfig.view_style_downloads === 'grid' ? 'grid' : 'list'}`} id={`dl-${download.youtube_id}`}>
      <a className="vcard-thumb" href={`https://www.youtube.com/watch?v=${download.youtube_id}`} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${download.title} on YouTube`}>
        <VideoThumbnail videoThumbUrl={download.vid_thumb_url} />
        <span className={`download-status ${download.message ? 'error' : ignored ? 'ignored' : download.status === 'priority' ? 'priority' : ''}`}>{download.message ? 'Error' : ignored ? 'Ignored' : download.status === 'priority' ? 'Priority' : 'Queued'}</span>
        {download.duration && <span className="vcard-duration">{download.duration}</span>}
      </a>
      <div className="vcard-body"><div className="vcard-text">
        <a className="vcard-title" href={`https://www.youtube.com/watch?v=${download.youtube_id}`} target="_blank" rel="noopener noreferrer">{download.title}</a>
        {download.channel_indexed ? <Link className="vcard-channel" to={Routes.Channel(download.channel_id)}>{download.channel_name}</Link> : <span className="vcard-channel">{download.channel_name}</span>}
        <div className="download-meta">{download.published && <span>Published {formatDate(download.published)}</span>}{download.timestamp != null && <span>Added {formatDate(download.timestamp * 1000)}</span>}<span>{download.youtube_id} · {download.vid_type}{download.auto_start ? ' · auto' : ''}</span></div>
        {download.message && <div className="notice warn download-notice"><AlertTriangle size={16} /><span>{download.message}</span></div>}
        <div className="download-actions">
          {ignored ? <button onClick={async () => { await updateDownloadQueueStatusById(download.youtube_id, 'pending'); setRefresh(); }}><ListPlus size={15} /> Add to queue</button> : <>
            {!hideDownload && <button onClick={async () => { setHideDownload(true); await updateDownloadQueueStatusById(download.youtube_id, 'priority'); setRefresh(); }}><Download size={15} /> Download now</button>}
            <button onClick={async () => { await updateDownloadQueueStatusById(download.youtube_id, 'ignore'); setRefresh(); }}><EyeOff size={15} /> Ignore</button>
          </>}
          {(ignored || download.message) && (confirmForget ? <><span>Forget this item?</span><button className="btn-danger" onClick={async () => { await deleteDownloadById(download.youtube_id); setRefresh(); }}>Confirm</button><button onClick={() => setConfirmForget(false)}>Cancel</button></> : <button className="btn-danger" onClick={() => setConfirmForget(true)}><Trash2 size={15} /> Forget</button>)}
        </div>
      </div></div>
    </article>
  );
};

export default DownloadListItem;
