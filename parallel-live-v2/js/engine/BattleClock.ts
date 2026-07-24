// Timed PK battle rounds. While battle mode is on, a countdown (length set
// by config.battleRoundSeconds) runs above the meter; at zero the side with
// more money gets a WIN/LOSE flash (confetti on a win) and the series score
// ticks up, then the opponent resets and a new round starts. Turning battle
// mode off clears the round and the series score together — the panel is
// hidden while it's off anyway, so the reset is never seen mid-glance.
const RESULT_FLASH_MS = 4000;
const WIN_CONFETTI = 30;

export class BattleClock implements IBattleClock {
  private scheduler: IScheduler | null = null;

  constructor(private store: IAppStore, private confetti: IConfettiService) {}

  start(scheduler: IScheduler): void {
    this.scheduler = scheduler;
    scheduler.every(1000, () => this.tick());
  }

  private tick(): void {
    const { config, live } = this.store.get();

    if (!config.battleMode) {
      if (live.battleSecondsLeft != null || live.battleResult || live.battleWins !== 0 || live.battleLosses !== 0) {
        this.store.patchLive({ battleSecondsLeft: null, battleResult: null, battleWins: 0, battleLosses: 0 });
      }
      return;
    }
    if (live.battleResult) return; // frozen while the result flash shows
    if (live.battleSecondsLeft == null) {
      this.store.patchLive({ battleSecondsLeft: config.battleRoundSeconds }); // round starts
      return;
    }

    const remaining = live.battleSecondsLeft - 1;
    if (remaining > 0) {
      this.store.patchLive({ battleSecondsLeft: remaining });
    } else {
      this.finishRound();
    }
  }

  private finishRound(): void {
    const { config, live } = this.store.get();
    const won = config.balance >= live.opponentBalance;
    this.store.patchLive({
      battleSecondsLeft: 0,
      battleResult: won ? 'win' : 'lose',
      battleWins: won ? live.battleWins + 1 : live.battleWins,
      battleLosses: won ? live.battleLosses : live.battleLosses + 1,
    });
    if (won) this.confetti.burst(WIN_CONFETTI);

    if (!this.scheduler) return;
    this.scheduler.after(RESULT_FLASH_MS, () => {
      const cfg = this.store.get().config;
      if (!cfg.battleMode) return; // switched off mid-flash
      this.store.patchLive({
        battleResult: null,
        battleSecondsLeft: cfg.battleRoundSeconds,
        opponentBalance: 0, // fresh round, fresh opponent
      });
    });
  }
}
