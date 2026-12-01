import { Link } from 'react-router-dom';
import Routes from '../configuration/routes/RouteList';
import VideoThumbnail from './VideoThumbail';

type SubtitleListType = {
  subtitle_index: number;
  subtitle_line: string;
  subtitle_start: string;
  subtitle_fragment_id: string;
  subtitle_end: string;
  youtube_id: string;
  title: string;
  subtitle_channel: string;
  subtitle_channel_id: string;
  subtitle_last_refresh: number;
  subtitle_lang: string;
  subtitle_source: string;
  vid_thumb_url: string;
  _index: string;
  _score: number;
};

type SubtitleListProps = {
  subtitleList: SubtitleListType[] | undefined;
};

const SubtitleList = ({ subtitleList }: SubtitleListProps) => {
  if (!subtitleList?.length) return <p className="empty-state">No transcript results found.</p>;
  return (
    <div className="subtitle-results">
      {subtitleList.map(subtitle => {
        const parts = subtitle.subtitle_start.split(':').map(Number);
        const seconds = parts.reduce((total, part) => total * 60 + part, 0);
        const timestamp = subtitle.subtitle_start.split('.')[0];
        return (
          <Link
            className="subtitle-hit"
            key={`${subtitle.youtube_id}-${subtitle.subtitle_fragment_id}`}
            to={Routes.VideoAtTimestamp(subtitle.youtube_id, String(seconds))}
          >
            <div className="subtitle-thumb">
              <VideoThumbnail videoThumbUrl={subtitle.vid_thumb_url} />
            </div>
            <div>
              <h3>{subtitle.title}</h3>
              <p className="muted">{subtitle.subtitle_channel}</p>
              <p>
                <span className="subtitle-time">{timestamp}</span> “{subtitle.subtitle_line}”
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default SubtitleList;
