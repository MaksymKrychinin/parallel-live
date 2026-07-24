// Money section: donation goal + currency, balance/leaderboard visibility,
// the manual cash-donation triggers and the flying-gift trigger row.
import { useApp } from '../AppContext';
import { commitOnBlur } from './formControls';
import { GIFT_POOL } from '../../data/constants';

const DONATION_TRIGGER_AMOUNTS = [2, 10, 50, 200];
const ZONE_PRESET_KEYS: ZonePresetKey[] = [
  'dares', 'agree', 'disagree', 'complimentsMe', 'complimentsGirl', 'hype', 'questions',
];

export function MoneySection(): JSX.Element {
  const { config, live, t, actions } = useApp();
  const active = live.activeSection === 'money';

  // Which zone the editor below is pointed at — local UI state, clamped
  // when the grid shrinks from 3x3 to 2x2.
  const [selectedZoneRaw, setSelectedZone] = React.useState<number>(0);
  const zoneCount = config.tapZoneGrid === 9 ? 9 : 4;
  const selectedZone = Math.min(selectedZoneRaw, zoneCount - 1);
  const zone = config.tapZoneSetups[selectedZone] || { mode: 'donation', messages: [] };

  const commitZoneMessages = (raw: string) => {
    const messages = raw.split('\n').map((line) => line.trim()).filter(Boolean);
    actions.setTapZoneMessages(selectedZone, messages);
  };

  return (
    <div className={'panelSection' + (active ? ' active' : '')} data-section="money">
      <div className="row">
        <label>
          <span>{t.donationGoal}</span>
          <input
            id="cfgGoal"
            type="number"
            min="0"
            step="1"
            defaultValue={config.donationGoal}
            key={'goal-' + config.donationGoal}
            {...commitOnBlur(actions.setDonationGoal)}
          />
        </label>
        <label>
          <span>{t.currency}</span>
          <input
            id="cfgCurrency"
            type="text"
            maxLength={3}
            value={config.currency}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setCurrency(e.target.value)}
          />
        </label>
      </div>
      <div className="row toggles">
        <label className="switch">
          <input
            type="checkbox"
            id="cfgBalanceVisible"
            checked={config.balanceVisible}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setBalanceVisible(e.target.checked)}
          />
          <span>{t.showBalance}</span>
        </label>
        <label className="switch">
          <input
            type="checkbox"
            id="cfgLeaderboard"
            checked={config.leaderboardVisible}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setLeaderboardVisible(e.target.checked)}
          />
          <span>{t.showTopDonors}</span>
        </label>
        <label className="switch">
          <input
            type="checkbox"
            id="cfgShowDonationText"
            checked={config.showDonationText}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setShowDonationText(e.target.checked)}
          />
          <span>{t.showDonationText}</span>
        </label>
      </div>
      <div className="row">
        <label>
          <span>{t.followerGoalLabel}</span>
          <input
            id="cfgFollowerGoal"
            type="number"
            min="0"
            step="1"
            defaultValue={config.followerGoal}
            key={'followerGoal-' + config.followerGoal}
            {...commitOnBlur(actions.setFollowerGoal)}
          />
        </label>
      </div>
      <div className="row toggles">
        <label className="switch">
          <input
            type="checkbox"
            id="cfgFollowerGoalVisible"
            checked={config.followerGoalVisible}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setFollowerGoalVisible(e.target.checked)}
          />
          <span>{t.showFollowerGoal}</span>
        </label>
      </div>
      <div className="row triggers">
        {DONATION_TRIGGER_AMOUNTS.map((amount) => (
          <button key={amount} className="trigBtn" data-amt={amount} onClick={() => actions.fireDonation(amount)}>
            +{amount}
          </button>
        ))}
      </div>
      <div className="row triggers giftTriggers">
        <button className="trigBtn" onClick={() => actions.fireGift()} title={t.sendGift}>
          🎁
        </button>
        {GIFT_POOL.map((gift) => (
          <button
            key={gift.key}
            className="trigBtn"
            onClick={() => actions.fireGift(gift.key)}
            title={gift.name}
            aria-label={gift.name}
          >
            {gift.emoji}
          </button>
        ))}
      </div>

      <div className="row toggles">
        <label className="switch">
          <input
            type="checkbox"
            id="cfgTapZones"
            checked={config.tapZonesEnabled}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setTapZonesEnabled(e.target.checked)}
          />
          <span>{t.tapZones}</span>
        </label>
      </div>
      {config.tapZonesEnabled && (
        <React.Fragment>
          <div className="row tabs" id="zoneGridTabs">
            <button
              className={'tab' + (config.tapZoneGrid === 4 ? ' active' : '')}
              onClick={() => actions.setTapZoneGrid(4)}
            >
              {t.grid2x2}
            </button>
            <button
              className={'tab' + (config.tapZoneGrid === 9 ? ' active' : '')}
              onClick={() => actions.setTapZoneGrid(9)}
            >
              {t.grid3x3}
            </button>
          </div>
          <div className="row tabs wrapTabs" id="zonePickerTabs">
            {Array.from({ length: zoneCount }, (_, i) => (
              <button
                key={i}
                className={'tab zoneTab' + (selectedZone === i ? ' active' : '')}
                onClick={() => setSelectedZone(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div className="row tabs" id="zoneModeTabs">
            <button
              className={'tab' + (zone.mode === 'donation' ? ' active' : '')}
              onClick={() => actions.setTapZoneMode(selectedZone, 'donation')}
            >
              {t.zoneModeDonation}
            </button>
            <button
              className={'tab' + (zone.mode === 'comment' ? ' active' : '')}
              onClick={() => actions.setTapZoneMode(selectedZone, 'comment')}
            >
              {t.zoneModeComment}
            </button>
          </div>
          <div className="row">
            <select
              id="zonePresetSelect"
              value=""
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
                const key = e.target.value as ZonePresetKey;
                if (key) actions.applyTapZonePreset(selectedZone, key);
              }}
            >
              <option value="">{t.zonePreset}</option>
              {ZONE_PRESET_KEYS.map((key) => (
                <option key={key} value={key}>{t.zonePresetLabels[key]}</option>
              ))}
            </select>
          </div>
          <div className="row">
            <label>
              <span>{t.zoneLabel.replace('{n}', String(selectedZone + 1))}</span>
              <textarea
                id="cfgZoneMessages"
                key={selectedZone + '-' + zone.mode + '-' + zone.messages.join('\n')}
                defaultValue={zone.messages.join('\n')}
                onBlur={(e: React.FocusEvent<HTMLTextAreaElement>) => commitZoneMessages(e.target.value)}
              />
            </label>
          </div>
          <div className="row">
            <span className="fieldLabel">{t.tapZoneHint}</span>
          </div>
        </React.Fragment>
      )}
    </div>
  );
}
