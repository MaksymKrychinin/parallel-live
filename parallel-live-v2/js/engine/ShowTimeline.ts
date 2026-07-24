// Runs a director-scripted sequence of show moments: each step fires at its
// configured atSeconds offset from the moment "Run show" is tapped,
// delegating to the exact same services a manual trigger or the ambient
// simulators would call — a scripted donation looks identical to a real one.
//
// stop() (and a fresh run() call) invalidates a token rather than cancelling
// individual timers — the shared Scheduler has no per-timer cancel, so any
// already-scheduled step from a stopped run simply no-ops when it fires and
// finds the token stale. Same pattern as BalanceAnimator's cancel().
export class ShowTimeline implements IShowTimeline {
  private token = 0;
  private store: IAppStore;
  private scheduler: IScheduler;
  private donations: IDonationService;
  private raids: IRaidService;
  private gifts: IGiftService;
  private hypeWave: IHypeWaveService;
  private comments: ICommentFactory;

  constructor(deps: {
    store: IAppStore;
    scheduler: IScheduler;
    donations: IDonationService;
    raids: IRaidService;
    gifts: IGiftService;
    hypeWave: IHypeWaveService;
    comments: ICommentFactory;
  }) {
    this.store = deps.store;
    this.scheduler = deps.scheduler;
    this.donations = deps.donations;
    this.raids = deps.raids;
    this.gifts = deps.gifts;
    this.hypeWave = deps.hypeWave;
    this.comments = deps.comments;
  }

  run(): void {
    const token = ++this.token;
    const steps = this.store.get().config.showTimeline;
    if (steps.length === 0) return;

    this.store.patchLive({ showRunning: true });
    steps.forEach((step) => {
      this.scheduler.after(Math.max(0, step.atSeconds) * 1000, () => {
        if (token !== this.token) return; // stopped, or a newer run superseded this one
        this.runStep(step);
      });
    });

    const lastAt = Math.max(0, ...steps.map((s) => s.atSeconds));
    this.scheduler.after(lastAt * 1000 + 200, () => {
      if (token === this.token) this.store.patchLive({ showRunning: false });
    });
  }

  stop(): void {
    this.token++;
    this.store.patchLive({ showRunning: false });
  }

  private runStep(step: TimelineStep): void {
    switch (step.action) {
      case 'donation':
        this.donations.fire(step.amount != null && step.amount > 0 ? step.amount : 10);
        break;
      case 'raid':
        this.raids.fire();
        break;
      case 'gift':
        this.gifts.fire();
        break;
      case 'hypeWave':
        this.hypeWave.fire();
        break;
      case 'comment':
        if (step.text && step.text.trim()) {
          this.store.addComment(this.comments.custom(undefined, step.text.trim()));
        }
        break;
    }
  }
}
