import { Link, useRouteError } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';

// This is not always the correct response
type ErrorType = {
  statusText: string;
  message: string;
};

const ErrorPage = () => {
  const error = useRouteError() as ErrorType;

  console.error('ErrorPage', error);

  return (
    <main className="auth-screen">
      <title>TA | Error</title>
      <div className="auth-card">
        <h1>Something broke</h1>
        <p className="muted">An unexpected error occurred while loading this page.</p>
        {(error?.statusText || error?.message) && (
          <code className="auth-error">{error.statusText || error.message}</code>
        )}
        <Link className="btn btn-primary" to={Routes.Home}>
          Back to home
        </Link>
      </div>
    </main>
  );
};

export default ErrorPage;
