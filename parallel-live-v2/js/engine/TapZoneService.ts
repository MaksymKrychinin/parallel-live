// Invisible tap zones: while enabled, the on-stream background becomes a
// hidden 2x2 or 3x3 director keypad. A tap on a zone fires that zone's
// configured output — a donation carrying one of its scripted "dare" lines,
// or a viewer comment picked from its list (Agree / Compliments / ...).
// A short cooldown swallows accidental double-taps.
import { INTENSITY_PRESETS } from '../data/constants';

const TAP_COOLDOWN_MS = 350;

export class TapZoneService implements ITapZoneService {
  private lastFiredAt = 0;

  constructor(
    private store: IAppStore,
    private random: IRandomSource,
    private donations: IDonationService,
    private comments: ICommentFactory
  ) {}

  fire(zoneIndex: number): void {
    const { config } = this.store.get();
    if (!config.tapZonesEnabled) return;

    const now = Date.now();
    if (now - this.lastFiredAt < TAP_COOLDOWN_MS) return;
    this.lastFiredAt = now;

    const zone = config.tapZoneSetups[zoneIndex];
    const messages = zone ? zone.messages.filter((m) => m.trim()) : [];
    const message = messages.length ? this.random.pick(messages) : null;

    if (zone && zone.mode === 'comment') {
      if (message) this.store.addComment(this.comments.custom(undefined, message));
      return;
    }

    // Donation zone: random amount from the current intensity, with the
    // zone's line pinned as the dare (or the usual random dare if the
    // zone has no lines).
    const range = INTENSITY_PRESETS[config.intensity].donationAmt;
    const amount = this.random.int(range[0], range[1]);
    this.donations.fire(amount, message ? { dare: message } : undefined);
  }
}
