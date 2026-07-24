// "Starting soon" countdown: a full-screen overlay counts down from a
// director-chosen number of seconds, then clears itself and fires a hype
// wave — the crowd is "already there" the instant the countdown ends,
// mirroring quickStart's one-tap "ready to show someone" energy but as a
// staged intro instead of an instant jump.
export class CountdownService implements ICountdownService {
  private token = 0;

  constructor(
    private store: IAppStore,
    private scheduler: IScheduler,
    private hypeWave: IHypeWaveService
  ) {}

  start(seconds: number): void {
    const token = ++this.token;
    const total = Math.max(1, Math.round(seconds));
    this.store.patchLive({ countdownSecondsLeft: total });
    this.tick(token, total);
  }

  private tick(token: number, secondsLeft: number): void {
    this.scheduler.after(1000, () => {
      if (token !== this.token) return; // superseded by a new countdown
      const remaining = secondsLeft - 1;
      if (remaining > 0) {
        this.store.patchLive({ countdownSecondsLeft: remaining });
        this.tick(token, remaining);
      } else {
        this.store.patchLive({ countdownSecondsLeft: null });
        this.hypeWave.fire();
      }
    });
  }
}
