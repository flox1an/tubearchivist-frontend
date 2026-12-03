import humanFileSize from '../functions/humanFileSize';
import formatDate from '../functions/formatDates';
import formatNumbers from '../functions/formatNumbers';
import { DownloadHistoryStatsType } from '../api/loader/loadStatsDownloadHistory';

type DownloadHistoryStatsProps = {
  downloadHistoryStats?: DownloadHistoryStatsType;
  useSIUnits: boolean;
};

const DownloadHistoryStats = ({ downloadHistoryStats, useSIUnits }: DownloadHistoryStatsProps) => {
  if (!downloadHistoryStats) {
    return <p id="loading">Loading...</p>;
  }

  if (downloadHistoryStats.length === 0) return <p className="empty-state">No recent downloads</p>;
  return (
    <div className="settings-table-wrap"><table className="data-table">
      <thead><tr><th>Date</th><th className="num">Count</th><th className="num">Size</th></tr></thead>
      <tbody>{downloadHistoryStats.map(({ date, count, media_size }) => (
        <tr key={date}><td data-label="Date">{formatDate(date)}</td><td className="num" data-label="Count">{formatNumbers(count)}</td><td className="num" data-label="Size">{humanFileSize(media_size, useSIUnits)}</td></tr>
      ))}</tbody>
    </table></div>
  );
};

export default DownloadHistoryStats;
