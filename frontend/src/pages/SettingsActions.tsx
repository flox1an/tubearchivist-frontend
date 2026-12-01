import { useEffect, useState } from 'react';
import loadBackupList, { BackupListType } from '../api/loader/loadBackupList';
import SettingsNavigation from '../components/SettingsNavigation';
import updateTaskByName from '../api/actions/updateTaskByName';
import queueBackup from '../api/actions/queueBackup';
import restoreBackup from '../api/actions/restoreBackup';
import Notifications from '../components/Notifications';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { ApiResponseType } from '../functions/APIClient';
import ToggleConfig from '../components/ToggleConfig';
import queueStartFilesystemRescan from '../api/actions/queueStartFilesystemRescan';
import queueManualImport from '../api/actions/queueManualImport';

const SettingsActions = () => {
  const [deleteIgnored, setDeleteIgnored] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  const [processingImports, setProcessingImports] = useState(false);
  const [reSyncMeta, setReSyncMeta] = useState(false);
  const [backupStarted, setBackupStarted] = useState(false);
  const [isRestoringBackup, setIsRestoringBackup] = useState(false);
  const [reScanningFileSystem, setReScanningFileSystem] = useState(false);
  const [rescanIgnoreErrors, setRescanIgnoreErrors] = useState(false);
  const [rescanPreferLocal, setRescanPreferLocal] = useState(false);
  const [manualPreferLocal, setManualPreferLocal] = useState(false);
  const [manualIgnoreErrors, setManualIgnoreErrors] = useState(false);
  const [confirmAction, setConfirmAction] = useState<string | null>(null);
  const { userConfig } = useUserConfigStore();

  const [backupListResponse, setBackupListResponse] = useState<ApiResponseType<BackupListType>>();

  const { data: backupListResponseData } = backupListResponse ?? {};

  const backups = backupListResponseData;
  const hasBackups = !!backups && backups?.length > 0;

  useEffect(() => {
    (async () => {
      const backupListResponse = await loadBackupList();

      setBackupListResponse(backupListResponse);
    })();
  }, []);

  return (
    <div className="page settings-page">
      <title>TA | Actions</title><h1>Actions</h1><SettingsNavigation />
      <Notifications pageName="all" update={deleteIgnored || deletePending || processingImports || reSyncMeta || backupStarted || isRestoringBackup || reScanningFileSystem} setShouldRefresh={() => { setDeleteIgnored(false); setDeletePending(false); setProcessingImports(false); setReSyncMeta(false); setBackupStarted(false); setIsRestoringBackup(false); setReScanningFileSystem(false); }} />
      <section className="settings-section"><header><h2>Archive actions</h2></header><div className="settings-section-body">
        <div className="setting-row"><div className="setting-label"><strong>Manual media files import</strong>{userConfig.show_help_text && <small>Add files to <code>cache/import</code>. See the <a href="https://docs.tubearchivist.com/settings/actions/#manual-media-files-import" target="_blank" rel="noreferrer">docs</a>.</small>}</div><div className="setting-control settings-control-stack">
          <ToggleConfig name="manual_prefer_local" text="Prefer embedded metadata" value={manualPreferLocal} updateCallback={() => setManualPreferLocal(!manualPreferLocal)} />
          <ToggleConfig name="manual_ignore_error" text="Ignore missing metadata errors" value={manualIgnoreErrors} updateCallback={() => setManualIgnoreErrors(!manualIgnoreErrors)} />
          {processingImports ? <span role="status">Processing import</span> : <button onClick={async () => { await queueManualImport(manualIgnoreErrors, manualPreferLocal); setProcessingImports(true); }}>Start import</button>}
        </div></div>
        <div className="setting-row"><div className="setting-label"><strong>Embed metadata into media files</strong>{userConfig.show_help_text && <small>Embed metadata into media files as mp4 tags.</small>}</div><div className="setting-control">{reSyncMeta ? <span role="status">Processing video metadata</span> : <button onClick={async () => { await updateTaskByName('resync_metadata'); setReSyncMeta(true); }}>Start process</button>}</div></div>
        <div className="setting-row"><div className="setting-label"><strong>ZIP file index backup</strong>{userConfig.show_help_text && <small>Export the database to <code>cache/backup</code>. ZIP backups are slow for large archives and consistency is not guaranteed; use snapshots instead. Make sure no other tasks are running.</small>}</div><div className="setting-control">{backupStarted ? <span role="status">Backing up archive</span> : <button onClick={async () => { await queueBackup(); setBackupStarted(true); }}>Start backup</button>}</div></div>
        <div className="setting-row"><div className="setting-label"><strong>Rescan filesystem</strong>{userConfig.show_help_text && <small>Find missing videos and remove their metadata from the index. See the <a href="https://docs.tubearchivist.com/settings/actions/#rescan-filesystem" target="_blank" rel="noreferrer">docs</a>.</small>}</div><div className="setting-control settings-control-stack">
          <ToggleConfig name="prefer_local" text="Prefer embedded metadata" value={rescanPreferLocal} updateCallback={() => setRescanPreferLocal(!rescanPreferLocal)} />
          <ToggleConfig name="ignore_error" text="Ignore missing metadata errors" value={rescanIgnoreErrors} updateCallback={() => setRescanIgnoreErrors(!rescanIgnoreErrors)} />
          {reScanningFileSystem ? <span role="status">File system scan in progress</span> : confirmAction === 'rescan' ? <div>Confirm rescan? <button className="btn-danger" onClick={async () => { await queueStartFilesystemRescan(rescanIgnoreErrors, rescanPreferLocal); setReScanningFileSystem(true); setConfirmAction(null); }}>Rescan</button> <button className="btn-ghost" onClick={() => setConfirmAction(null)}>Cancel</button></div> : <button className="btn-danger" onClick={() => setConfirmAction('rescan')}>Rescan filesystem</button>}
        </div></div>
      </div></section>
      <section className="settings-section"><header><h2>Restore from backup</h2><p>Restoring replaces the existing index with a backup from cache/backup.</p></header><div className="settings-section-body">
        {!hasBackups ? <p className="empty-state">No backups found.</p> : isRestoringBackup ? <p role="status">Restoring from backup</p> : <div className="settings-table-wrap"><table className="data-table"><thead><tr><th>Timestamp</th><th>Source</th><th>Filename</th><th>Action</th></tr></thead><tbody>{backups.map(backup => <tr key={backup.filename}><td>{backup.timestamp}</td><td>{backup.reason}</td><td>{backup.filename}</td><td>{confirmAction === backup.filename ? <>Confirm restore? <button className="btn-danger" onClick={async () => { await restoreBackup(backup.filename); setIsRestoringBackup(true); setConfirmAction(null); }}>Restore</button> <button className="btn-ghost" onClick={() => setConfirmAction(null)}>Cancel</button></> : <button className="btn-danger" onClick={() => setConfirmAction(backup.filename)}>Restore</button>}</td></tr>)}</tbody></table></div>}
      </div></section>
    </div>
  );
};

export default SettingsActions;
