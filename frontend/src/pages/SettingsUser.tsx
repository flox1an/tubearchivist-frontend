import updateUserConfig, { FileSizeUnits, UserConfigType } from '../api/actions/updateUserConfig';
import SettingsNavigation from '../components/SettingsNavigation';
import Notifications from '../components/Notifications';
import useIsAdmin from '../functions/useIsAdmin';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { useEffect, useState } from 'react';
import ToggleConfig from '../components/ToggleConfig';

const SettingsUser = () => {
  const { userConfig, setUserConfig } = useUserConfigStore();
  const isAdmin = useIsAdmin();

  const [pageSize, setPageSize] = useState<number>(userConfig.page_size);
  const [showHelpText, setShowHelpText] = useState(userConfig.show_help_text);
  const [selectedFileSizeUnit, setSelectedFileSizeUnit] = useState(FileSizeUnits.Binary);

  useEffect(() => {
    (async () => {
      setPageSize(userConfig.page_size);
      setShowHelpText(userConfig.show_help_text);
      setSelectedFileSizeUnit(userConfig.file_size_unit);
    })();
  }, [userConfig.page_size, userConfig.show_help_text, userConfig.file_size_unit]);

  const handlePageSizeChange = async () => {
    handleUserConfigUpdate({ page_size: pageSize });
  };

  const handleShowHelpTextChange = async (configKey: string, configValue: boolean) => {
    handleUserConfigUpdate({ [configKey]: configValue });
  };

  const handleFileSizeUnitChange = async (configKey: string, configValue: string) => {
    handleUserConfigUpdate({ [configKey]: configValue });
  };

  const handleUserConfigUpdate = async (config: Partial<UserConfigType>) => {
    const updatedUserConfig = await updateUserConfig(config);
    const { data: updatedUserConfigData } = updatedUserConfig;

    if (updatedUserConfigData) {
      setUserConfig(updatedUserConfigData);
    }
  };

  return (
    <div className="page settings-page">
      <title>TA | User Settings</title><h1>User settings</h1><SettingsNavigation /><Notifications pageName="all" />
      <section className="settings-section"><header><h2>Interface</h2></header><div className="settings-section-body">
        <div className="setting-row"><div className="setting-label"><label htmlFor="id_page_size">Archive view page size</label>{userConfig.show_help_text && <small>Number of items shown per page.</small>}</div><div className="setting-control"><form className="input-config" onSubmit={event => { event.preventDefault(); handlePageSizeChange(); }}><input type="number" name="page_size" id="id_page_size" value={pageSize || 12} onChange={event => setPageSize(Number(event.currentTarget.value))} />{userConfig.page_size !== pageSize && <><button className="btn-primary" type="submit">Save</button><button type="button" className="btn-ghost" onClick={() => setPageSize(userConfig.page_size)}>Cancel</button></>}</form></div></div>
        <div className="setting-row"><div className="setting-label"><strong>Show help text</strong></div><div className="setting-control"><ToggleConfig name="show_help_text" value={showHelpText} updateCallback={handleShowHelpTextChange} /></div></div>
        <div className="setting-row"><div className="setting-label"><label htmlFor="file-size-unit">File size units</label>{userConfig.show_help_text && <small>Metric (SI) uses powers of 1000; binary (IEC) uses powers of 1024.</small>}</div><div className="setting-control"><select id="file-size-unit" value={selectedFileSizeUnit} onChange={event => handleFileSizeUnitChange('file_size_unit', event.currentTarget.value)}><option value={FileSizeUnits.Metric}>SI units</option><option value={FileSizeUnits.Binary}>Binary units</option></select></div></div>
      </div></section>
      {isAdmin && <section className="settings-section"><header><h2>User management</h2></header><div className="settings-section-body"><div className="setting-row"><div className="setting-label"><strong>Admin interface</strong>{userConfig.show_help_text && <small>Add or delete users, change passwords and more.</small>}</div><div className="setting-control"><a className="btn" href="/admin/">Admin interface</a></div></div></div></section>}
    </div>
  );
};

export default SettingsUser;
