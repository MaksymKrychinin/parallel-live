// One owner for all timers. Every service schedules through this class, so
// disposing the engine cancels every pending callback in one place — no
// scheduled tick can ever fire against a torn-down app.

export class Scheduler implements IScheduler {
  private disposed = false;
  private timeoutIds = new Set<number>();
  private intervalIds = new Set<number>();

  after(delayMs: number, callback: () => void): void {
    if (this.disposed) return;
    const id = window.setTimeout(() => {
      this.timeoutIds.delete(id);
      if (!this.disposed) callback();
    }, delayMs);
    this.timeoutIds.add(id);
  }

  every(intervalMs: number, callback: () => void): void {
    if (this.disposed) return;
    const id = window.setInterval(() => {
      if (!this.disposed) callback();
    }, intervalMs);
    this.intervalIds.add(id);
  }

  /**
   * Self-rescheduling loop with a fresh delay per round. Because
   * nextDelayMs is re-evaluated before every tick, pacing changes (e.g.
   * switching intensity mid-stream) take effect on the very next tick
   * with no timers to tear down and rebuild.
   */
  loop(nextDelayMs: () => number, tick: () => void): void {
    const round = () => {
      if (this.disposed) return;
      this.after(nextDelayMs(), () => {
        tick();
        round();
      });
    };
    round();
  }

  dispose(): void {
    this.disposed = true;
    this.timeoutIds.forEach((id) => window.clearTimeout(id));
    this.intervalIds.forEach((id) => window.clearInterval(id));
    this.timeoutIds.clear();
    this.intervalIds.clear();
  }
}
