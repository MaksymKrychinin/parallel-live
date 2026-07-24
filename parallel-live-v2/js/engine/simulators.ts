// The ambient life of the stream: everything that happens on its own, with
// no tap from the director. Each behavior is one small simulator class with
// a single job; the engine starts them all uniformly through the
// IAmbientSimulator interface, so adding a new ambient behavior means adding
// a class here and one line to the factory — nothing else changes.
//
// Pacing: every tick re-reads the current intensity preset from the store,
// so switching chill/hype/viral mid-stream takes effect on the very next
// tick. Connection quality and join toasts deliberately ignore intensity —
// they are ambient flavor, not content pacing.
import { clamp } from '../core/format';
import { INTENSITY_PRESETS } from '../data/constants';
import { dictFor } from '../data/i18n';

/** Shared skeleton: a loop whose delay comes from the live config. */
abstract class AmbientSimulator implements IAmbientSimulator {
  constructor(protected store: IAppStore, protected random: IRandomSource) {}

  start(scheduler: IScheduler): void {
    scheduler.loop(() => this.nextDelayMs(), () => this.tick());
  }

  protected preset(): IntensityPreset {
    return INTENSITY_PRESETS[this.store.get().config.intensity];
  }

  protected dict(): LanguageDict {
    return dictFor(this.store.get().config.language);
  }

  protected delayFrom(range: [number, number]): number {
    return this.random.int(range[0], range[1]);
  }

  protected abstract nextDelayMs(): number;
  protected abstract tick(): void;
}

/** Viewer count: an even random walk clamped to [viewerMin, viewerMax]. */
class ViewerDriftSimulator extends AmbientSimulator {
  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().viewerIntervalMs);
  }

  protected tick(): void {
    const { config, live } = this.store.get();
    const volatility = this.preset().volatility;
    const delta = this.random.int(-volatility, volatility);
    this.store.patchLive({
      viewerCount: clamp(live.viewerCount + delta, config.viewerMin, config.viewerMax),
    });
  }
}

/** A steady trickle of generic chat comments from the name/message pools. */
class AutoCommentSimulator extends AmbientSimulator {
  constructor(store: IAppStore, random: IRandomSource, private comments: ICommentFactory) {
    super(store, random);
  }

  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().commentMs);
  }

  protected tick(): void {
    this.store.addComment(this.comments.ambient());
  }
}

/**
 * Ambient floating hearts — real live streams show a constant heart
 * stream from the audience, not just the host's own taps. Reuses
 * HeartService, so ambient hearts also nudge the like count.
 */
class AmbientHeartSimulator extends AmbientSimulator {
  constructor(store: IAppStore, random: IRandomSource, private hearts: IHeartService) {
    super(store, random);
  }

  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().heartMs);
  }

  protected tick(): void {
    this.hearts.tap();
  }
}

/** Scheduled cash donations — delegates the choreography to DonationService. */
class AutoDonationSimulator extends AmbientSimulator {
  constructor(store: IAppStore, random: IRandomSource, private donations: IDonationService) {
    super(store, random);
  }

  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().donationMs);
  }

  protected tick(): void {
    this.donations.fireRandom();
  }
}

/**
 * Followers mostly climb, rarely dip — unlike the viewer count's even
 * walk. A growth "burst" (delta >= 2) also surfaces the new-follower
 * toast naming a fake fan.
 */
class FollowerGrowthSimulator extends AmbientSimulator {
  private static readonly GROWTH_CHANCE = 0.85;
  private static readonly BURST_THRESHOLD = 2;

  constructor(store: IAppStore, random: IRandomSource, private toasts: IToastService) {
    super(store, random);
  }

  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().followerIntervalMs);
  }

  protected tick(): void {
    const delta = this.random.chance(FollowerGrowthSimulator.GROWTH_CHANCE)
      ? this.random.int(0, 3)
      : this.random.int(-2, 0);
    const { live } = this.store.get();
    this.store.patchLive({ followerCount: Math.max(0, live.followerCount + delta) });

    if (delta >= FollowerGrowthSimulator.BURST_THRESHOLD) {
      const t = this.dict();
      this.toasts.showFollow(t.newFollower.replace('{name}', this.random.pick(t.names)));
    }
  }
}

/** Occasional raids — delegates to RaidService. */
class AutoRaidSimulator extends AmbientSimulator {
  constructor(store: IAppStore, random: IRandomSource, private raids: IRaidService) {
    super(store, random);
  }

  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().raidMs);
  }

  protected tick(): void {
    this.raids.fire();
  }
}

/** Likes climb on their own, independent of manual heart taps. */
class LikeGrowthSimulator extends AmbientSimulator {
  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().likeIntervalMs);
  }

  protected tick(): void {
    const step = this.random.int(this.preset().likeStep[0], this.preset().likeStep[1]);
    this.store.patchLive({ likeCount: this.store.get().live.likeCount + step });
  }
}

/** While battle mode is on, the opponent quietly earns too. */
class OpponentDonationSimulator extends AmbientSimulator {
  constructor(store: IAppStore, random: IRandomSource, private donations: IDonationService) {
    super(store, random);
  }

  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().donationMs);
  }

  protected tick(): void {
    if (!this.store.get().config.battleMode) return; // keeps looping, does nothing
    const amt = this.preset().donationAmt;
    this.donations.fireOpponent(this.random.int(amt[0], amt[1]));
  }
}

/** Connection quality flavor: mostly good, occasionally fair. */
class ConnectionQualitySimulator extends AmbientSimulator {
  private static readonly INTERVAL_MS: [number, number] = [8000, 20000];
  private static readonly GOOD_CHANCE = 0.9;

  protected nextDelayMs(): number {
    return this.delayFrom(ConnectionQualitySimulator.INTERVAL_MS);
  }

  protected tick(): void {
    this.store.patchLive({
      connectionQuality: this.random.chance(ConnectionQualitySimulator.GOOD_CHANCE) ? 'good' : 'fair',
    });
  }
}

/** Frequent flying gifts — delegates to GiftService. */
class AutoGiftSimulator extends AmbientSimulator {
  constructor(store: IAppStore, random: IRandomSource, private gifts: IGiftService) {
    super(store, random);
  }

  protected nextDelayMs(): number {
    return this.delayFrom(this.preset().giftMs);
  }

  protected tick(): void {
    this.gifts.fire();
  }
}

/**
 * Drifts the poll sticker's vote counts while config.pollEnabled — a
 * flat cadence independent of intensity (same reasoning as connection
 * quality: this is a UI toy, not content pacing), no-op and still
 * looping while the poll is off so flipping it on resumes instantly.
 */
class PollDriftSimulator extends AmbientSimulator {
  private static readonly INTERVAL_MS: [number, number] = [1000, 2500];

  protected nextDelayMs(): number {
    return this.delayFrom(PollDriftSimulator.INTERVAL_MS);
  }

  protected tick(): void {
    const { config, live } = this.store.get();
    if (!config.pollEnabled) return;
    const bumpA = this.random.chance(0.5) ? this.random.int(1, 6) : 0;
    const bumpB = bumpA === 0 ? this.random.int(1, 6) : 0;
    this.store.patchLive({ pollVotes: [live.pollVotes[0] + bumpA, live.pollVotes[1] + bumpB] });
  }
}

/** "Someone joined" toast on its own slow cadence, never in lockstep with follows. */
class JoinToastSimulator extends AmbientSimulator {
  private static readonly INTERVAL_MS: [number, number] = [15000, 35000];

  constructor(store: IAppStore, random: IRandomSource, private toasts: IToastService) {
    super(store, random);
  }

  protected nextDelayMs(): number {
    return this.delayFrom(JoinToastSimulator.INTERVAL_MS);
  }

  protected tick(): void {
    const t = this.dict();
    this.toasts.showJoin(t.newJoin.replace('{name}', this.random.pick(t.names)));
  }
}

/** The full ambient cast, ready for the engine to start. */
export function createAmbientSimulators(deps: {
  store: IAppStore;
  random: IRandomSource;
  comments: ICommentFactory;
  hearts: IHeartService;
  toasts: IToastService;
  donations: IDonationService;
  raids: IRaidService;
  gifts: IGiftService;
}): IAmbientSimulator[] {
  const { store, random } = deps;
  return [
    new ViewerDriftSimulator(store, random),
    new AutoCommentSimulator(store, random, deps.comments),
    new AmbientHeartSimulator(store, random, deps.hearts),
    new AutoDonationSimulator(store, random, deps.donations),
    new FollowerGrowthSimulator(store, random, deps.toasts),
    new AutoRaidSimulator(store, random, deps.raids),
    new LikeGrowthSimulator(store, random),
    new OpponentDonationSimulator(store, random, deps.donations),
    new ConnectionQualitySimulator(store, random),
    new AutoGiftSimulator(store, random, deps.gifts),
    new JoinToastSimulator(store, random, deps.toasts),
    new PollDriftSimulator(store, random),
  ];
}
