// Audience section: viewer/like base numbers, the viewer random-walk bounds,
// the chill/hype/viral intensity picker and the manual comment trigger.
import { useApp } from '../AppContext';
import { commitOnBlur } from './formControls';

const INTENSITIES: Intensity[] = ['chill', 'hype', 'viral'];
const TONES: AudienceTone[] = ['combined', 'hype', 'happy', 'flirty', 'funny', 'curious', 'hater'];

export function AudienceSection(): JSX.Element {
  const { config, live, t, actions } = useApp();
  const active = live.activeSection === 'audience';

  // Scripted-comment composer state is purely local UI: the name sticks
  // around for repeat sends, the message clears after each send.
  const [customName, setCustomName] = React.useState<string>('');
  const [customMessage, setCustomMessage] = React.useState<string>('');

  const sendAsViewer = () => {
    if (!customMessage.trim()) return;
    actions.postCustomComment(customName || undefined, customMessage);
    setCustomMessage('');
  };
  const sendAsHost = () => {
    if (!customMessage.trim()) return;
    actions.postHostComment(customMessage);
    setCustomMessage('');
  };

  const commitCustomNames = (raw: string) => {
    actions.setCustomNames(raw.split('\n').map((line) => line.trim()).filter(Boolean));
  };

  return (
    <div className={'panelSection' + (active ? ' active' : '')} data-section="audience">
      <div className="row">
        <label>
          <span>{t.viewerCount}</span>
          <input
            id="cfgViewers"
            type="number"
            min="0"
            step="1"
            defaultValue={config.viewerBase}
            key={'viewers-' + config.viewerBase}
            {...commitOnBlur(actions.setViewerBase)}
          />
        </label>
        <label>
          <span>{t.likeCount}</span>
          <input
            id="cfgLikes"
            type="number"
            min="0"
            step="1"
            defaultValue={config.likeBase}
            key={'likes-' + config.likeBase}
            {...commitOnBlur(actions.setLikeBase)}
          />
        </label>
      </div>
      <div className="row">
        <label>
          <span>{t.viewersFrom}</span>
          <input
            id="cfgViewersMin"
            type="number"
            min="0"
            step="1"
            defaultValue={config.viewerMin}
            key={'viewersMin-' + config.viewerMin}
            {...commitOnBlur(actions.setViewerMin)}
          />
        </label>
        <label>
          <span>{t.viewersTo}</span>
          <input
            id="cfgViewersMax"
            type="number"
            min="1"
            step="1"
            defaultValue={config.viewerMax}
            key={'viewersMax-' + config.viewerMax}
            {...commitOnBlur(actions.setViewerMax)}
          />
        </label>
      </div>
      <div className="row tabs" id="intensityTabs">
        {INTENSITIES.map((intensity) => (
          <button
            key={intensity}
            data-i={intensity}
            className={'tab' + (config.intensity === intensity ? ' active' : '')}
            onClick={() => actions.setIntensity(intensity)}
          >
            {t[intensity]}
          </button>
        ))}
      </div>
      <div className="row">
        <span className="fieldLabel">{t.audienceTone}</span>
      </div>
      <div className="row tabs wrapTabs" id="toneTabs">
        {TONES.map((tone) => (
          <button
            key={tone}
            className={'tab' + (config.audienceTone === tone ? ' active' : '')}
            onClick={() => actions.setAudienceTone(tone)}
          >
            {t.toneLabels[tone]}
          </button>
        ))}
      </div>
      <div className="row">
        <button id="sendCommentBtn" className="fullBtn" onClick={() => actions.postComment()}>
          {t.postComment}
        </button>
      </div>
      <div className="row">
        <button id="hypeWaveBtn" className="fullBtn quickStart" onClick={() => actions.fireHypeWave()}>
          {t.hypeWave}
        </button>
      </div>
      <div className="row">
        <label>
          <span>{t.customName}</span>
          <input
            id="cfgCustomName"
            type="text"
            maxLength={20}
            value={customName}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomName(e.target.value)}
          />
        </label>
      </div>
      <div className="row">
        <label>
          <span>{t.customMessage}</span>
          <input
            id="cfgCustomMessage"
            type="text"
            maxLength={80}
            value={customMessage}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomMessage(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === 'Enter') sendAsViewer();
            }}
          />
        </label>
      </div>
      <div className="row triggers">
        <button id="sendAsViewerBtn" className="trigBtn" onClick={sendAsViewer}>
          {t.sendAsViewer}
        </button>
        <button id="sendAsHostBtn" className="trigBtn" onClick={sendAsHost}>
          {t.sendAsHost}
        </button>
      </div>
      <div className="row">
        <label>
          <span>{t.customNamesLabel}</span>
          <textarea
            id="cfgCustomNames"
            key={'customNames-' + config.customNames.join('\n')}
            defaultValue={config.customNames.join('\n')}
            onBlur={(e: React.FocusEvent<HTMLTextAreaElement>) => commitCustomNames(e.target.value)}
          />
        </label>
      </div>
      <div className="row">
        <span className="fieldLabel">{t.customNamesHint}</span>
      </div>
      <div className="row toggles">
        <label className="switch">
          <input
            type="checkbox"
            id="cfgPollEnabled"
            checked={config.pollEnabled}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setPollEnabled(e.target.checked)}
          />
          <span>{t.pollLabel}</span>
        </label>
      </div>
      {config.pollEnabled && (
        <React.Fragment>
          <div className="row">
            <label>
              <span>{t.pollQuestionLabel}</span>
              <input
                id="cfgPollQuestion"
                type="text"
                maxLength={60}
                value={config.pollQuestion}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setPollQuestion(e.target.value)}
              />
            </label>
          </div>
          <div className="row">
            <label>
              <span>{t.pollOptionALabel}</span>
              <input
                id="cfgPollOptionA"
                type="text"
                maxLength={20}
                value={config.pollOptionA}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setPollOptionA(e.target.value)}
              />
            </label>
            <label>
              <span>{t.pollOptionBLabel}</span>
              <input
                id="cfgPollOptionB"
                type="text"
                maxLength={20}
                value={config.pollOptionB}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => actions.setPollOptionB(e.target.value)}
              />
            </label>
          </div>
        </React.Fragment>
      )}
    </div>
  );
}
