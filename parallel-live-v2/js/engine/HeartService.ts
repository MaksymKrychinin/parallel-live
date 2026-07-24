// A heart tap (heart button or double-tap on the background): spawns one
// floating heart that drifts up and fades, and bumps the like count by 1-3 —
// hearts and likes share the same displayed stat, matching the
// heart-icon-plus-count pattern of real live apps.
import { HEART_EMOJIS, HEART_LIFETIME_MS } from '../data/constants';

export class HeartService implements IHeartService {
  constructor(
    private store: IAppStore,
    private scheduler: IScheduler,
    private random: IRandomSource,
    private ids: IIdSequence
  ) {}

  tap(): void {
    const heart: HeartItem = {
      id: this.ids.next(),
      emoji: this.random.pick(HEART_EMOJIS),
      drift: this.random.float(-70, 70),
    };
    this.store.addHeart(heart, this.random.int(1, 3));
    this.scheduler.after(HEART_LIFETIME_MS + 200, () => this.store.removeHeart(heart.id));
  }
}
