import { Link } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';
import { useAuthStore } from '../stores/AuthDataStore';

const Footer = () => {
  const { auth } = useAuthStore();
  const taUpdate = auth?.ta_update;

  return (
    <footer className="app-footer">
      <span>TubeArchivist {auth?.version}</span>
      {taUpdate?.version && (
        <a
          className="update-badge"
          href={`https://github.com/tubearchivist/tubearchivist/releases/tag/${taUpdate.version}`}
          target="_blank"
          rel="noreferrer"
        >
          {taUpdate.version} available{taUpdate.is_breaking && ' (breaking changes)'}
        </a>
      )}
      <Link to={Routes.About}>About</Link>
      <a href="https://github.com/tubearchivist/tubearchivist" target="_blank" rel="noreferrer">
        GitHub
      </a>
    </footer>
  );
};

export default Footer;
