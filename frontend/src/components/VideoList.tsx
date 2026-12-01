import { ViewStylesEnum, ViewStylesType } from '../configuration/constants/ViewStyle';
import { VideoType } from '../pages/Home';
import VideoListItem from './VideoListItem';
import VideoListItemTable from './VideoListItemTable';
import LoadingIndicator from './LoadingIndicator';

type VideoListProps = {
  videoList: VideoType[] | undefined;
  viewStyle: ViewStylesType;
  playlistId?: string;
  showReorderButton?: boolean;
  refreshVideoList: (refresh: boolean) => void;
  emptyMessage?: string;
};

// Renders its own grid/list container; callers must not wrap it in another grid.
const VideoList = ({
  videoList,
  viewStyle,
  playlistId,
  showReorderButton = false,
  refreshVideoList,
  emptyMessage = 'No videos found.',
}: VideoListProps) => {
  if (!videoList) {
    return <LoadingIndicator />;
  }
  if (videoList.length === 0) {
    return <p className="empty-state">{emptyMessage}</p>;
  }

  if (viewStyle === ViewStylesEnum.Table) {
    return <VideoListItemTable videoList={videoList} viewStyle={viewStyle} />;
  }

  return (
    <div className={`vgrid ${viewStyle}`}>
      {videoList.map(video => (
        <VideoListItem
          key={video.youtube_id}
          video={video}
          viewStyle={viewStyle}
          playlistId={playlistId}
          showReorderButton={showReorderButton}
          refreshVideoList={refreshVideoList}
        />
      ))}
    </div>
  );
};

export default VideoList;
