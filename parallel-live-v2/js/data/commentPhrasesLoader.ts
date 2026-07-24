// Loads the large EN/RU phrase pack (js/data/commentPhrases.json) and folds
// it into the i18n dicts CommentFactory already reads from — a genuine
// static-asset fetch (same-origin, same as index.html's own <script> tags),
// not a backend call. Fire-and-forget: every consumer reads
// I18N[lang].messages/tonePools fresh at pick time, so mutating those
// arrays in place means new phrases start showing up in ambient comments
// the moment the fetch resolves, with nothing else to wire up. If it's
// offline, blocked, or the JSON is malformed, the smaller built-in pools
// already in i18n.ts keep working exactly as before — this is pure
// enrichment, never a dependency.
//
// Side-effect-only module: imported once, for its effect, from main.tsx.
import { I18N } from './i18n';

type PhrasePack = {
  messages?: string[];
  tonePools?: Partial<Record<Exclude<AudienceTone, 'combined'>, string[]>>;
};
type PhrasePackFile = Partial<Record<Language, PhrasePack>>;

fetch('js/data/commentPhrases.json')
  .then((res) => (res.ok ? res.json() : null))
  .then((file: PhrasePackFile | null) => {
    if (!file) return;
    (Object.keys(file) as Language[]).forEach((lang) => {
      const pack = file[lang];
      const dict = I18N[lang];
      if (!pack || !dict) return;

      if (pack.messages && pack.messages.length) {
        dict.messages = dict.messages.concat(pack.messages);
      }
      if (pack.tonePools) {
        (Object.keys(pack.tonePools) as Array<Exclude<AudienceTone, 'combined'>>).forEach((tone) => {
          const extra = pack.tonePools![tone];
          if (extra && extra.length) {
            dict.tonePools[tone] = dict.tonePools[tone].concat(extra);
          }
        });
      }
    });
  })
  .catch(() => {
    // Offline, blocked, or malformed — nothing to recover, the built-in
    // pools already cover every tone.
  });
