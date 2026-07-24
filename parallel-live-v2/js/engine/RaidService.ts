// A raid: another streamer "sends" their viewers over. Bumps the live
// viewer count (allowed to briefly exceed the configured max — that's the
// drama), posts a pinned comment row and shows a banner.
import { INTENSITY_PRESETS, RAID_BANNER_MS, BANNER_EXIT_MS } from '../data/constants';
import { dictFor } from '../data/i18n';

export class RaidService implements IRaidService {
  constructor(
    private store: IAppStore,
    private scheduler: IScheduler,
    private random: IRandomSource,
    private ids: IIdSequence
  ) {}

  fire(): void {
    const { config } = this.store.get();
    const preset = INTENSITY_PRESETS[config.intensity];
    const t = dictFor(config.language);

    const raiderName = this.random.pick(t.names);
    const size = this.random.int(preset.raidSize[0], preset.raidSize[1]);

    const banner: BannerItem = {
      id: this.ids.next(),
      kind: 'raid',
      text: '🎉 ' + raiderName + ' ' + this.random.pick(t.raidMessages) + ' ' + size + ' ' + t.viewersWord,
      leaving: false,
    };
    const comment: CommentItem = {
      id: this.ids.next(),
      kind: 'raid',
      name: raiderName,
      text: '🎉 ' + t.raidedInWith + ' ' + size + ' ' + t.viewersWord,
    };

    this.store.applyRaid({ comment, banner, sizeBoost: size });
    this.scheduler.after(RAID_BANNER_MS, () => this.store.markBannerLeaving(banner.id));
    this.scheduler.after(RAID_BANNER_MS + BANNER_EXIT_MS, () => this.store.removeBanner(banner.id));
  }
}
