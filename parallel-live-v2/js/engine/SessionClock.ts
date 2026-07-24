// The "how long have I been live" timer under the streamer name. Ticks once
// a second from engine start; formatting shared with the REC indicator via
// core.format.clock.
import { clock } from '../core/format';

export class SessionClock {
  constructor(private store: IAppStore) {}

  start(scheduler: IScheduler): void {
    const startedAt = Date.now();
    const update = () => {
      const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
      this.store.patchLive({ sessionTimerText: clock(elapsedSeconds) });
    };
    update();
    scheduler.every(1000, update);
  }
}
