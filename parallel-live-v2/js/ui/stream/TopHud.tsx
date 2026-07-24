// Everything pinned to the top of the screen: the host chip with LIVE badge
// and session timer, connection indicator, follower/viewer pills, goal bar,
// top-donor leaderboard, balance badge, battle panel and the "staged"
// watermark. All dumb renderers over useApp() — the engine owns every number.
import { compact, money, clock, colorForName } from '../../core/format';
import { useApp, useBumpCount } from '../AppContext';

// Instagram/TikTok/YouTube all use the same plain outlined "eye" glyph
// for a live viewer count — a real SVG instead of the 👁 emoji (which
// renders as a cartoonish eyeball, not a clean icon) reads much closer
// to the real apps. Twitch doesn't use this at all (red presence-dot
// instead — see the platform CSS), so it's hidden there.
function EyeIcon(): JSX.Element {
  return (
    <svg className="eyeIcon" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" focusable="false">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"
      />
      <circle cx="12" cy="12" r="2.6" fill="currentColor" />
    </svg>
  );
}

// YouTube's like button is a filled thumbs-up, distinct from Instagram/
// TikTok's heart — matching that instead of a generic 👍 emoji keeps the
// like chip consistent with the other platform-accurate SVG icons here.
function ThumbsUpIcon(): JSX.Element {
  return (
    <svg className="likeIcon" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M2 10h3v11H2a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm5.6 11h9.7a2 2 0 0 0 1.9-1.4l2.5-7.5A2 2 0 0 0 19.8 9.5H14.9l.8-4.4a1.9 1.9 0 0 0-3.3-1.6L7.6 9.3a2 2 0 0 0-.5 1.3v8.4a2 2 0 0 0 2 2z"
      />
    </svg>
  );
}

// Three stable-colored dots standing in for "some viewers currently
// watching" — TikTok's own top-right avatar cluster. No new engine state:
// colors are derived from the streamer name (stable across renders,
// changes only if the name changes), which is enough for prop flavor.
function ViewerAvatarStack(props: { seed: string }): JSX.Element {
  return (
    <div id="viewerAvatarStack" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span key={i} className="stackDot" style={{ background: colorForName(props.seed + ':' + i) }} />
      ))}
    </div>
  );
}

// Mirrors the real apps' top chrome: identity on the left (avatar, name,
// platform-appropriate follow/subscribe chip), and the LIVE badge +
// viewer pill + close button clustered on the right — Instagram's exact
// arrangement, which TikTok/Twitch/YouTube share closely enough that the
// per-platform differences are pure CSS.
export function LiveOverlay(): JSX.Element {
  const { config, live, t } = useApp();
  const viewerCountRef = React.useRef<HTMLSpanElement>(null);

  useBumpCount(viewerCountRef, live.viewerCount);

  return (
    <div id="liveOverlay">
      <div id="hostChip">
        <span id="avatarEmoji">
          {config.avatarImage
            ? <img className="avatarImg" src={config.avatarImage} alt="" />
            : config.avatarEmoji}
        </span>
        <div id="hostMeta">
          <span className="hostNameRow">
            <span id="hostName">{config.streamerName}</span>
            <span className="nameCaret" aria-hidden="true">▾</span>
            {/* Instagram's scalloped verification seal (Material "verified"
                outline), tinted per platform via currentColor. */}
            <span id="verifiedBadge" hidden={!config.verified} aria-label="verified">
              <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" focusable="false">
                <path
                  fill="currentColor"
                  d="M23 12l-2.44-2.79.34-3.69-3.61-.82L15.4 1.5 12 2.96 8.6 1.5 6.71 4.69 3.1 5.5l.34 3.7L1 12l2.44 2.79-.34 3.7 3.61.82L8.6 22.5l3.4-1.47 3.4 1.46 1.89-3.19 3.61-.82-.34-3.69L23 12z"
                />
                <path
                  fill="#fff"
                  d="M10.09 16.72l-3.8-3.81 1.48-1.48 2.32 2.33 5.85-5.87 1.48 1.48z"
                />
              </svg>
            </span>
            <span id="followChip">
              {config.platform === 'youtube' ? t.subscribeBtn : t.followBtn}
            </span>
          </span>
          <span id="sessionTimer">{live.sessionTimerText}</span>
          {live.isRecording && (
            <span id="recIndicator" className="recIndicator">
              <span className="recDot" aria-hidden="true" /> REC {clock(live.recordingSeconds)}
            </span>
          )}
        </div>
      </div>
      <span id="trendingTag" hidden={!config.trending}>🔥 <span>{t.trendingTag}</span></span>
      <div id="topRightCluster">
        <span id="liveBadge">{t.live}</span>
        <ConnectionIndicator />
        <ViewerAvatarStack seed={config.streamerName} />
        <div id="viewerChip">
          <EyeIcon />
          <span id="viewerCount" ref={viewerCountRef}>{compact(live.viewerCount)}</span>
        </div>
        <div id="likeChip">
          <ThumbsUpIcon />
          <span id="likeChipCount">{compact(live.likeCount)}</span>
        </div>
        <button id="closeBtn" aria-label="close">✕</button>
      </div>
    </div>
  );
}

export function ConnectionIndicator(): JSX.Element {
  const { live, t } = useApp();
  const label = live.connectionQuality === 'good' ? t.connectionGood : t.connectionFair;
  const litBars = live.connectionQuality === 'good' ? 3 : 2;

  return (
    <span className={'connectionIndicator quality-' + live.connectionQuality} title={label} aria-label={label}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={'connectionBar' + (i < litBars ? ' lit' : '')} />
      ))}
    </span>
  );
}

export function GoalBar(): JSX.Element {
  const { config, t, derived } = useApp();
  return (
    <div id="goalBar">
      <div id="goalFill" style={{ width: derived.goalPct + '%' }}></div>
      <span id="goalLabel">
        {t.goalPrefix} {money(config.currency, config.raisedTowardGoal, 0)} / {money(config.currency, config.donationGoal, 0)}
      </span>
    </div>
  );
}

/** A second, slimmer goal bar for the follower count — same growth rule
    as the donation goal (×1.5 on reach), owned by FollowerGoalWatcher. */
export function FollowerGoalBar(): JSX.Element | null {
  const { config, live, t, derived } = useApp();
  if (!config.followerGoalVisible) return null;
  return (
    <div id="followerGoalBar">
      <div id="followerGoalFill" style={{ width: derived.followerGoalPct + '%' }}></div>
      <span id="followerGoalLabel">
        🎯 {t.followerGoalPrefix} {compact(live.followerCount)} / {compact(config.followerGoal)}
      </span>
    </div>
  );
}

export function BattlePanel(): JSX.Element {
  const { config, live, t, derived } = useApp();
  return (
    <div id="battlePanel" hidden={!config.battleMode}>
      <div className="battleSide you">
        <span id="battleYouAvatar">
          {config.avatarImage
            ? <img className="avatarImg" src={config.avatarImage} alt="" />
            : config.avatarEmoji}
        </span>
        <span id="battleYouName">{config.streamerName}</span>
        <span id="battleYouScore">{money(config.currency, config.balance, 0)}</span>
      </div>
      <div id="battleCenter">
        {live.battleSecondsLeft != null && (
          <span id="battleTimer">
            {clock(live.battleSecondsLeft)}
            {(live.battleWins > 0 || live.battleLosses > 0) && (
              <span id="battleSeriesScore"> · {live.battleWins}–{live.battleLosses}</span>
            )}
          </span>
        )}
        <div id="battleMeter">
          <div id="battleMeterFill" style={{ width: derived.battleMeterPct + '%' }}></div>
        </div>
      </div>
      <div className="battleSide opp">
        <span id="battleOppAvatar">
          {config.opponentAvatarImage
            ? <img className="avatarImg" src={config.opponentAvatarImage} alt="" />
            : config.opponentAvatar}
        </span>
        <span id="battleOppName">{config.opponentName}</span>
        <span id="battleOppScore">{money(config.currency, live.opponentBalance, 0)}</span>
      </div>
      {live.battleResult && (
        <div id="battleResult" className={'battleResult ' + live.battleResult}>
          {live.battleResult === 'win' ? t.battleWin : t.battleLose}
        </div>
      )}
    </div>
  );
}

export function LeaderboardPanel(): JSX.Element {
  const { config, t, derived } = useApp();
  return (
    <div id="leaderboardPanel" hidden={!config.leaderboardVisible}>
      <div className="lbTitle">{t.topDonors}</div>
      <ol id="leaderboardList">
        {derived.leaderboardTop5.map((entry) => (
          <li key={entry.name}>
            <span className="name">{entry.name}</span>
            <span className="amt">{money(config.currency, entry.total, 0)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function BalanceBadge(): JSX.Element {
  const { config, live, t } = useApp();
  return (
    <div id="balanceBadge" hidden={!config.balanceVisible}>
      <span className="label">{t.balance}</span>
      <span id="balanceValue">{money(config.currency, live.displayedBalance, 2)}</span>
    </div>
  );
}

export function Watermark(): JSX.Element {
  const { config, t } = useApp();
  return (
    <div id="stagedWatermark" hidden={!config.watermarkVisible}>
      {t.watermarkText}
    </div>
  );
}
