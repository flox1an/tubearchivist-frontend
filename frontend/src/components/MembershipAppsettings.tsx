import { useEffect, useState } from 'react';
import APIClient, { ApiError } from '../functions/APIClient';
import LoadingIndicator from './LoadingIndicator';

type ApiTokenResponse = {
  token: string;
};

type ProfileUserType = {
  id: number;
  username: string;
};

type SponsorTierType = {
  tier_id: number;
  name: string;
  description: string;
  max_subs: number;
};

type ProfileResponseType = {
  id: number;
  user: ProfileUserType;
  sponsor_tier: SponsorTierType;
  subscription_count: number;
  subscription_is_max: boolean;
  is_connected: boolean;
};

export default function MembershipAppsettings({ show_help_text }: { show_help_text: boolean }) {
  const [inputType, setInputType] = useState('password');
  const [membershipApiToken, setMembershipApiToken] = useState<string | null>(null);
  const [newToken, setNewToken] = useState<string | null>(null);
  const [profileResponse, setProfileResponse] = useState<ProfileResponseType | null>(null);
  const [profileResponseError, setProfileResponseError] = useState('');
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isLoadingSync, setIsLoadingSync] = useState(false);
  const [subSyncMessage, setSubSyncMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const deleteMembershipToken = async () => {
    await APIClient('/api/appsettings/membership/token/', { method: 'DELETE' });
    setMembershipApiToken(null);
    setProfileResponseError('');
    setProfileResponse(null);
  };

  const updateToken = async () => {
    const { data } = await APIClient<ApiTokenResponse>('/api/appsettings/membership/token/', {
      method: 'POST',
      body: { token: newToken },
    });
    if (data) {
      setNewToken(null);
      setMembershipApiToken(data.token);
      setInputType('password');
    }
  };

  useEffect(() => {
    const fetchMembershipToken = async () => {
      const apiTokenResponse = await APIClient<ApiTokenResponse>(
        '/api/appsettings/membership/token/',
      );
      setMembershipApiToken(apiTokenResponse.data?.token || null);
    };
    fetchMembershipToken();
  }, []);

  const fetchProfile = async () => {
    setProfileResponse(null);
    setProfileResponseError('');
    setSubSyncMessage('');

    try {
      setIsLoadingProfile(true);
      const { data } = await APIClient<ProfileResponseType>('/api/appsettings/membership/profile/');
      if (data) setProfileResponse(data);
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError.status && apiError.message) {
        setProfileResponseError(apiError.message);
      }
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const fetchSyncSubscriptions = async () => {
    setProfileResponseError('');
    setSubSyncMessage('');

    try {
      setIsLoadingSync(true);
      await APIClient('/api/appsettings/membership/sync/', { method: 'POST' });
      setSubSyncMessage('Task created');
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError.status && apiError.message) {
        setProfileResponseError(apiError.message);
      }
    } finally {
      setIsLoadingSync(false);
    }
  };

  const toggleShowKey = () => {
    if (inputType === 'password') {
      setInputType('text');
    } else {
      setInputType('password');
    }
  };


  return (
    <section className="settings-section">
      <header><h2>Membership</h2></header>
      <div className="settings-section-body">
        <div className="setting-row">
          <div className="setting-label">
            <strong>Membership API key</strong>
            {show_help_text && <small>Unlock perks by <a href="https://members.tubearchivist.com/" target="_blank" rel="noreferrer">sponsoring the project</a>. Enter the token from your <a href="https://members.tubearchivist.com/profile">membership profile</a>, validate it, and set up the <a href="https://github.com/tubearchivist/members" target="_blank" rel="noreferrer">Client Container</a>.</small>}
          </div>
          <div className="setting-control">
            <input aria-label="Membership API key" type={inputType} value={newToken ?? membershipApiToken ?? ''} onChange={e => setNewToken(e.target.value)} />
            {(membershipApiToken || newToken) && <button onClick={toggleShowKey}>{inputType === 'password' ? 'Show' : 'Hide'}</button>}
            {newToken && <><button className="btn-primary" onClick={updateToken}>Save</button><button onClick={() => setNewToken(null)}>Cancel</button></>}
            {membershipApiToken && (confirmDelete ? <><span>Delete membership key?</span><button className="btn-danger" onClick={async () => { await deleteMembershipToken(); setConfirmDelete(false); }}>Confirm delete</button><button onClick={() => setConfirmDelete(false)}>Cancel</button></> : <button className="btn-danger" onClick={() => setConfirmDelete(true)}>Delete</button>)}
          </div>
        </div>
        {membershipApiToken && <div className="setting-row">
          <div className="setting-label"><strong>Your profile</strong>{show_help_text && <small>If your subscription count is below your sponsor tier limit, sync your subscriptions here. Repeat after changing subscriptions; channels no longer subscribed here will be unsubscribed on the membership platform.</small>}</div>
          <div className="setting-control">
            {isLoadingProfile ? <LoadingIndicator /> : <button onClick={fetchProfile}>Validate</button>}
            {isLoadingSync ? <LoadingIndicator /> : <button onClick={fetchSyncSubscriptions}>Sync subscriptions</button>}
            {profileResponseError && <p className="danger-zone">Error: {profileResponseError}</p>}
            {profileResponse && <p>Username: {profileResponse.user.username}<br />Sponsor tier: {profileResponse.sponsor_tier.name} - {profileResponse.sponsor_tier.description}<br />Subscriptions: {profileResponse.subscription_count}/{profileResponse.sponsor_tier.max_subs}<br />Socket: {profileResponse.is_connected ? 'Established' : <>Not established. Make sure the <a href="https://github.com/tubearchivist/members" target="_blank" rel="noreferrer">Client Container</a> is connected.</>}</p>}
            {subSyncMessage && <p>Sync: {subSyncMessage}</p>}
          </div>
        </div>}
      </div>
    </section>
  );
}
