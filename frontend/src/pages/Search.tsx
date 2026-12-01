import { Link, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import loadSearch, { SearchResultsType } from '../api/loader/loadSearch';
import VideoList from '../components/VideoList';
import SubtitleList from '../components/SubtitleList';
import SearchExampleQueries from '../components/SearchExampleQueries';
import LoadingIndicator from '../components/LoadingIndicator';
import ChannelIcon from '../components/ChannelIcon';
import PlaylistThumbnail from '../components/PlaylistThumbnail';
import Routes from '../configuration/routes/RouteList';
import updateChannelSubscription from '../api/actions/updateChannelSubscription';
import updatePlaylistSubscription from '../api/actions/updatePlaylistSubscription';

const tabs = [
  ['all', 'All'],
  ['video', 'Videos'],
  ['channel', 'Channels'],
  ['playlist', 'Playlists'],
  ['full', 'Transcripts'],
] as const;
type SearchTab = (typeof tabs)[number][0];

const Search = () => {
  const [params, setParams] = useSearchParams();
  const query = params.get('q')?.trim() || '';
  const prefix = query.match(/^(video|channel|playlist|full):/i)?.[1]?.toLowerCase() as
    | SearchTab
    | undefined;
  const requested = params.get('type') as SearchTab | null;
  const type = prefix || (tabs.some(([value]) => value === requested) ? requested : null) || 'all';
  const [result, setResult] = useState<SearchResultsType>();
  const [resultQuery, setResultQuery] = useState('');
  const [refresh, setRefresh] = useState(false);
  const effectiveQuery = prefix || type === 'all' ? query : `${type}:${query}`;

  useEffect(() => {
    if (!effectiveQuery) return;
    let active = true;
    loadSearch(effectiveQuery)
      .then(response => {
        if (active) {
          setResult(response.data);
          setResultQuery(effectiveQuery);
        }
      })
      .catch(() => {
        if (active) {
          setResult(undefined);
          setResultQuery(effectiveQuery);
        }
      });
    return () => {
      active = false;
    };
  }, [effectiveQuery, refresh]);

  const chooseTab = (next: SearchTab) => {
    const updated = new URLSearchParams(params);
    const clean = query.replace(/^(video|channel|playlist|full):\s*/i, '');
    updated.set('q', clean);
    if (next === 'all') updated.delete('type');
    else updated.set('type', next);
    setParams(updated);
  };
  const results = result?.results;
  const hasResults = !!(
    results &&
    (results.video_results.length ||
      results.channel_results.length ||
      results.playlist_results.length ||
      results.fulltext_results.length)
  );
  const reload = () => setRefresh(value => !value);
  return (
    <div className="page search-page">
      <title>Search | TubeArchivist</title>
      {!query ? (
        <SearchExampleQueries />
      ) : (
        <>
          <h1>Results for “{query}”</h1>
          <div className="search-tabs" aria-label="Search type">
            {tabs.map(([value, label]) => (
              <button
                key={value}
                className="chip"
                aria-pressed={type === value}
                onClick={() => chooseTab(value)}
              >
                {label}
              </button>
            ))}
          </div>
          {resultQuery !== effectiveQuery ? (
            <LoadingIndicator />
          ) : !result ? (
            <p className="empty-state">Search failed. Please try again.</p>
          ) : !hasResults ? (
            <p className="empty-state">No results found.</p>
          ) : (
            <div className="search-results">
              {!!results?.channel_results.length && (
                <section>
                  <h2>Channels</h2>
                  {results.channel_results.map(channel => (
                    <div className="search-channel" key={channel.channel_id}>
                      <Link className="search-avatar" to={Routes.Channel(channel.channel_id)}>
                        <ChannelIcon
                          channelId={channel.channel_id}
                          channelThumbUrl={channel.channel_thumb_url}
                        />
                      </Link>
                      <div>
                        <h3>
                          <Link to={Routes.Channel(channel.channel_id)}>
                            {channel.channel_name}
                          </Link>
                        </h3>
                        {channel.channel_subs != null && (
                          <p className="muted">
                            {channel.channel_subs.toLocaleString()} subscribers
                          </p>
                        )}
                        {channel.channel_subscribed && (
                          <span className="search-badge">Subscribed</span>
                        )}
                      </div>
                      <button
                        onClick={async () => {
                          await updateChannelSubscription(
                            channel.channel_id,
                            !channel.channel_subscribed,
                          );
                          reload();
                        }}
                      >
                        {channel.channel_subscribed ? 'Unsubscribe' : 'Subscribe'}
                      </button>
                    </div>
                  ))}
                </section>
              )}
              {!!results?.playlist_results.length && (
                <section>
                  <h2>Playlists</h2>
                  <div className="search-playlists">
                    {results.playlist_results.map(playlist => (
                      <article key={playlist.playlist_id}>
                        <Link
                          className="search-playlist-thumb"
                          to={Routes.Playlist(playlist.playlist_id)}
                        >
                          <PlaylistThumbnail
                            playlistId={playlist.playlist_id}
                            playlistThumbnail={playlist.playlist_thumbnail}
                          />
                        </Link>
                        <h3>
                          <Link to={Routes.Playlist(playlist.playlist_id)}>
                            {playlist.playlist_name}
                          </Link>
                        </h3>
                        <p className="muted">{playlist.playlist_channel}</p>
                        {playlist.playlist_type !== 'custom' && (
                          <button
                            onClick={async () => {
                              await updatePlaylistSubscription(
                                playlist.playlist_id,
                                !playlist.playlist_subscribed,
                              );
                              reload();
                            }}
                          >
                            {playlist.playlist_subscribed ? 'Unsubscribe' : 'Subscribe'}
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              )}
              {!!results?.video_results.length && (
                <section>
                  <h2>Videos</h2>
                  <VideoList
                    videoList={results.video_results}
                    viewStyle="list"
                    refreshVideoList={value => {
                      if (value) reload();
                    }}
                  />
                </section>
              )}
              {!!results?.fulltext_results.length && (
                <section>
                  <h2>Transcripts</h2>
                  <SubtitleList subtitleList={results.fulltext_results} />
                </section>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Search;
