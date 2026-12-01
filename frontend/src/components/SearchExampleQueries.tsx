import { Link } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';

const SearchExampleQueries = () => {
  const examples = [
    'music video',
    'video: active:no',
    'video:learn javascript channel:corey schafer active:yes',
    'channel:linux subscribed:yes',
    'playlist:backend engineering active:yes subscribed:yes',
    'full:javascript lang:en',
  ];
  return (
    <div className="search-help">
      <h1>Search your archive</h1>
      <p className="muted">
        Use the search bar above to find videos, channels, playlists and transcripts.
      </p>
      <h2>Try an example</h2>
      <div className="search-examples">
        {examples.map(example => (
          <Link
            className="chip"
            key={example}
            to={`${Routes.Search}?q=${encodeURIComponent(example)}`}
          >
            {example}
          </Link>
        ))}
      </div>
      <h2>Search syntax</h2>
      <div className="search-help-table">
        <table>
          <thead>
            <tr>
              <th>Keyword</th>
              <th>Searches</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>video:</code>
              </td>
              <td>Video titles, tags and categories</td>
            </tr>
            <tr>
              <td>
                <code>channel:</code>
              </td>
              <td>Channel names and descriptions, or a channel filter</td>
            </tr>
            <tr>
              <td>
                <code>playlist:</code>
              </td>
              <td>Playlists</td>
            </tr>
            <tr>
              <td>
                <code>full:</code>
              </td>
              <td>Video subtitles</td>
            </tr>
            <tr>
              <td>
                <code>active:yes/no</code>
              </td>
              <td>Availability on YouTube</td>
            </tr>
            <tr>
              <td>
                <code>subscribed:yes/no</code>
              </td>
              <td>Subscription status</td>
            </tr>
            <tr>
              <td>
                <code>lang:en</code>
              </td>
              <td>Subtitle language (ISO 639)</td>
            </tr>
            <tr>
              <td>
                <code>source:auto/user</code>
              </td>
              <td>Generated or uploaded subtitles</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        More details in the{' '}
        <a href="https://docs.tubearchivist.com/search/" target="_blank" rel="noreferrer">
          search documentation
        </a>
        .
      </p>
    </div>
  );
};

export default SearchExampleQueries;
