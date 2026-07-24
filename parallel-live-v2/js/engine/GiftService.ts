// Flying fan gifts — frequent background flair, visually distinct from both
// cash donation banners and tap-hearts. Rarer tiers fly longer and render
// bigger (CSS handles the looks; tier only picks the flight duration here).
// The engine owns removal timing; GiftsLayer is a dumb renderer.
import { GIFT_POOL, GIFT_FLIGHT_SECONDS } from '../data/constants';

export class GiftService implements IGiftService {
  constructor(
    private store: IAppStore,
    private scheduler: IScheduler,
    private random: IRandomSource,
    private ids: IIdSequence
  ) {}

  fire(giftKey?: string): void {
    const def = (giftKey && GIFT_POOL.find((g) => g.key === giftKey)) || this.random.pick(GIFT_POOL);
    const dur = GIFT_FLIGHT_SECONDS[def.tier] + this.random.float(0, 0.6);

    const gift: GiftItem = {
      id: this.ids.next(),
      emoji: def.emoji,
      name: def.name,
      tier: def.tier,
      x: this.random.float(10, 90),
      drift: this.random.float(-50, 50),
      dur,
    };
    this.store.addGift(gift);
    this.scheduler.after(dur * 1000 + 200, () => this.store.removeGift(gift.id));
  }
}
