// The one place chat comments are built. Every producer — the ambient
// comment tick, the mic reaction burst, donation host replies, the director
// panel's manual and scripted sends — goes through here, so ids, random
// name/message pools and MOD/VIP badge rolls are never duplicated.
import { dictFor } from '../data/i18n';

// A small minority of ambient commenters carry a badge — enough to be
// noticed, rare enough to stay believable.
const MOD_CHANCE = 0.05;
const VIP_CHANCE = 0.08;

export class CommentFactory implements ICommentFactory {
  constructor(
    private store: IAppStore,
    private random: IRandomSource,
    private ids: IIdSequence
  ) {}

  ambient(): CommentItem {
    const t = this.dict();
    const item: CommentItem = {
      id: this.ids.next(),
      kind: 'comment',
      name: this.pickAmbientName(t),
      text: this.random.pick(this.messagePool(t)),
    };
    const badge = this.rollBadge();
    if (badge) item.badge = badge;
    return item;
  }

  /** Built-in name pool, mixed 50/50 with the director's custom names when any are set. */
  private pickAmbientName(t: LanguageDict): string {
    const customNames = this.store.get().config.customNames;
    if (customNames.length > 0 && this.random.chance(0.5)) return this.random.pick(customNames);
    return this.random.pick(t.names);
  }

  /** Ambient message pool for the configured audience tone. */
  private messagePool(t: LanguageDict): string[] {
    const tone = this.store.get().config.audienceTone;
    if (tone === 'combined') {
      // The generic base plus a taste of every mood — haters included,
      // in believable minority proportion.
      return t.messages.concat(
        t.tonePools.hype, t.tonePools.happy, t.tonePools.flirty,
        t.tonePools.funny, t.tonePools.curious, t.tonePools.hater
      );
    }
    return t.tonePools[tone] || t.messages;
  }

  /** Director-scripted viewer comment; falls back to a pool name if none given. */
  custom(name: string | undefined, text: string): CommentItem {
    const trimmedName = name && name.trim();
    return {
      id: this.ids.next(),
      kind: 'comment',
      name: trimmedName || this.random.pick(this.dict().names),
      text,
    };
  }

  hostReply(text?: string): CommentItem {
    const { config } = this.store.get();
    return {
      id: this.ids.next(),
      kind: 'hostReply',
      name: config.streamerName || 'yourname',
      text: text || this.random.pick(this.dict().hostReplies),
    };
  }

  private rollBadge(): CommentBadge | null {
    if (this.random.chance(MOD_CHANCE)) return 'mod';
    if (this.random.chance(VIP_CHANCE)) return 'vip';
    return null;
  }

  private dict(): LanguageDict {
    return dictFor(this.store.get().config.language);
  }
}
