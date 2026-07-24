// Share button: Web Share API when available (a generic, harmless payload —
// nothing leaves the device beyond what the user's own share sheet does),
// otherwise clipboard-copy of the URL with a confirming toast.
import { dictFor } from '../data/i18n';

const TOAST_MS = 2500;

export class ShareService implements IShareService {
  constructor(private store: IAppStore, private toasts: IToastService) {}

  share(): void {
    const { config } = this.store.get();
    const payload = {
      title: (config.streamerName || 'yourname') + ' is live!',
      text: 'Come watch the stream!',
      url: location.href,
    };

    if (typeof navigator.share === 'function') {
      // Backing out of the OS share sheet isn't an error — swallow it.
      navigator.share(payload).catch(() => {});
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload.url)
        .then(() => this.toast('shareLinkCopied'))
        .catch(() => this.toast('shareCouldNotCopy'));
      return;
    }

    this.toast('shareCouldNotCopy');
  }

  private toast(key: 'shareLinkCopied' | 'shareCouldNotCopy'): void {
    const t = dictFor(this.store.get().config.language);
    this.toasts.showStatus(t.toasts[key], TOAST_MS);
  }
}
