// Profile section: streamer identity (name, avatar, verified, trending) and
// the background pickers (custom image/video upload, camera toggle).
import { useApp } from '../AppContext';

const PLATFORMS: Array<{ key: Platform; label: string }> = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'twitch', label: 'Twitch' },
  { key: 'youtube', label: 'YouTube' },
];

export function ProfileSection(): JSX.Element {
  const { config, live, t, actions } = useApp();
  const active = live.activeSection === 'profile';

  return (
    <div className={'panelSection' + (active ? ' active' : '')} data-section="profile">
      <div className="row">
        <span className="fieldLabel">{t.platform}</span>
      </div>
      <div className="row tabs" id="platformTabs">
        {PLATFORMS.map((p) => (
          <button
            key={p.key}
            className={'tab' + (config.platform === p.key ? ' active' : '')}
            onClick={() => actions.setPlatform(p.key)}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="row">
        <label>
          <span>{t.streamerName}</span>
          <input
            id="cfgName"
            type="text"
            maxLength={20}
            value={config.streamerName}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setStreamerName(e.target.value)}
          />
        </label>
        <label>
          <span>{t.avatar}</span>
          <input
            id="cfgAvatar"
            type="text"
            maxLength={4}
            value={config.avatarEmoji}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setAvatarEmoji(e.target.value)}
          />
        </label>
      </div>
      <div className="row">
        <label>
          <span>{t.avatarImage}</span>
          <input
            id="cfgAvatarFile"
            type="file"
            accept="image/*"
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              const file = e.target.files && e.target.files[0];
              if (file) actions.setAvatarImage(file);
              e.target.value = ''; // allow re-picking the same file
            }}
          />
        </label>
      </div>
      {config.avatarImage && (
        <div className="row">
          <button id="clearAvatarBtn" className="fullBtn" onClick={() => actions.clearAvatarImage()}>
            {t.clearAvatarImage}
          </button>
        </div>
      )}
      <div className="row toggles">
        <label className="switch">
          <input
            type="checkbox"
            id="cfgVerified"
            checked={config.verified}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setVerified(e.target.checked)}
          />
          <span>{t.verified}</span>
        </label>
        <label className="switch">
          <input
            type="checkbox"
            id="cfgTrending"
            checked={config.trending}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setTrending(e.target.checked)}
          />
          <span>{t.trending}</span>
        </label>
      </div>
      <div className="row">
        <label>
          <span>{t.customBg}</span>
          <input
            id="cfgBgFile"
            type="file"
            accept="image/*,video/*"
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              const file = e.target.files && e.target.files[0];
              if (file) actions.setCustomBackground(file);
              e.target.value = ''; // allow re-picking the same file
            }}
          />
        </label>
      </div>
      <div className="row">
        <button id="clearBgBtn" className="fullBtn" onClick={() => actions.clearCustomBackground()}>
          {t.clearBg}
        </button>
        <label className="switch inlineSwitch">
          <input
            type="checkbox"
            id="cfgCamera"
            checked={config.cameraBg}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setCameraBg(e.target.checked)}
          />
          <span>{t.camera}</span>
        </label>
      </div>
    </div>
  );
}
