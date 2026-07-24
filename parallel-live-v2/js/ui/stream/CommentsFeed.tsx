// The comments feed (bottom-left, growing upward) plus the pinned top-donor
// bar rendered as a sibling ABOVE it — the feed's own mask-image fades its
// top edge, so a pinned row living inside the scroll box would fade along
// with old comments, defeating the point of a highlighted pinned row.
import { money, colorForName, bitsFor } from '../../core/format';
import { INSTAGRAM_BADGE_HEARTS } from '../../data/constants';
import { useApp } from '../AppContext';

function classesForComment(item: CommentItem): string {
  const classes = ['comment', 'comment-enter'];
  if (item.kind === 'donation') {
    classes.push('donation');
    if (item.tier) classes.push(item.tier);
  } else if (item.kind === 'raid') {
    classes.push('raid');
  } else if (item.kind === 'hostReply') {
    classes.push('hostReply');
  }
  return classes.join(' ');
}

/**
 * How a donation reads inline in the chat feed, per platform — Instagram
 * shows a badge purchase (no amount, hearts scale with tier, matching the
 * real app's copy), Twitch phrases it as a Bits cheer, everything else
 * (TikTok, and the fallback) keeps the default composed sentence from
 * DonationService. YouTube donations skip this row entirely — they render
 * as a Super Chat card instead (see SuperChatCard below).
 */
function donationLine(item: CommentItem, platform: Platform): React.ReactNode {
  if (platform === 'instagram') {
    const hearts = (item.tier && INSTAGRAM_BADGE_HEARTS[item.tier]) || '💕';
    return <React.Fragment>bought a badge {hearts}</React.Fragment>;
  }
  if (platform === 'twitch') {
    const bits = bitsFor(item.amount ?? 0);
    return (
      <React.Fragment>
        cheered <span className="bitsAmt">{bits.toLocaleString()} Bits</span>
        {item.message ? ' — ' + item.message : ''}
      </React.Fragment>
    );
  }
  return item.text;
}

/** YouTube Super Chat card: a distinct full-width block, not an inline row. */
function SuperChatCard(props: { item: CommentItem; currency: string }): JSX.Element {
  const { item, currency } = props;
  const color = colorForName(item.name);
  return (
    <div className={'comment comment-enter superChatCard ' + (item.tier || 'tier-small')}>
      <span className="commentAvatar" style={{ '--user-color': color } as React.CSSProperties}>
        {(item.name.charAt(0) || '?').toUpperCase()}
      </span>
      <span className="superChatBody">
        <span className="superChatHeader">
          <span className="name">{item.name}</span>
          <span className="superChatAmt">{money(currency, item.amount ?? 0, 0)}</span>
        </span>
        {item.message && <span className="text">{item.message}</span>}
      </span>
    </div>
  );
}

export function CommentsFeed(): JSX.Element {
  const { config, live, derived } = useApp();
  const feedRef = React.useRef<HTMLDivElement>(null);
  const topDonor = derived.leaderboardTop5[0];

  // Keep the newest comment in view as rows arrive.
  React.useEffect(() => {
    const el = feedRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [live.comments.length]);

  return (
    <React.Fragment>
      {topDonor && (
        <div id="pinnedDonorBar" className="pinnedDonorBar">
          <span className="pinnedDonorIcon" aria-hidden="true">👑</span>
          <span className="pinnedDonorName">{topDonor.name}</span>
          <span className="pinnedDonorTotal">{money(config.currency, topDonor.total, 0)}</span>
        </div>
      )}
      <div id="commentsFeed" ref={feedRef}>
        {live.comments.map((item) => {
          if (item.kind === 'donation' && config.platform === 'youtube') {
            return <SuperChatCard key={item.id} item={item} currency={config.currency} />;
          }
          const color = colorForName(item.name);
          return (
            <div key={item.id} className={classesForComment(item)}>
              <span className="commentAvatar" style={{ '--user-color': color } as React.CSSProperties}>
                {(item.name.charAt(0) || '?').toUpperCase()}
              </span>
              <span className="commentBody">
                <span className="nameLine">
                  {item.badge && (
                    <span className={'commentBadge ' + item.badge}>
                      {item.badge === 'mod' ? 'MOD' : 'VIP'}
                    </span>
                  )}
                  <span className="name" style={{ '--user-color': color } as React.CSSProperties}>{item.name}</span>
                </span>
                <span className="text">
                  {item.kind === 'donation' ? donationLine(item, config.platform) : item.text}
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </React.Fragment>
  );
}
