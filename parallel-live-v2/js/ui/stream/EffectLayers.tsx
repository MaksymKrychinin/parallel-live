// The floating effect layers: tap-hearts, flying gifts, confetti and
// donation/raid banners. All dumb renderers — the engine owns 100% of item
// lifecycle timing (spawn and removal); no component here ever starts its
// own timer. Animation specifics live in CSS, driven by custom properties.
import { money, bitsFor } from '../../core/format';
import { TIKTOK_DONATION_GIFTS, DONATION_ICON } from '../../data/constants';
import { useApp } from '../AppContext';

export function HeartsLayer(): JSX.Element {
  const { live } = useApp();
  return (
    <div id="heartsLayer">
      {live.hearts.map((heart) => (
        <span
          key={heart.id}
          className="floatingHeart heart-float"
          style={{ '--drift': heart.drift + 'px' } as React.CSSProperties}
        >
          {heart.emoji}
        </span>
      ))}
    </div>
  );
}

export function GiftsLayer(): JSX.Element {
  const { live } = useApp();
  return (
    <div id="giftsLayer">
      {live.gifts.map((gift) => (
        <span
          key={gift.id}
          className={'flyingGift gift-fly gift-' + gift.tier}
          style={{ '--x': gift.x + '%', '--drift': gift.drift + 'px', '--dur': gift.dur + 's' } as React.CSSProperties}
        >
          <span className="giftEmoji">{gift.emoji}</span>
          <span className="giftName">{gift.name}</span>
        </span>
      ))}
    </div>
  );
}

export function ConfettiLayer(): JSX.Element {
  const { live } = useApp();
  return (
    <div id="confettiLayer">
      {live.confetti.map((piece) => (
        <span
          key={piece.id}
          className="confettiPiece"
          style={{
            '--x': piece.x + '%',
            '--c': piece.color,
            '--drift': piece.drift + 'px',
            '--rot': piece.rot + 'deg',
            '--dur': piece.dur + 's',
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

/**
 * A cash-donation banner, reskinned per platform so the "big moment"
 * matches how that app actually presents money: Instagram's badge-heart
 * callout, Twitch's Bits cheer, TikTok's named gift, and the default cash
 * pill for YouTube (which doubles as a Super Chat flash — the persistent
 * card lives in the chat feed itself, see CommentsFeed.tsx).
 */
function DonationBanner(props: { banner: BannerItem; config: Config }): JSX.Element {
  const { banner, config } = props;
  const tier = banner.tier || 'tier-small';
  const base = 'donationBanner donation-banner-enter ' + tier + (banner.leaving ? ' leaving' : '');
  const dareNode = config.showDonationText && banner.message
    ? <span className="bannerMsg">«{banner.message}»</span>
    : null;

  if (config.platform === 'twitch') {
    return (
      <div className={base + ' platform-twitch'}>
        <span className="icon">💜</span>
        <span className="name">{banner.name}</span>
        <span className="amt">cheered {bitsFor(banner.amount ?? 0).toLocaleString()} Bits</span>
        {dareNode}
      </div>
    );
  }
  if (config.platform === 'tiktok') {
    const gift = TIKTOK_DONATION_GIFTS[tier];
    return (
      <div className={base + ' platform-tiktok'}>
        <span className="icon">{gift.emoji}</span>
        <span className="name">{banner.name}</span>
        <span className="amt">sent {gift.label}</span>
        {dareNode}
      </div>
    );
  }
  if (config.platform === 'instagram') {
    return (
      <div className={base + ' platform-instagram'}>
        <span className="icon">❤️</span>
        <span className="name">{banner.name}</span>
        <span className="amt">bought a badge</span>
        {dareNode}
      </div>
    );
  }
  return (
    <div className={base}>
      <span className="icon">{DONATION_ICON}</span>
      <span className="name">{banner.name}</span>
      <span className="amt">{money(config.currency, banner.amount ?? 0, 0)}</span>
      {dareNode}
    </div>
  );
}

export function DonationLayer(): JSX.Element {
  const { config, live } = useApp();
  return (
    <div id="donationLayer">
      {live.donationBanners.map((banner) =>
        banner.kind === 'raid' || banner.kind === 'milestone' ? (
          <div
            key={banner.id}
            className={
              'donationBanner donation-banner-enter ' +
              (banner.kind === 'raid' ? 'raidBanner' : 'milestoneBanner') +
              (banner.leaving ? ' leaving' : '')
            }
          >
            {banner.text}
          </div>
        ) : (
          <DonationBanner key={banner.id} banner={banner} config={config} />
        )
      )}
    </div>
  );
}
