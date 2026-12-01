import getApiUrl from '../configuration/getApiUrl';

type ChannelIconProps = {
  channelId: string;
  channelBannerUrl: string | undefined;
};

const ChannelBanner = ({ channelBannerUrl }: ChannelIconProps) => {
  if (!channelBannerUrl) return null;
  return (
    <img
      src={`${getApiUrl()}${channelBannerUrl}`}
      alt=""
      onError={e => {
        e.currentTarget.style.display = 'none';
      }}
    />
  );
};

export default ChannelBanner;
