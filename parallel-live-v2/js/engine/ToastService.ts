// The three transient toasts, each with its own state field so they can
// never collide: statusToast (camera/mic/recording/share diagnostics),
// followToast (new-follower burst) and joinToast ("someone joined" flavor).
// A token per channel makes sure an old auto-clear can't wipe a newer toast.
const FOLLOW_TOAST_MS = 3000;
const JOIN_TOAST_MS = 3000;

export class ToastService implements IToastService {
  private tokens = { status: 0, follow: 0, join: 0 };

  constructor(private store: IAppStore, private scheduler: IScheduler) {}

  showStatus(message: string, autoClearMs?: number): void {
    const token = ++this.tokens.status;
    this.store.patchLive({ statusToast: message });
    if (autoClearMs != null) {
      this.scheduler.after(autoClearMs, () => {
        if (token === this.tokens.status) this.store.patchLive({ statusToast: null });
      });
    }
  }

  showFollow(message: string): void {
    const token = ++this.tokens.follow;
    this.store.patchLive({ followToast: message });
    this.scheduler.after(FOLLOW_TOAST_MS, () => {
      if (token === this.tokens.follow) this.store.patchLive({ followToast: null });
    });
  }

  showJoin(message: string): void {
    const token = ++this.tokens.join;
    this.store.patchLive({ joinToast: message });
    this.scheduler.after(JOIN_TOAST_MS, () => {
      if (token === this.tokens.join) this.store.patchLive({ joinToast: null });
    });
  }
}
