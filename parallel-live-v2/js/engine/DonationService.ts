// The "big moment" of the show: a cash donation. One fire() call produces
// the full choreography —
//   1. a tiered banner in the donation layer (leaves after a tier-scaled
//      delay, removed after its exit animation),
//   2. a pinned donor row in the comments feed (~65% get a playful dare),
//   3. balance/goal bookkeeping (goal grows ×1.5 when reached, never caps),
//   4. the count-up balance animation,
//   5. confetti for large tiers and goal completions,
//   6. chime + haptics,
//   7. a delayed host "thank you" reply.
import { tierFor, money } from '../core/format';
import { DONATION_ICON, DONATION_BANNER_MS, INTENSITY_PRESETS, BANNER_EXIT_MS } from '../data/constants';
import { dictFor } from '../data/i18n';

const DARE_PROBABILITY = 0.65;
const HOST_REPLY_DELAY_MS: [number, number] = [700, 1800];
const GOAL_GROWTH_FACTOR = 1.5;
const GOAL_CONFETTI = 50;
const LARGE_TIER_CONFETTI = 24;

export class DonationService implements IDonationService {
  private store: IAppStore;
  private scheduler: IScheduler;
  private random: IRandomSource;
  private ids: IIdSequence;
  private comments: ICommentFactory;
  private confetti: IConfettiService;
  private feedback: ISensoryFeedback;
  private balanceAnimator: IBalanceAnimator;

  constructor(deps: {
    store: IAppStore;
    scheduler: IScheduler;
    random: IRandomSource;
    ids: IIdSequence;
    comments: ICommentFactory;
    confetti: IConfettiService;
    feedback: ISensoryFeedback;
    balanceAnimator: IBalanceAnimator;
  }) {
    this.store = deps.store;
    this.scheduler = deps.scheduler;
    this.random = deps.random;
    this.ids = deps.ids;
    this.comments = deps.comments;
    this.confetti = deps.confetti;
    this.feedback = deps.feedback;
    this.balanceAnimator = deps.balanceAnimator;
  }

  fire(amount: number, options?: { dare?: string }): void {
    amount = Math.round(amount);
    const { config } = this.store.get();
    const t = dictFor(config.language);
    const tier = tierFor(amount);
    const donorName = this.random.pick(t.names);
    const dare = options && options.dare
      ? ' — ' + options.dare
      : this.random.chance(DARE_PROBABILITY) ? ' — ' + this.random.pick(t.donateActions) : '';

    const newBalance = config.balance + amount;
    const newRaised = config.raisedTowardGoal + amount;
    const goalReached = newRaised >= config.donationGoal;
    const newGoal = goalReached ? Math.round(config.donationGoal * GOAL_GROWTH_FACTOR) : config.donationGoal;

    const dareText = dare ? dare.slice(' — '.length) : '';
    const banner: BannerItem = { id: this.ids.next(), kind: 'donation', name: donorName, amount, tier, leaving: false };
    if (dareText) banner.message = dareText;
    // `text` stays the default composed sentence (used verbatim by any
    // platform without bespoke phrasing); `amount`/`message` are handed
    // over structured so platform-specific rendering (badge/bits/gift/
    // Super Chat) doesn't have to parse it back out of English prose.
    const comment: CommentItem = {
      id: this.ids.next(),
      kind: 'donation',
      name: donorName,
      text: DONATION_ICON + ' sent ' + money(config.currency, amount, 0) + dare,
      tier,
      amount,
    };
    if (dareText) comment.message = dareText;

    this.store.applyDonation({ comment, banner, donorName, amount, newBalance, newRaised, newGoal });
    this.retireBanner(banner.id, DONATION_BANNER_MS[tier]);
    this.scheduleHostReply();
    this.balanceAnimator.animateTo(newBalance);

    if (goalReached) this.confetti.burst(GOAL_CONFETTI);
    else if (tier === 'tier-large') this.confetti.burst(LARGE_TIER_CONFETTI);

    this.feedback.celebrate(tier);
  }

  /** Random amount from the current intensity's donation range. */
  fireRandom(): void {
    const preset = INTENSITY_PRESETS[this.store.get().config.intensity];
    this.fire(this.random.int(preset.donationAmt[0], preset.donationAmt[1]));
  }

  /** Battle mode: money for the other side. No fanfare, just the meter. */
  fireOpponent(amount: number): void {
    const { live } = this.store.get();
    this.store.patchLive({ opponentBalance: live.opponentBalance + Math.round(amount) });
  }

  /** Flip the banner to its exit animation, then drop it. */
  private retireBanner(id: string, visibleMs: number): void {
    this.scheduler.after(visibleMs, () => this.store.markBannerLeaving(id));
    this.scheduler.after(visibleMs + BANNER_EXIT_MS, () => this.store.removeBanner(id));
  }

  private scheduleHostReply(): void {
    this.scheduler.after(this.random.int(HOST_REPLY_DELAY_MS[0], HOST_REPLY_DELAY_MS[1]), () => {
      // The factory re-reads config at fire time, so a language or name
      // change between donation and reply is reflected.
      this.store.addComment(this.comments.hostReply());
    });
  }
}
