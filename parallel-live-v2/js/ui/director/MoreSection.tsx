// More section: effect strength, sound/haptics/watermark/mic toggles, the
// show timeline runner, the starting-soon countdown, the day-streak
// readout, named presets, settings export/import and the reset button.
import { useApp } from '../AppContext';
import { commitOnBlur } from './formControls';

const TIMELINE_ACTIONS: TimelineActionKind[] = ['donation', 'raid', 'gift', 'hypeWave', 'comment'];

/** One scripted step's row: time + action + remove, plus its detail field. */
function TimelineStepRow(props: { step: TimelineStep }): JSX.Element {
  const { t, actions } = useApp();
  const { step } = props;

  return (
    <div className="timelineStep">
      <div className="row timelineStepHeader">
        <input
          type="number"
          min="0"
          step="1"
          className="timelineTimeInput"
          defaultValue={step.atSeconds}
          key={'time-' + step.id + '-' + step.atSeconds}
          {...commitOnBlur((v) => actions.updateTimelineStep(step.id, { atSeconds: v }))}
        />
        <select
          value={step.action}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
            actions.updateTimelineStep(step.id, { action: e.target.value as TimelineActionKind })
          }
        >
          {TIMELINE_ACTIONS.map((action) => (
            <option key={action} value={action}>{t.timelineActions[action]}</option>
          ))}
        </select>
        <button
          className="trigBtn danger removeStepBtn"
          onClick={() => actions.removeTimelineStep(step.id)}
          aria-label={t.removeStep}
        >
          ✕
        </button>
      </div>
      {step.action === 'donation' && (
        <div className="row">
          <label>
            <span>{t.timelineAmountLabel}</span>
            <input
              type="number"
              min="1"
              step="1"
              defaultValue={step.amount ?? 20}
              key={'amt-' + step.id + '-' + step.amount}
              {...commitOnBlur((v) => actions.updateTimelineStep(step.id, { amount: v }))}
            />
          </label>
        </div>
      )}
      {step.action === 'comment' && (
        <div className="row">
          <label>
            <span>{t.timelineTextLabel}</span>
            <input
              type="text"
              maxLength={80}
              value={step.text || ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                actions.updateTimelineStep(step.id, { text: e.target.value })
              }
            />
          </label>
        </div>
      )}
    </div>
  );
}

export function MoreSection(): JSX.Element {
  const { config, live, t, actions } = useApp();
  const active = live.activeSection === 'more';
  const streakLabel = t.dayStreak.replace('{n}', String(live.dayStreak));

  // Which saved preset is selected in the <select>, and how many seconds
  // the countdown starts at — both local UI state, neither persisted.
  const [selectedPreset, setSelectedPreset] = React.useState<string>('');
  const [countdownInput, setCountdownInput] = React.useState<number>(5);

  const handleSavePreset = () => {
    const name = window.prompt(t.presetNamePrompt);
    if (name) actions.savePreset(name);
  };

  const handleImport = () => {
    const json = window.prompt(t.importPrompt);
    if (json) actions.importSettings(json);
  };

  const sortedSteps = config.showTimeline.slice().sort((a, b) => a.atSeconds - b.atSeconds);

  return (
    <div className={'panelSection' + (active ? ' active' : '')} data-section="more">
      <div className="row">
        <label>
          <span>{t.effectStrength}</span>
          <input
            id="cfgEffectStrength"
            type="range"
            min="0"
            max="100"
            step="10"
            value={config.effectStrength}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setEffectStrength(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="row toggles">
        <label className="switch">
          <input
            type="checkbox"
            id="cfgSound"
            checked={config.soundOn}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setSoundOn(e.target.checked)}
          />
          <span>{t.sound}</span>
        </label>
        <label className="switch">
          <input
            type="checkbox"
            id="cfgHaptics"
            checked={config.hapticsOn}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setHapticsOn(e.target.checked)}
          />
          <span>{t.haptics}</span>
        </label>
        <label className="switch">
          <input
            type="checkbox"
            id="cfgWatermark"
            checked={config.watermarkVisible}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setWatermarkVisible(e.target.checked)}
          />
          <span>{t.showWatermark}</span>
        </label>
        <label className="switch">
          <input
            type="checkbox"
            id="cfgMicReactive"
            checked={config.micReactive}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setMicReactive(e.target.checked)}
          />
          <span>{t.micReactive}</span>
        </label>
      </div>
      <div className="row">
        <span className="fieldLabel">{t.showTimeline}</span>
      </div>
      {sortedSteps.map((step) => (
        <TimelineStepRow key={step.id} step={step} />
      ))}
      <div className="row triggers">
        <button id="addTimelineStepBtn" className="trigBtn" onClick={() => actions.addTimelineStep()}>
          {t.addStep}
        </button>
      </div>
      <div className="row triggers">
        <button
          id="runShowBtn"
          className="trigBtn"
          disabled={sortedSteps.length === 0 || live.showRunning}
          onClick={() => actions.runShow()}
        >
          {t.runShow}
        </button>
        <button
          id="stopShowBtn"
          className="trigBtn danger"
          disabled={!live.showRunning}
          onClick={() => actions.stopShow()}
        >
          {t.stopShow}
        </button>
      </div>
      <div className="row">
        <label>
          <span>{t.startCountdownLabel}</span>
          <input
            id="cfgCountdownSeconds"
            type="number"
            min="1"
            step="1"
            value={countdownInput}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCountdownInput(Number(e.target.value) || 1)}
          />
        </label>
      </div>
      <div className="row">
        <button
          id="startCountdownBtn"
          className="fullBtn quickStart"
          disabled={live.countdownSecondsLeft != null}
          onClick={() => actions.startCountdown(countdownInput)}
        >
          {t.startCountdownLabel}
        </button>
      </div>
      <div className="row">
        <span id="streakReadout" className="streakReadout">🔥 {streakLabel}</span>
      </div>
      <div className="row">
        <select
          id="presetSelect"
          value={selectedPreset}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedPreset(e.target.value)}
        >
          <option value="">{t.presetsPlaceholder}</option>
          {live.presetNames.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </div>
      <div className="row triggers">
        <button id="presetSaveBtn" className="trigBtn" onClick={handleSavePreset}>
          {t.savePreset}
        </button>
        <button
          id="presetLoadBtn"
          className="trigBtn"
          onClick={() => selectedPreset && actions.loadPreset(selectedPreset)}
        >
          {t.loadPreset}
        </button>
        <button
          id="presetDeleteBtn"
          className="trigBtn danger"
          onClick={() => {
            if (selectedPreset) {
              actions.deletePreset(selectedPreset);
              setSelectedPreset('');
            }
          }}
        >
          {t.deletePreset}
        </button>
      </div>
      <div className="row triggers">
        <button id="exportSettingsBtn" className="trigBtn" onClick={() => actions.exportSettings()}>
          {t.exportSettings}
        </button>
        <button id="importSettingsBtn" className="trigBtn" onClick={handleImport}>
          {t.importSettings}
        </button>
      </div>
      <div className="row">
        <span className="fieldLabel">{t.remoteViewersLabel}</span>
      </div>
      <div className="row">
        <span className="fieldLabel">{t.remoteViewersHint}</span>
      </div>
      {live.remoteSharingStatus === 'off' || live.remoteSharingStatus === 'error' ? (
        <div className="row">
          <button id="startRemoteSharingBtn" className="fullBtn quickStart" onClick={() => actions.startRemoteSharing()}>
            {t.startSharingBtn}
          </button>
        </div>
      ) : (
        <React.Fragment>
          {live.remoteWatchLink && (
            <div className="row">
              <label>
                <span>{t.remoteViewersLabel}</span>
                <input id="remoteWatchLinkField" type="text" readOnly value={live.remoteWatchLink} />
              </label>
            </div>
          )}
          <div className="row triggers">
            <button
              id="copyRemoteWatchLinkBtn"
              className="trigBtn"
              disabled={!live.remoteWatchLink}
              onClick={() => actions.copyRemoteWatchLink()}
            >
              {t.copyWatchLinkBtn}
            </button>
          </div>
          {live.remoteSharingStatus === 'live' && (
            <div className="row">
              <span className="fieldLabel">{t.watchingCount.replace('{n}', String(live.remoteViewerCount))}</span>
            </div>
          )}
          <div className="row">
            <button id="stopRemoteSharingBtn" className="fullBtn danger" onClick={() => actions.stopRemoteSharing()}>
              {t.stopSharingBtn}
            </button>
          </div>
        </React.Fragment>
      )}
      <div className="row">
        <button id="resetBalanceBtn" className="fullBtn danger" onClick={() => actions.resetBalanceAndViewers()}>
          {t.resetBtn}
        </button>
      </div>
    </div>
  );
}
