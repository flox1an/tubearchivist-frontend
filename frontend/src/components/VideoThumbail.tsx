import getApiUrl from '../configuration/getApiUrl';
import defaultVideoThumb from '/img/default-video-thumb.jpg';

type VideoThumbailProps = {
  videoThumbUrl: string | undefined | null;
  // Empty by default: thumbnails sit next to the video title, which already names them.
  alt?: string;
};

const VideoThumbnail = ({ videoThumbUrl, alt = '' }: VideoThumbailProps) => {
  let src = `${getApiUrl()}${videoThumbUrl}`;

  if (videoThumbUrl === undefined || videoThumbUrl === null) {
    src = defaultVideoThumb;
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={({ currentTarget }) => {
        currentTarget.onerror = null; // prevents looping
        currentTarget.src = defaultVideoThumb;
      }}
    />
  );
};

export default VideoThumbnail;
