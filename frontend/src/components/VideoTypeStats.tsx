import humanFileSize from '../functions/humanFileSize';
import formatNumbers from '../functions/formatNumbers';
import { VideoStatsType } from '../api/loader/loadStatsVideo';

type VideoTypeStatsProps = {
  videoStats?: VideoStatsType;
  useSIUnits: boolean;
};

const VideoTypeStats = ({ videoStats, useSIUnits }: VideoTypeStatsProps) => {
  if (!videoStats) {
    return <p id="loading">Loading...</p>;
  }

  const types = [
    ['Regular videos', videoStats.type_videos],
    ['Shorts', videoStats.type_shorts],
    ['Streams', videoStats.type_streams],
  ] as const;
  return <div className="stat-tile"><h3>Video types</h3><div className="stat-sub">{types.map(([label, stats]) => <div key={label}><strong>{label}: {formatNumbers(stats?.doc_count || 0)}</strong><br />{humanFileSize(stats?.media_size || 0, useSIUnits)} · {stats?.duration_str || 'NA'}</div>)}</div></div>;
};

export default VideoTypeStats;
