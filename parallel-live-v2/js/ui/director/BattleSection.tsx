// Battle section: PK-mode toggle, opponent name/avatar, round length, the
// live series score, and manual opponent-donation triggers for steering the
// meter mid-recording.
import { useApp } from '../AppContext';
import { clock } from '../../core/format';

const ROUND_LENGTHS = [60, 180, 300];

export function BattleSection(): JSX.Element {
  const { config, live, t, actions } = useApp();
  const active = live.activeSection === 'battle';

  return (
    <div className={'panelSection' + (active ? ' active' : '')} data-section="battle">
      <div className="row toggles">
        <label className="switch">
          <input
            type="checkbox"
            id="cfgBattle"
            checked={config.battleMode}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setBattleMode(e.target.checked)}
          />
          <span>{t.battleMode}</span>
        </label>
      </div>
      <div className="row">
        <label>
          <span>{t.opponentName}</span>
          <input
            id="cfgOpponentName"
            type="text"
            maxLength={20}
            value={config.opponentName}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setOpponentName(e.target.value)}
          />
        </label>
      </div>
      <div className="row">
        <label>
          <span>{t.opponentAvatarImage}</span>
          <input
            id="cfgOpponentAvatarFile"
            type="file"
            accept="image/*"
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
              const file = e.target.files && e.target.files[0];
              if (file) actions.setOpponentAvatarImage(file);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      {config.opponentAvatarImage && (
        <div className="row">
          <button id="clearOpponentAvatarBtn" className="fullBtn" onClick={() => actions.clearOpponentAvatarImage()}>
            {t.clearOpponentAvatarImage}
          </button>
        </div>
      )}
      <div className="row">
        <span className="fieldLabel">{t.roundLength}</span>
      </div>
      <div className="row tabs" id="roundLengthTabs">
        {ROUND_LENGTHS.map((seconds) => (
          <button
            key={seconds}
            className={'tab' + (config.battleRoundSeconds === seconds ? ' active' : '')}
            onClick={() => actions.setBattleRoundSeconds(seconds)}
          >
            {clock(seconds)}
          </button>
        ))}
      </div>
      {config.battleMode && (
        <div className="row">
          <span className="fieldLabel">
            {t.seriesScore}: {live.battleWins}–{live.battleLosses}
          </span>
        </div>
      )}
      <div className="row triggers">
        <button className="trigBtn" data-oppamt="10" onClick={() => actions.fireOpponentDonation(10)}>
          {t.oppTrig10}
        </button>
        <button className="trigBtn" data-oppamt="50" onClick={() => actions.fireOpponentDonation(50)}>
          {t.oppTrig50}
        </button>
      </div>
    </div>
  );
}
