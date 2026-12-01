import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import loadChannelById, { ChannelResponseType } from '../api/loader/loadChannelById';
import Linkify from '../components/Linkify';
import deleteChannel from '../api/actions/deleteChannel';
import Routes from '../configuration/routes/RouteList';
import queueReindex, { ReindexType, ReindexTypeEnum } from '../api/actions/queueReindex';
import formatDate from '../functions/formatDates';
import PaginationDummy from '../components/PaginationDummy';
import Button from '../components/Button';
import updateChannelOverwrites from '../api/actions/updateChannelOverwrite';
import useIsAdmin from '../functions/useIsAdmin';
import InputConfig from '../components/InputConfig';
import ToggleConfig from '../components/ToggleConfig';
import { useUserConfigStore } from '../stores/UserConfigStore';
import { ApiResponseType } from '../functions/APIClient';

export type ChannelBaseOutletContextType = {
  currentPage: number;
  setCurrentPage: (page: number) => void;
  startNotification: boolean;
  setStartNotification: (status: boolean) => void;
};

export type OutletContextType = {
  currentPage: number;
  setCurrentPage: (page: number) => void;
};

type ChannelAboutParams = {
  channelId: string;
};

const ChannelAbout = () => {
  const { channelId } = useParams() as ChannelAboutParams;
  const { userConfig } = useUserConfigStore();
  const { setStartNotification } = useOutletContext() as ChannelBaseOutletContextType;
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [reindex, setReindex] = useState(false);
  const [refresh, setRefresh] = useState(true);

  const [channelResponse, setChannelResponse] = useState<ApiResponseType<ChannelResponseType>>();

  const [downloadFormat, setDownloadFormat] = useState<string | null>(null);
  const [autoDeleteAfter, setAutoDeleteAfter] = useState<number | null>(null);
  const [indexPlaylists, setIndexPlaylists] = useState(false);
  const [enableSponsorblock, setEnableSponsorblock] = useState<boolean | null>(null);
  const [pageSizeVideo, setPageSizeVideo] = useState<number | null>(null);
  const [pageSizeShorts, setPageSizeShorts] = useState<number | null>(null);
  const [pageSizeStreams, setPageSizeStreams] = useState<number | null>(null);

  const { data: channelResponseData } = channelResponse ?? {};

  const channel = channelResponseData;

  useEffect(() => {
    (async () => {
      if (refresh) {
        const channelResponse = await loadChannelById(channelId);
        const { data: channelResponseData } = channelResponse;

        setChannelResponse(channelResponse);
        setDownloadFormat(channelResponseData?.channel_overwrites?.download_format ?? null);
        setAutoDeleteAfter(channelResponseData?.channel_overwrites?.autodelete_days ?? null);
        setIndexPlaylists(channelResponseData?.channel_overwrites?.index_playlists ?? false);
        setEnableSponsorblock(
          channelResponseData?.channel_overwrites?.integrate_sponsorblock ?? null,
        );
        setPageSizeVideo(
          channelResponseData?.channel_overwrites?.subscriptions_channel_size ?? null,
        );
        setPageSizeShorts(
          channelResponseData?.channel_overwrites?.subscriptions_shorts_channel_size ?? null,
        );
        setPageSizeStreams(
          channelResponseData?.channel_overwrites?.subscriptions_live_channel_size ?? null,
        );

        setRefresh(false);
      }
    })();
  }, [refresh, channelId]);

  const handleUpdateConfig = async (
    configKey: string,
    configValue: string | boolean | number | null,
  ) => {
    if (!channel) return;
    await updateChannelOverwrites(channel.channel_id, configKey, configValue);
    setRefresh(true);
  };

  const handleToggleSponsorBlock = async (isEnabled: boolean) => {
    if (isEnabled) {
      setEnableSponsorblock(true);
      await handleUpdateConfig('integrate_sponsorblock', false);
    } else {
      await handleUpdateConfig('integrate_sponsorblock', null);
      setEnableSponsorblock(null);
    }
  };

  if (!channel) {
    return 'Channel not found!';
  }

  return (
    <>
      <title>{`TA | Channel: About ${channel.channel_name}`}</title>
      <div className="page channel-content channel-about">
        <div className="channel-about-card">
          <div>
            <div>
              <p>Last refreshed: {formatDate(channel.channel_last_refresh)}</p>
              {channel.channel_active && (
                <p>
                  Youtube:{' '}
                  <a
                    href={`https://www.youtube.com/channel/${channel.channel_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Active
                  </a>
                </p>
              )}
              {!channel.channel_active && <p>Youtube: Deactivated</p>}
            </div>
          </div>

          <div>
            <div>
              {isAdmin && (
                <>
                  <div className="collection-actions">
                    {!showDeleteConfirm && (
                      <Button
                        label="Delete Channel"
                        id="delete-item"
                        onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
                      />
                    )}

                    {showDeleteConfirm && (
                      <div className="playlist-confirm">
                        <span>Delete {channel.channel_name} including all videos? </span>

                        <Button
                          label="Delete"
                          className="btn-danger"
                          onClick={async () => {
                            await deleteChannel(channelId);
                            navigate(Routes.Channels);
                          }}
                        />

                        <Button
                          label="Cancel"
                          onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
                        />
                      </div>
                    )}
                  </div>
                  <br></br>
                  {reindex && <p>Reindex scheduled</p>}
                  {!reindex && (
                    <div className="collection-actions">
                      <Button
                        label="Reindex"
                        title={`Reindex Channel ${channel.channel_name}`}
                        onClick={async () => {
                          await queueReindex([channelId], ReindexTypeEnum.channel as ReindexType);

                          setReindex(true);
                          setStartNotification(true);
                        }}
                      />{' '}
                      <Button
                        label="Reindex Videos"
                        title={`Reindex Videos of ${channel.channel_name}`}
                        onClick={async () => {
                          await queueReindex(
                            [channelId],
                            ReindexTypeEnum.channel as ReindexType,
                            true,
                          );

                          setReindex(true);
                          setStartNotification(true);
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {channel.channel_description && (
          <div className="channel-about-card">
            <p
              className={
                descriptionExpanded ? 'playlist-description expanded' : 'playlist-description'
              }
            >
              <Linkify>{channel.channel_description}</Linkify>
            </p>

            <Button
              label={descriptionExpanded ? 'Show less' : 'Show more'}
              onClick={() => setDescriptionExpanded(!descriptionExpanded)}
            />
          </div>
        )}

        {channel?.channel_tags && channel.channel_tags.length > 0 && (
          <div className="channel-about-card">
            <div className="collection-chips">
              {channel.channel_tags.map(tag => {
                return (
                  <span key={tag} className="status-pill">
                    {tag}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {isAdmin && (
          <div className="channel-about-grid">
            <section className="settings-section">
              <header>
                <h2>Channel overrides</h2>
                <p>These values override the global settings for this channel only.</p>
              </header>
              <div className="settings-section-body">
                <div className="setting-row">
                  <div className="setting-label">
                    <strong>Download format</strong>
                    {userConfig.show_help_text && <small>yt-dlp format string for this channel.</small>}
                  </div>
                  <div className="setting-control">
                    <InputConfig
                      type="text"
                      name="download_format"
                      value={downloadFormat}
                      setValue={setDownloadFormat}
                      oldValue={channel.channel_overwrites?.download_format ?? null}
                      updateCallback={handleUpdateConfig}
                    />
                  </div>
                </div>
                <div className="setting-row">
                  <div className="setting-label">
                    <strong>
                      Auto delete watched <span className="danger-zone">(days)</span>
                    </strong>
                    {userConfig.show_help_text && (
                      <small>Deletes watched videos of this channel after this many days.</small>
                    )}
                  </div>
                  <div className="setting-control">
                    <InputConfig
                      type="number"
                      name="autodelete_days"
                      value={autoDeleteAfter}
                      setValue={setAutoDeleteAfter}
                      oldValue={channel.channel_overwrites?.autodelete_days ?? null}
                      updateCallback={handleUpdateConfig}
                    />
                  </div>
                </div>
                <div className="setting-row">
                  <div className="setting-label">
                    <strong>Index playlists</strong>
                    {userConfig.show_help_text && (
                      <small>
                        Indexes all playlists of this channel. Slow, only for channels whose
                        playlists you care about.{' '}
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href="https://docs.tubearchivist.com/channels/#about"
                        >
                          Docs
                        </a>
                      </small>
                    )}
                  </div>
                  <div className="setting-control">
                    <ToggleConfig
                      name="index_playlists"
                      value={indexPlaylists}
                      updateCallback={handleUpdateConfig}
                    />
                  </div>
                </div>
                <div className="setting-row">
                  <div className="setting-label">
                    <strong>
                      <a href="https://sponsor.ajay.app/" target="_blank" rel="noopener noreferrer">
                        SponsorBlock
                      </a>
                    </strong>
                    {userConfig.show_help_text && (
                      <small>Configure to override the global SponsorBlock setting.</small>
                    )}
                  </div>
                  <div className="setting-control">
                    {enableSponsorblock !== null ? (
                      <ToggleConfig
                        name="integrate_sponsorblock"
                        value={enableSponsorblock}
                        updateCallback={handleUpdateConfig}
                        resetCallback={handleToggleSponsorBlock}
                      />
                    ) : (
                      <button onClick={() => handleToggleSponsorBlock(true)}>Configure</button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="settings-section">
              <header>
                <h2>Page size overrides</h2>
                {userConfig.show_help_text && (
                  <p>Set a page size to 0 to disable videos, shorts or streams for this channel.</p>
                )}
              </header>
              <div className="settings-section-body">
                {(
                  [
                    ['Videos', 'subscriptions_channel_size', pageSizeVideo, setPageSizeVideo],
                    ['Shorts', 'subscriptions_shorts_channel_size', pageSizeShorts, setPageSizeShorts],
                    ['Live streams', 'subscriptions_live_channel_size', pageSizeStreams, setPageSizeStreams],
                  ] as const
                ).map(([label, key, value, setValue]) => (
                  <div className="setting-row" key={key}>
                    <div className="setting-label">
                      <strong>{label}</strong>
                    </div>
                    <div className="setting-control">
                      <InputConfig
                        type="number"
                        name={key}
                        value={value}
                        setValue={setValue}
                        oldValue={channel.channel_overwrites?.[key] ?? null}
                        updateCallback={handleUpdateConfig}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>

      <PaginationDummy />
    </>
  );
};

export default ChannelAbout;
