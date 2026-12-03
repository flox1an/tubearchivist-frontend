import { useState } from 'react';
import humanFileSize from '../functions/humanFileSize';
import formatNumbers from '../functions/formatNumbers';
import { Link } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';
import { BiggestChannelsStatsType } from '../api/loader/loadStatsBiggestChannels';

type BiggestChannelsStatsProps = {
  biggestChannelsStatsByCount?: BiggestChannelsStatsType;
  biggestChannelsStatsByDuration?: BiggestChannelsStatsType;
  biggestChannelsStatsByMediaSize?: BiggestChannelsStatsType;
  useSIUnits: boolean;
};

const BiggestChannelsStats = ({
  biggestChannelsStatsByCount,
  biggestChannelsStatsByDuration,
  biggestChannelsStatsByMediaSize,
  useSIUnits,
}: BiggestChannelsStatsProps) => {
  const [order, setOrder] = useState<'doc_count' | 'duration' | 'media_size'>('doc_count');
  if (
    !biggestChannelsStatsByCount &&
    !biggestChannelsStatsByDuration &&
    !biggestChannelsStatsByMediaSize
  ) {
    return <p id="loading">Loading...</p>;
  }

  const rows = order === 'doc_count' ? biggestChannelsStatsByCount : order === 'duration' ? biggestChannelsStatsByDuration : biggestChannelsStatsByMediaSize;
  return (
    <>
      <div className="settings-chips" aria-label="Order channels by">
        {([['doc_count', 'Videos'], ['duration', 'Duration'], ['media_size', 'Media size']] as const).map(([value, label]) => (
          <button key={value} className="chip" aria-pressed={order === value} onClick={() => setOrder(value)}>{label}</button>
        ))}
      </div>
      {!rows?.length ? <p className="empty-state">No channels found</p> : <div className="settings-table-wrap"><table className="data-table">
        <thead><tr><th>Channel</th><th className="num">Videos</th><th className="num">Duration</th><th className="num">Media size</th></tr></thead>
        <tbody>{rows.map(({ id, name, doc_count, duration_str, media_size }) => <tr key={id}><td data-label="Channel"><Link to={Routes.Channel(id)}>{name}</Link></td><td className="num" data-label="Videos">{formatNumbers(doc_count)}</td><td className="num" data-label="Duration">{duration_str}</td><td className="num" data-label="Media size">{humanFileSize(media_size, useSIUnits)}</td></tr>)}</tbody>
      </table></div>}
    </>
  );
};

export default BiggestChannelsStats;
