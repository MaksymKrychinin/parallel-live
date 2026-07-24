// Count-up animation for the on-screen balance: eases live.displayedBalance
// toward a target over ~700ms via requestAnimationFrame. A token invalidates
// any in-flight animation when a new one starts (or on reset/dispose).
const DURATION_MS = 700;

export class BalanceAnimator implements IBalanceAnimator {
  private token = 0;

  constructor(private store: IAppStore) {}

  animateTo(target: number): void {
    const token = ++this.token;
    const from = this.store.get().live.displayedBalance;
    const start = performance.now();

    const step = (now: number) => {
      if (token !== this.token) return; // superseded or cancelled
      const progress = Math.min(1, (now - start) / DURATION_MS);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      this.store.patchLive({ displayedBalance: from + (target - from) * eased });
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  cancel(): void {
    this.token++;
  }
}
