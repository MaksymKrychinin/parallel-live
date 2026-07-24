// Bottom-of-screen chrome, arranged like the real apps: one composer row —
// inert input pill plus inline gift / share / heart actions (Instagram
// places these beside the composer, not in a vertical rail) — and, on the
// Instagram skin, the "Buy a badge to support {name}" row above it, whose
// Buy button actually fires a donation.
import { compact } from '../../core/format';
import { useApp, useBumpCount } from '../AppContext';

// Instagram/TikTok's tap-to-like heart, as a real outlined SVG instead of
// the "♡" text glyph — matches the same "clean icon, not a font
// character" treatment as the verified seal and the eye/thumbs-up icons.
function HeartIcon(): JSX.Element {
  return (
    <svg className="heartGlyph" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        d="M12 20.5S3 14.9 3 8.9C3 5.9 5.4 3.5 8.4 3.5c1.8 0 3.4.9 4.4 2.2.9-1.3 2.6-2.2 4.4-2.2 3 0 5.4 2.4 5.4 5.4 0 6-9 11.6-9 11.6z"
      />
    </svg>
  );
}

export function BottomBar(): JSX.Element {
  const { config, live, t, actions } = useApp();
  const heartCountRef = React.useRef<HTMLSpanElement>(null);

  useBumpCount(heartCountRef, live.likeCount);

  return (
    <div id="bottomBar">
      <input
        id="fakeInput"
        type="text"
        placeholder={t.platformPlaceholders[config.platform] || t.placeholder}
        disabled
      />
      <button id="fakeGiftBtn" onClick={() => actions.fireRandomDonation()}>
        🎁
      </button>
      <button id="shareRailBtn" className="barBtn" onClick={() => actions.shareStream()}>
        <span className="shareGlyph" aria-hidden="true">➤</span>
      </button>
      <button id="heartBtn" className="barBtn" onClick={() => actions.tapHeart()}>
        <HeartIcon />
        <span id="heartCount" ref={heartCountRef}>{compact(live.likeCount)}</span>
      </button>
    </div>
  );
}

/** Instagram's badge-support row; the Buy button is a live donation trigger. */
export function SupportRow(): JSX.Element | null {
  const { config, t, actions } = useApp();
  if (config.platform !== 'instagram') return null;
  return (
    <div id="supportRow">
      <span id="supportText">
        {t.supportRow.replace('{name}', config.streamerName || 'yourname')}
      </span>
      <button id="supportBuyBtn" onClick={() => actions.fireRandomDonation()}>
        {t.supportBuy}
      </button>
    </div>
  );
}
