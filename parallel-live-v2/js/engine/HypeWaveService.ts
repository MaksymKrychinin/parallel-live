// One-tap staged "big moment": over ~4 seconds the crowd surges — a burst
// of comments, a stream of hearts, a few gifts and a stepped viewer spike.
// Everything reuses the normal services, so a hype wave is indistinguishable
// from an organically busy moment, just compressed.
import { clamp } from '../core/format';

const WAVE_MS = 4000;
const COMMENT_COUNT = 6;
const HEART_COUNT = 9;
const GIFT_COUNT = 3;
const SURGE_STEPS = 4;

export class HypeWaveService implements IHypeWaveService {
  private store: IAppStore;
  private scheduler: IScheduler;
  private random: IRandomSource;
  private comments: ICommentFactory;
  private hearts: IHeartService;
  private gifts: IGiftService;

  constructor(deps: {
    store: IAppStore;
    scheduler: IScheduler;
    random: IRandomSource;
    comments: ICommentFactory;
    hearts: IHeartService;
    gifts: IGiftService;
  }) {
    this.store = deps.store;
    this.scheduler = deps.scheduler;
    this.random = deps.random;
    this.comments = deps.comments;
    this.hearts = deps.hearts;
    this.gifts = deps.gifts;
  }

  fire(): void {
    for (let i = 0; i < COMMENT_COUNT; i++) {
      this.scheduler.after(this.random.int(0, WAVE_MS), () =>
        this.store.addComment(this.comments.ambient())
      );
    }
    for (let i = 0; i < HEART_COUNT; i++) {
      this.scheduler.after(this.random.int(0, WAVE_MS), () => this.hearts.tap());
    }
    for (let i = 0; i < GIFT_COUNT; i++) {
      this.scheduler.after(this.random.int(500, WAVE_MS), () => this.gifts.fire());
    }
    // Stepped viewer surge: a few +2-6% bumps reads as a crowd pouring in,
    // where one big jump would read as a glitch.
    for (let step = 0; step < SURGE_STEPS; step++) {
      this.scheduler.after(step * 900, () => {
        const { config, live } = this.store.get();
        const surge = Math.max(2, Math.round(live.viewerCount * this.random.float(0.02, 0.06)));
        this.store.patchLive({
          viewerCount: clamp(live.viewerCount + surge, config.viewerMin, config.viewerMax),
        });
      });
    }
  }
}
