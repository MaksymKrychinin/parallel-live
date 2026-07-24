// Mirrors the donation goal's own growth rule for followers: subscribes to
// the store and, whenever live.followerCount crosses config.followerGoal
// upward, bursts confetti and raises the goal ×1.5 (same factor and same
// "never caps, just raises the bar" feel as DonationService). Purely a
// reaction to state the ambient follower simulator already drives — no new
// randomness or timers of its own beyond the confetti burst.
const GOAL_GROWTH_FACTOR = 1.5;
const GOAL_CONFETTI = 30;

export class FollowerGoalWatcher implements IFollowerGoalWatcher {
  private lastFollowerCount: number;

  constructor(private store: IAppStore, private confetti: IConfettiService) {
    this.lastFollowerCount = store.get().live.followerCount;
  }

  start(): void {
    this.store.subscribe(() => this.check());
  }

  private check(): void {
    const { config, live } = this.store.get();
    const crossedUpward = live.followerCount >= config.followerGoal && this.lastFollowerCount < config.followerGoal;
    this.lastFollowerCount = live.followerCount;

    if (crossedUpward && config.followerGoal > 0) {
      this.store.patchConfig({ followerGoal: Math.round(config.followerGoal * GOAL_GROWTH_FACTOR) });
      this.confetti.burst(GOAL_CONFETTI);
    }
  }
}
