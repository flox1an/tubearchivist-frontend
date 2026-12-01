import { NavLink } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';
import useIsAdmin from '../functions/useIsAdmin';

const SettingsNavigation = () => {
  const isAdmin = useIsAdmin();

  const tabs = [
    { to: Routes.SettingsDashboard, label: 'Dashboard' },
    { to: Routes.SettingsUser, label: 'User' },
    ...(isAdmin
      ? [
          { to: Routes.SettingsApplication, label: 'Application' },
          { to: Routes.SettingsScheduling, label: 'Scheduling' },
          { to: Routes.SettingsActions, label: 'Actions' },
        ]
      : []),
  ];

  return (
    <nav className="tabs" aria-label="Settings">
      {tabs.map(tab => (
        <NavLink key={tab.to} to={tab.to} end className="tab">
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
};

export default SettingsNavigation;
