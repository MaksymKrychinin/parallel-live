// Confetti bursts for big donations and goal completions. The engine owns
// 100% of piece lifecycle timing — the ConfettiLayer component is a dumb
// renderer and never starts its own removal timers.
import { CONFETTI_COLORS, CONFETTI_LIFETIME_MS } from '../data/constants';

export class ConfettiService implements IConfettiService {
  constructor(
    private store: IAppStore,
    private scheduler: IScheduler,
    private random: IRandomSource,
    private ids: IIdSequence
  ) {}

  burst(count: number): void {
    const pieces: ConfettiItem[] = [];
    for (let i = 0; i < count; i++) {
      pieces.push({
        id: this.ids.next(),
        x: this.random.float(0, 100),
        color: this.random.pick(CONFETTI_COLORS),
        drift: this.random.float(-120, 120),
        rot: this.random.int(180, 900),
        dur: this.random.float(1.8, 3),
      });
    }
    this.store.addConfetti(pieces);
    pieces.forEach((piece) => {
      this.scheduler.after(CONFETTI_LIFETIME_MS, () => this.store.removeConfetti(piece.id));
    });
  }
}
