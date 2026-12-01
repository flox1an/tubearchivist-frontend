import formatNumbers from '../functions/formatNumbers';
import { WatchProgressStatsType } from '../api/loader/loadStatsWatchProgress';

type WatchProgressStatsProps = {
  watchProgressStats?: WatchProgressStatsType;
};

const WatchProgressStats = ({ watchProgressStats }: WatchProgressStatsProps) => {
  if (!watchProgressStats) {
    return <p id="loading">Loading...</p>;
  }

  const { watched, unwatched } = watchProgressStats;
  const percent = Math.max(0, Math.min(100, Number(watched?.progress || 0) * 100));
  return <div className="stat-tile">
    <h3>Watch progress</h3>
    <div className="stat-value">{percent.toFixed(2)}%</div>
    <div className="watch-progress-bar" role="progressbar" aria-label="Watched" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${percent}%` }} /></div>
    <div className="stat-sub">
      <div>Watched: {formatNumbers(watched?.items ?? 0)} videos · {watched?.duration_str ?? '0s'} ({formatNumbers(watched?.duration ?? 0)} seconds)</div>
      <div>Unwatched: {formatNumbers(unwatched?.items ?? 0)} videos · {unwatched?.duration_str ?? '0s'} ({formatNumbers(unwatched?.duration ?? 0)} seconds) · {(Number(unwatched?.progress || 0) * 100).toFixed(2)}%</div>
    </div>
  </div>;
};

export default WatchProgressStats;
