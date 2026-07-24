// Two dumb overlays that don't fit any single existing region: the poll
// sticker (a normal flow child of #topChrome, so it stacks safely below the
// battle panel without a hand-guessed offset) and the tap-zone rehearsal
// grid (director-only, shown while the panel is open so the invisible
// zones are visible to set up, then vanishes for the real recording).
import { useApp } from '../AppContext';

/** Drifting two-option vote sticker, IG/TikTok-question-sticker styled. */
export function PollSticker(): JSX.Element | null {
  const { config, derived } = useApp();
  if (!config.pollEnabled) return null;
  return (
    <div id="pollSticker">
      <div id="pollQuestion">{config.pollQuestion}</div>
      <div id="pollBar">
        <div id="pollFillA" style={{ width: derived.pollPctA + '%' }}></div>
      </div>
      <div id="pollOptions">
        <span className="pollOptionA">{config.pollOptionA} {Math.round(derived.pollPctA)}%</span>
        <span className="pollOptionB">{config.pollOptionB} {Math.round(100 - derived.pollPctA)}%</span>
      </div>
    </div>
  );
}

/**
 * Labeled dashed grid over the stream, visible only while the director
 * panel is open AND zones are armed — lets you see what you're setting
 * up without exposing the grid during an actual recording (it disappears
 * the moment the panel closes/clean-capture starts, same as every other
 * director-only affordance).
 */
export function TapZoneRehearsalOverlay(): JSX.Element | null {
  const { config, live } = useApp();
  if (!config.tapZonesEnabled || !live.panelOpen) return null;
  const side = config.tapZoneGrid === 9 ? 3 : 2;
  const zones = config.tapZoneSetups.slice(0, side * side);

  return (
    <div id="tapZoneRehearsal" className={'grid-' + side} aria-hidden="true">
      {zones.map((zone, i) => (
        <div key={i} className="rehearsalCell">
          <span className="rehearsalIndex">{i + 1}</span>
          <span className="rehearsalMode">{zone.mode === 'donation' ? '💸' : '💬'}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * "Starting soon" full-screen countdown, mounted at the App root (above
 * the stream view and the director panel) so nothing underneath can be
 * tapped while it's counting down. CountdownService clears
 * live.countdownSecondsLeft and fires a hype wave the instant it hits
 * zero, so the crowd is "already there" the moment this overlay lifts.
 */
export function CountdownOverlay(): JSX.Element | null {
  const { config, live, t } = useApp();
  if (live.countdownSecondsLeft == null) return null;
  return (
    <div id="countdownOverlay">
      <div id="countdownAvatar">
        {config.avatarImage
          ? <img className="avatarImg" src={config.avatarImage} alt="" />
          : config.avatarEmoji}
      </div>
      <div id="countdownName">{t.startingSoonPrefix.replace('{name}', config.streamerName || 'yourname')}</div>
      <div id="countdownNumber">{live.countdownSecondsLeft}</div>
    </div>
  );
}
