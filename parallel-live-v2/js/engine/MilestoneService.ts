// Milestone celebrations: when the viewer, like or follower count climbs
// past a round threshold (1k, 5k, 10k, ...) a gold banner + confetti mark
// the moment. Only single-step upward crossings celebrate — multi-step
// jumps (quick start, preset loads, manual base edits) are configuration,
// not achievement, and rebase silently. A cooldown keeps viral-pace growth
// from turning into banner spam.
import { compact } from '../core/format';
import { MILESTONE_THRESHOLDS, BANNER_EXIT_MS } from '../data/constants';
import { dictFor } from '../data/i18n';

const CELEBRATION_COOLDOWN_MS = 10000;
const BANNER_MS = 4000;
const CONFETTI_PIECES = 20;

type StatKey = 'statViewers' | 'statLikes' | 'statFollowers';

export class MilestoneService implements IMilestoneService {
  private store: IAppStore;
  private scheduler: IScheduler;
  private ids: IIdSequence;
  private confetti: IConfettiService;
  private levels: Record<StatKey, number> | null = null;
  private lastCelebrationAt = 0;

  constructor(deps: {
    store: IAppStore;
    scheduler: IScheduler;
    ids: IIdSequence;
    confetti: IConfettiService;
  }) {
    this.store = deps.store;
    this.scheduler = deps.scheduler;
    this.ids = deps.ids;
    this.confetti = deps.confetti;
  }

  start(): void {
    const { live } = this.store.get();
    this.levels = {
      statViewers: this.levelOf(live.viewerCount),
      statLikes: this.levelOf(live.likeCount),
      statFollowers: this.levelOf(live.followerCount),
    };
    this.store.subscribe(() => this.check());
  }

  private check(): void {
    if (!this.levels) return;
    const { live } = this.store.get();
    this.checkStat('statViewers', live.viewerCount);
    this.checkStat('statLikes', live.likeCount);
    this.checkStat('statFollowers', live.followerCount);
  }

  private checkStat(stat: StatKey, value: number): void {
    const levels = this.levels as Record<StatKey, number>;
    const previous = levels[stat];
    const current = this.levelOf(value);
    if (current === previous) return;
    // Rebase BEFORE celebrating — celebrate() changes the store, which
    // re-enters check() through the subscription.
    levels[stat] = current;

    const now = Date.now();
    const single = current === previous + 1;
    if (single && now - this.lastCelebrationAt > CELEBRATION_COOLDOWN_MS) {
      this.lastCelebrationAt = now;
      this.celebrate(MILESTONE_THRESHOLDS[current - 1], stat);
    }
  }

  private celebrate(threshold: number, stat: StatKey): void {
    const t = dictFor(this.store.get().config.language);
    const banner: BannerItem = {
      id: this.ids.next(),
      kind: 'milestone',
      text: t.milestone
        .replace('{value}', compact(threshold))
        .replace('{stat}', t[stat]),
      leaving: false,
    };
    this.store.addBanner(banner);
    this.scheduler.after(BANNER_MS, () => this.store.markBannerLeaving(banner.id));
    this.scheduler.after(BANNER_MS + BANNER_EXIT_MS, () => this.store.removeBanner(banner.id));
    this.confetti.burst(CONFETTI_PIECES);
  }

  /** How many thresholds this value has passed. */
  private levelOf(value: number): number {
    return MILESTONE_THRESHOLDS.filter((threshold) => value >= threshold).length;
  }
}
