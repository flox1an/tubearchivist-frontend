import { useEffect, useState } from 'react';
import Routes from '../configuration/routes/RouteList';
import { useNavigate } from 'react-router-dom';
import LoadingIndicator from '../components/LoadingIndicator';
import signIn from '../api/actions/signIn';
import loadAuth from '../api/loader/loadAuth';

const Login = () => {
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [saveLogin, setSaveLogin] = useState(true);
  const [waitingForBackend, setWaitingForBackend] = useState(false);
  const [waitedCount, setWaitedCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();

    if (waitingForBackend) {
      return false;
    }

    setErrorMessage(null);

    const loginResponse = await signIn(username, password, saveLogin);

    const signedIn = loginResponse.status === 204;

    if (signedIn) {
      navigate(Routes.Home);
    } else {
      const data = await loginResponse.json();
      setErrorMessage(data?.error || 'Unknown Error');
      navigate(Routes.Login);
    }
  };

  useEffect(() => {
    let retryCount = 0;

    const backendCheckInterval = setInterval(async () => {
      try {
        const auth = await loadAuth();

        const authData = await auth.json();

        if (auth.status === 403) {
          setWaitingForBackend(false);
          clearInterval(backendCheckInterval);
        }

        if (authData.response === 'pong') {
          setWaitingForBackend(false);
          clearInterval(backendCheckInterval);

          navigate(Routes.Home);
        }
      } catch (error) {
        console.log('Checking backend availability: ', error);
        retryCount += 1;
        setWaitedCount(retryCount);
        setWaitingForBackend(true);
      }
    }, 1000);

    return () => {
      clearInterval(backendCheckInterval);
    };
  }, [navigate]);

  return (
    <main className="auth-screen">
      <title>TA | Sign in</title>
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <svg viewBox="0 0 24 24" width="18" height="18">
              <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="brand-name">
            Tube<b>Archivist</b>
          </span>
        </div>
        <h1>Sign in</h1>

        {errorMessage !== null && (
          <p className="auth-error" role="alert">
            Sign-in failed: {errorMessage}
          </p>
        )}

        <label className="field">
          <span>Username</span>
          <input
            type="text"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={150}
            required
            autoFocus
            value={username}
            onChange={event => setUsername(event.target.value)}
          />
        </label>

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={event => setPassword(event.target.value)}
          />
        </label>

        <label className="check">
          <input
            type="checkbox"
            name="remember_me"
            checked={saveLogin}
            onChange={() => setSaveLogin(!saveLogin)}
          />
          Keep me signed in
        </label>

        {waitingForBackend ? (
          <p className="auth-wait">
            <LoadingIndicator /> Waiting for the backend…
          </p>
        ) : (
          <button className="btn-primary" type="submit">
            Sign in
          </button>
        )}

        {waitedCount > 10 && (
          <div className="auth-help">
            <p>Backend still unreachable. Check these environment variables:</p>
            <code>TA_HOST={window.location.origin}</code>
            <code>REDIS_CON=redis://archivist-redis:6379</code>
          </div>
        )}
      </form>
    </main>
  );
};

export default Login;
