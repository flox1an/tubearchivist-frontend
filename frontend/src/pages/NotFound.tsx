import { Link } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';

const NotFound = ({ failType = 'page' }) => (
  <main className="auth-screen">
    <title>404 | Not found</title>
    <div className="auth-card">
      <h1>Nothing on this shelf</h1>
      <p className="muted">That {failType} does not exist (404).</p>
      <Link className="btn btn-primary" to={Routes.Home}>
        Back to home
      </Link>
    </div>
  </main>
);

export default NotFound;
