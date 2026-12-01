import Notifications from '../components/Notifications';
import SettingsNavigation from '../components/SettingsNavigation';
import { useEffect, useState } from 'react';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { Info } from 'lucide-react';
import loadSchedule, { ScheduleResponseType } from '../api/loader/loadSchedule';
import loadAppriseNotification, {
  AppriseNotificationType,
} from '../api/loader/loadAppriseNotification';
import deleteTaskSchedule from '../api/actions/deleteTaskSchedule';
import createTaskSchedule from '../api/actions/createTaskSchedule';
import createAppriseNotificationUrl, {
  AppriseTaskNameType,
} from '../api/actions/createAppriseNotificationUrl';
import testAppriseNotificationUrl, {
  TestNotificationResponseType,
} from '../api/actions/testAppriseNotificationUrl';
import deleteAppriseNotificationUrl from '../api/actions/deleteAppriseNotificationUrl';
import { ApiError, ApiResponseType } from '../functions/APIClient';

const getGroupedSchedule = (
  scheduleResponse: ApiResponseType<ScheduleResponseType> | undefined,
) => {
  const { data: scheduleResponseData } = scheduleResponse ?? {};

  const groupedSchedules = Object.groupBy(scheduleResponseData || [], ({ name }) => name);

  const { update_subscribed, download_pending, run_backup, check_reindex, thumbnail_check } =
    groupedSchedules;

  const updateSubscribedSchedule = update_subscribed?.pop();
  const downloadPendingSchedule = download_pending?.pop();
  const runBackup = run_backup?.pop();
  const checkReindexSchedule = check_reindex?.pop();
  const thumbnailCheckSchedule = thumbnail_check?.pop();

  return {
    updateSubscribedSchedule,
    downloadPendingSchedule,
    runBackup,
    checkReindexSchedule,
    thumbnailCheckSchedule,
    download_pending,
  };
};

const SettingsScheduling = () => {
  const { userConfig } = useUserConfigStore();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(false);

  const [scheduleResponse, setScheduleResponse] = useState<ApiResponseType<ScheduleResponseType>>();
  const [appriseNotification, setAppriseNotification] =
    useState<ApiResponseType<AppriseNotificationType>>();

  const [updateSubscribed, setUpdateSubscribed] = useState<string | undefined>();
  const [downloadPending, setDownloadPending] = useState<string | undefined>();
  const [checkReindex, setCheckReindex] = useState<string | undefined>();
  const [checkReindexDays, setCheckReindexDays] = useState<number | undefined>();
  const [thumbnailCheck, setThumbnailCheck] = useState<string | undefined>();
  const [zipBackup, setZipBackup] = useState<string | undefined>();
  const [zipBackupDays, setZipBackupDays] = useState<number | undefined>();
  const [notificationUrl, setNotificationUrl] = useState<string | undefined>();
  const [notificationTask, setNotificationTask] = useState<AppriseTaskNameType | string>('');
  const [checkReindexError, setCheckReindexError] = useState<string | null>(null);
  const [updateSubscribedError, setUpdateSubscribedError] = useState<string | null>(null);
  const [downloadPendingError, setDownloadPendingError] = useState<string | null>(null);
  const [thumnailCheckError, setThumnailCheckError] = useState<string | null>(null);
  const [zipBackupError, setZipBackupError] = useState<string | null>(null);
  const [testNotificationMessage, setTestNotificationMessage] = useState<{
    message: string;
    success: boolean;
  } | null>(null);

  const { data: appriseNotificationData } = appriseNotification ?? {};

  useEffect(() => {
    (async () => {
      if (refresh) {
        const scheduleResponse = await loadSchedule();
        const appriseNotificationResponse = await loadAppriseNotification();

        setScheduleResponse(scheduleResponse);
        setAppriseNotification(appriseNotificationResponse);

        const {
          checkReindexSchedule,
          downloadPendingSchedule,
          runBackup,
          thumbnailCheckSchedule,
          updateSubscribedSchedule,
        } = getGroupedSchedule(scheduleResponse);

        setUpdateSubscribed(updateSubscribedSchedule?.schedule || '');
        setDownloadPending(downloadPendingSchedule?.schedule || '');
        setCheckReindex(checkReindexSchedule?.schedule || '');
        setCheckReindexDays(checkReindexSchedule?.config?.days || 0);
        setThumbnailCheck(thumbnailCheckSchedule?.schedule || '');
        setZipBackup(runBackup?.schedule || '');
        setZipBackupDays(runBackup?.config?.rotate || 0);

        setRefresh(false);
      }
    })();
  }, [refresh]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRefresh(true);
  }, []);

  const {
    checkReindexSchedule,
    downloadPendingSchedule,
    runBackup,
    thumbnailCheckSchedule,
    updateSubscribedSchedule,
  } = getGroupedSchedule(scheduleResponse);

  const tasks = [
    { name: 'update_subscribed' as const, label: 'Rescan subscriptions', help: 'Periodically rescan your subscriptions.', value: updateSubscribed, set: setUpdateSubscribed, current: updateSubscribedSchedule, error: updateSubscribedError, setError: setUpdateSubscribedError },
    { name: 'download_pending' as const, label: 'Start download', help: 'Automatically download pending videos.', value: downloadPending, set: setDownloadPending, current: downloadPendingSchedule, error: downloadPendingError, setError: setDownloadPendingError },
    { name: 'check_reindex' as const, label: 'Refresh metadata', help: 'Refresh metadata from YouTube.', value: checkReindex, set: setCheckReindex, current: checkReindexSchedule, error: checkReindexError, setError: setCheckReindexError },
    { name: 'thumbnail_check' as const, label: 'Thumbnail check', help: 'Periodically check and clean up thumbnails.', value: thumbnailCheck, set: setThumbnailCheck, current: thumbnailCheckSchedule, error: thumnailCheckError, setError: setThumnailCheckError },
    { name: 'run_backup' as const, label: 'ZIP file index backup', help: 'Automatically back up metadata to a ZIP file.', value: zipBackup, set: setZipBackup, current: runBackup, error: zipBackupError, setError: setZipBackupError },
  ];
  const testUrl = async (task: AppriseTaskNameType, url: string) => {
    setTestNotificationMessage(null);
    try {
      const response: ApiResponseType<TestNotificationResponseType> = await testAppriseNotificationUrl(task, url);
      setTestNotificationMessage({ message: response.data?.message || 'Test notification failed', success: !!response.data?.success });
    } catch (error) {
      const apiError = error as ApiError;
      setTestNotificationMessage({ message: apiError.status && apiError.message ? apiError.message : 'An unexpected error occurred while testing notification.', success: false });
    }
    setRefresh(true);
  };
  return (
    <div className="page settings-page">
      <title>TA | Scheduling Settings</title><h1>Scheduler setup</h1><SettingsNavigation /><Notifications pageName="all" />
      {userConfig.show_help_text && <div className="notice"><Info size={18} /><div>Schedules use a cron-like format: minute, hour, day of week. Examples: <code>0 15 *</code> runs daily at 15:00; <code>30 8 */2</code> runs every second day at 08:30; <code>auto</code> chooses a sensible default. Schedules cannot run more than once per hour to avoid YouTube blocking. <a href="https://docs.tubearchivist.com/settings/scheduling/" target="_blank" rel="noreferrer">Scheduling documentation</a>. <a href="https://members.tubearchivist.com/" target="_blank" rel="noreferrer">Become a sponsor</a> for real-time subscription notifications.</div></div>}
      <section className="settings-section"><header><h2>Scheduled tasks</h2></header><div className="settings-section-body">
        {tasks.map(task => <div className="setting-row" key={task.name}><div className="setting-label"><label htmlFor={`schedule-${task.name}`}>{task.label}</label>{userConfig.show_help_text && <small>{task.help}{task.name === 'run_backup' && ' ZIP backups are slow for large archives and consistency is not guaranteed. Use snapshots instead and ensure no other tasks are running.'}</small>}</div><div className="setting-control">
          <input id={`schedule-${task.name}`} type="text" value={task.value ?? ''} onChange={event => task.set(event.currentTarget.value)} />
          <button className="btn-primary" onClick={async () => { try { await createTaskSchedule(task.name, { schedule: task.value }); task.setError(''); } catch (error) { const apiError = error as ApiError; task.setError(apiError.status && apiError.message ? `Error ${apiError.status}: ${apiError.message}` : 'An unexpected error occurred.'); } task.set(''); setRefresh(true); }}>Save</button>
          {task.current && (confirmDelete === task.name ? <span>Confirm delete? <button className="btn-danger" onClick={async () => { await deleteTaskSchedule(task.name); setConfirmDelete(null); setRefresh(true); }}>Delete</button> <button className="btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button></span> : <button className="btn-danger" onClick={() => setConfirmDelete(task.name)}>Delete</button>)}
          <span className="setting-current">Current: <b>{task.current?.schedule || 'False'}</b></span>{task.error && <p className="danger-zone" role="alert">{task.error}</p>}
        </div></div>)}
        <div className="setting-row"><div className="setting-label"><label htmlFor="reindex-days">Refresh metadata older than</label>{userConfig.show_help_text && <small>Days; 90 is recommended.</small>}</div><div className="setting-control"><input id="reindex-days" type="number" value={checkReindexDays ?? ''} onChange={e => setCheckReindexDays(Number(e.currentTarget.value))} /><button onClick={async () => { await createTaskSchedule('check_reindex', { config: { days: checkReindexDays } }); setCheckReindexDays(undefined); setRefresh(true); }}>Save</button><span className="setting-current">Current: <b>{checkReindexSchedule?.config?.days}</b></span></div></div>
        <div className="setting-row"><div className="setting-label"><label htmlFor="backup-rotate">Backup files to keep</label>{userConfig.show_help_text && <small>Maximum number of automatic backups.</small>}</div><div className="setting-control"><input id="backup-rotate" type="number" value={zipBackupDays ?? ''} onChange={e => setZipBackupDays(Number(e.currentTarget.value))} /><button onClick={async () => { await createTaskSchedule('run_backup', { config: { rotate: zipBackupDays } }); setZipBackupDays(undefined); setRefresh(true); }}>Save</button><span className="setting-current">Current: <b>{runBackup?.config?.rotate}</b></span></div></div>
      </div></section>
      <section className="settings-section"><header><h2>Task notifications</h2>{userConfig.show_help_text && <p>Send notifications on completed tasks using <a href="https://github.com/caronc/apprise" target="_blank" rel="noreferrer">Apprise</a>.</p>}</header><div className="settings-section-body">
        {!appriseNotificationData && <p>No notifications stored</p>}
        {appriseNotificationData && Object.entries(appriseNotificationData).map(([key, { urls, title }]) => <div className="setting-row" key={key}><div className="setting-label"><strong>{title}</strong></div><div className="setting-control settings-control-stack">{urls.length === 0 ? <span className="muted">No URLs</span> : urls.map(url => <div className="notification-url" key={url}><span>{url}</span><button onClick={() => testUrl(key as AppriseTaskNameType, url)}>Test</button>{confirmDelete === `${key}:${url}` ? <>Confirm delete? <button className="btn-danger" onClick={async () => { await deleteAppriseNotificationUrl(key as AppriseTaskNameType, url); setConfirmDelete(null); setRefresh(true); }}>Delete</button><button className="btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button></> : <button className="btn-danger" onClick={() => setConfirmDelete(`${key}:${url}`)}>Delete</button>}</div>)}</div></div>)}
        <div className="setting-row"><div className="setting-label"><strong>Add notification URL</strong></div><div className="setting-control"><select aria-label="Notification task" value={notificationTask} onChange={e => setNotificationTask(e.currentTarget.value)}><option value="">-- select task --</option><option value="update_subscribed">Rescan your Subscriptions</option><option value="extract_download">Add to download queue</option><option value="download_pending">Downloading</option><option value="check_reindex">Reindex Documents</option></select><input aria-label="Apprise notification URL" type="text" placeholder="Apprise notification URL" value={notificationUrl ?? ''} onChange={e => setNotificationUrl(e.currentTarget.value)} /><button className="btn-primary" disabled={!notificationUrl || !notificationTask} onClick={async () => { await createAppriseNotificationUrl(notificationTask as AppriseTaskNameType, notificationUrl || ''); setRefresh(true); }}>Save</button><button disabled={!notificationUrl || !notificationTask} onClick={() => testUrl(notificationTask as AppriseTaskNameType, notificationUrl || '')}>Test</button></div></div>
        {testNotificationMessage && <p role="status" className={!testNotificationMessage.success ? 'danger-zone' : ''}>{testNotificationMessage.message}</p>}
      </div></section>
    </div>
  );
};

export default SettingsScheduling;
