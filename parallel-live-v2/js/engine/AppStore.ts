// The single state container: { config, live } as one immutable snapshot.
//
// Every transition is a named, synchronous, pure method — no randomness, no
// timers, no browser APIs here. Services roll the dice and talk to the
// browser, then record the outcome through these methods. That split keeps
// each transition trivially predictable and keeps the store the only thing
// that ever replaces the snapshot.
import { clamp } from '../core/format';
import { ObservableStore } from '../core/store';
import { MAX_COMMENT_NODES } from '../data/constants';

export class AppStore extends ObservableStore<AppSnapshot> implements IAppStore {
  constructor(config: Config, dayStreak: number, presetNames: string[]) {
    super({
      config,
      live: {
        viewerCount: config.viewerBase,
        followerCount: config.followerBase,
        likeCount: config.likeBase,
        displayedBalance: config.balance,
        sessionTimerText: '00:00',
        opponentBalance: 0,
        donorTotals: {},
        // Camera (if persisted on) is switched on by the engine after the
        // UI has mounted and the <video> element exists.
        backgroundMode: 'gradient',
        customBgUrl: null,
        panelOpen: false,
        activeSection: 'profile',
        cleanCaptureMode: false,
        statusToast: null,
        followToast: null,
        joinToast: null,
        comments: [],
        donationBanners: [],
        hearts: [],
        confetti: [],
        gifts: [],
        connectionQuality: 'good',
        dayStreak,
        isRecording: false,
        recordingSeconds: 0,
        presetNames,
        battleSecondsLeft: null,
        battleResult: null,
        battleWins: 0,
        battleLosses: 0,
        showRunning: false,
        pollVotes: [0, 0],
        countdownSecondsLeft: null,
        remoteSharingStatus: 'off',
        remoteWatchLink: null,
        remoteViewerCount: 0,
      },
    });
  }

  // ---- generic patches -------------------------------------------------

  patchConfig(patch: Partial<Config>): void {
    const { config, live } = this.get();
    this.set({ config: { ...config, ...patch }, live });
  }

  patchLive(patch: Partial<LiveState>): void {
    const { config, live } = this.get();
    this.set({ config, live: { ...live, ...patch } });
  }

  // ---- feed & floating layers -----------------------------------------

  addComment(item: CommentItem): void {
    this.patchLive({ comments: this.withCap([...this.get().live.comments, item]) });
  }

  addBanner(item: BannerItem): void {
    this.patchLive({ donationBanners: [...this.get().live.donationBanners, item] });
  }

  markBannerLeaving(id: string): void {
    this.patchLive({
      donationBanners: this.get().live.donationBanners.map((b) =>
        b.id === id ? { ...b, leaving: true } : b
      ),
    });
  }

  removeBanner(id: string): void {
    this.patchLive({ donationBanners: this.get().live.donationBanners.filter((b) => b.id !== id) });
  }

  addHeart(item: HeartItem, likeDelta: number): void {
    const live = this.get().live;
    this.patchLive({ hearts: [...live.hearts, item], likeCount: live.likeCount + likeDelta });
  }

  removeHeart(id: string): void {
    this.patchLive({ hearts: this.get().live.hearts.filter((h) => h.id !== id) });
  }

  addConfetti(items: ConfettiItem[]): void {
    this.patchLive({ confetti: [...this.get().live.confetti, ...items] });
  }

  removeConfetti(id: string): void {
    this.patchLive({ confetti: this.get().live.confetti.filter((c) => c.id !== id) });
  }

  addGift(item: GiftItem): void {
    this.patchLive({ gifts: [...this.get().live.gifts, item] });
  }

  removeGift(id: string): void {
    this.patchLive({ gifts: this.get().live.gifts.filter((g) => g.id !== id) });
  }

  // ---- money moments ---------------------------------------------------

  applyDonation(args: {
    comment: CommentItem;
    banner: BannerItem;
    donorName: string;
    amount: number;
    newBalance: number;
    newRaised: number;
    newGoal: number;
  }): void {
    const { config, live } = this.get();
    const donorTotals = { ...live.donorTotals };
    donorTotals[args.donorName] = (donorTotals[args.donorName] || 0) + args.amount;
    this.set({
      config: {
        ...config,
        balance: args.newBalance,
        raisedTowardGoal: args.newRaised,
        donationGoal: args.newGoal,
      },
      live: {
        ...live,
        donorTotals,
        comments: this.withCap([...live.comments, args.comment]),
        donationBanners: [...live.donationBanners, args.banner],
      },
    });
  }

  applyRaid(args: { comment: CommentItem; banner: BannerItem; sizeBoost: number }): void {
    const { config, live } = this.get();
    // A raid may briefly push viewers past the configured max — that's the point.
    const raisedMax = config.viewerMax + args.sizeBoost;
    this.patchLive({
      viewerCount: clamp(live.viewerCount + args.sizeBoost, config.viewerMin, raisedMax),
      comments: this.withCap([...live.comments, args.comment]),
      donationBanners: [...live.donationBanners, args.banner],
    });
  }

  // ---- background state machine ---------------------------------------
  // Which layer shows is arbitrated entirely by live.backgroundMode —
  // never by toggling multiple layers' visibility independently.

  cameraOn(): void {
    this.patchConfig({ cameraBg: true });
    this.patchLive({ backgroundMode: 'camera', customBgUrl: null });
  }

  cameraFallback(): void {
    const { live } = this.get();
    this.patchConfig({ cameraBg: false });
    if (live.backgroundMode === 'camera') this.patchLive({ backgroundMode: 'gradient' });
  }

  customBackgroundSet(url: string, mode: BackgroundMode): void {
    this.patchConfig({ cameraBg: false });
    this.patchLive({ customBgUrl: url, backgroundMode: mode });
  }

  customBackgroundCleared(mode: BackgroundMode): void {
    this.patchLive({ customBgUrl: null, backgroundMode: mode });
  }

  // ---- audience number tuning ------------------------------------------

  setViewerBase(value: number): void {
    const { config } = this.get();
    // Recenter the live count immediately and auto-expand the walk bounds
    // if the new base falls outside them.
    this.patchConfig({
      viewerBase: value,
      viewerMin: Math.min(config.viewerMin, value),
      viewerMax: Math.max(config.viewerMax, value),
    });
    this.patchLive({ viewerCount: value });
  }

  setViewerMin(value: number): void {
    const { config, live } = this.get();
    this.patchConfig({ viewerMin: value });
    this.patchLive({ viewerCount: clamp(live.viewerCount, value, config.viewerMax) });
  }

  setViewerMax(value: number): void {
    const { config, live } = this.get();
    this.patchConfig({ viewerMax: value });
    this.patchLive({ viewerCount: clamp(live.viewerCount, config.viewerMin, value) });
  }

  setLikeBase(value: number): void {
    this.patchConfig({ likeBase: value });
    this.patchLive({ likeCount: value });
  }

  // ---- big switches ----------------------------------------------------

  applyQuickStart(args: { viewerBase: number; followerBase: number; likeBase: number }): void {
    this.patchConfig({
      viewerBase: args.viewerBase,
      viewerMin: Math.round(args.viewerBase * 0.55),
      viewerMax: Math.round(args.viewerBase * 2.2),
      followerBase: args.followerBase,
      likeBase: args.likeBase,
      intensity: 'viral',
      verified: true,
      trending: true,
    });
    this.patchLive({
      viewerCount: args.viewerBase,
      followerCount: args.followerBase,
      likeCount: args.likeBase,
    });
  }

  resetMoneyAndCounts(): void {
    const { config } = this.get();
    this.patchConfig({ balance: 0, raisedTowardGoal: 0 });
    this.patchLive({
      displayedBalance: 0,
      viewerCount: clamp(config.viewerBase, config.viewerMin, config.viewerMax),
      likeCount: config.likeBase,
    });
  }

  applyPresetConfig(config: Config): void {
    const { live } = this.get();
    this.set({
      config,
      live: {
        ...live,
        viewerCount: clamp(config.viewerBase, config.viewerMin, config.viewerMax),
        followerCount: config.followerBase,
        likeCount: config.likeBase,
      },
    });
  }

  // ---- helpers ---------------------------------------------------------

  /** Oldest comments fall off the front past the render cap. */
  private withCap(comments: CommentItem[]): CommentItem[] {
    return comments.length > MAX_COMMENT_NODES ? comments.slice(comments.length - MAX_COMMENT_NODES) : comments;
  }
}
