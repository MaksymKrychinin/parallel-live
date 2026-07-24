// Composition root. Builds every service, wires their dependencies, owns
// the engine lifecycle (start/dispose) and exposes the two things the UI is
// allowed to touch: the observable store (reads) and the actions facade
// (writes). Nothing outside this file constructs a service.
import { Scheduler } from '../core/scheduler';
import { RandomSource, IdSequence } from '../core/random';
import { SafeJsonStorage, ConfigRepository, PresetRepository, StreakRepository, DayStreakCounter } from '../core/storage';
import { BUILTIN_PRESETS, ZONE_PRESET_MODES } from '../data/constants';
import { dictFor } from '../data/i18n';
import { AppStore } from './AppStore';
import { ToastService } from './ToastService';
import { SensoryFeedback } from './SensoryFeedback';
import { BalanceAnimator } from './BalanceAnimator';
import { ConfettiService } from './ConfettiService';
import { CommentFactory } from './CommentFactory';
import { DonationService } from './DonationService';
import { GiftService } from './GiftService';
import { RaidService } from './RaidService';
import { HeartService } from './HeartService';
import { HypeWaveService } from './HypeWaveService';
import { MilestoneService } from './MilestoneService';
import { BattleClock } from './BattleClock';
import { AvatarService } from './AvatarService';
import { TapZoneService } from './TapZoneService';
import { BackgroundController } from './BackgroundController';
import { MicReactivity } from './MicReactivity';
import { ScreenRecorder } from './ScreenRecorder';
import { ShareService } from './ShareService';
import { FullscreenService } from './FullscreenService';
import { SessionClock } from './SessionClock';
import { PresetService } from './PresetService';
import { ShowTimeline } from './ShowTimeline';
import { FollowerGoalWatcher } from './FollowerGoalWatcher';
import { CountdownService } from './CountdownService';
import { SettingsPortability } from './SettingsPortability';
import { RemoteViewerHost } from './RemoteViewerHost';
import { createAmbientSimulators } from './simulators';

export class StreamEngine implements IStreamEngine {
  store: IAppStore;
  actions: Actions;
  background: IBackgroundController;
  fullscreen: IFullscreenService;

  private scheduler: IScheduler;
  private random: IRandomSource;
  private ids: IIdSequence;
  private configRepository: IConfigRepository;
  private toasts: IToastService;
  private feedback: ISensoryFeedback;
  private balanceAnimator: IBalanceAnimator;
  private comments: ICommentFactory;
  private donations: IDonationService;
  private gifts: IGiftService;
  private raids: IRaidService;
  private hearts: IHeartService;
  private hypeWave: IHypeWaveService;
  private milestones: IMilestoneService;
  private battleClock: IBattleClock;
  private avatar: IAvatarService;
  private tapZones: ITapZoneService;
  private mic: IMicReactivity;
  private recorder: IScreenRecorder;
  private shareService: IShareService;
  private sessionClock: { start(scheduler: IScheduler): void };
  private presets: IPresetService;
  private simulators: IAmbientSimulator[];
  private lastSavedConfig: Config;
  private showTimeline: IShowTimeline;
  private followerGoal: IFollowerGoalWatcher;
  private countdown: ICountdownService;
  private portability: ISettingsPortability;
  private remoteViewerHost: IRemoteViewerHost;

  constructor() {
    // -- infrastructure --
    this.scheduler = new Scheduler();
    this.random = new RandomSource();
    this.ids = new IdSequence();
    const storage = new SafeJsonStorage();
    this.configRepository = new ConfigRepository(storage);
    const presetRepository = new PresetRepository(storage);
    presetRepository.seedIfEmpty(BUILTIN_PRESETS);
    const streakRepository = new StreakRepository(storage);

    // -- state --
    const config = this.configRepository.load();
    const dayStreak = new DayStreakCounter(streakRepository).currentForToday();
    const presetNames = Object.keys(presetRepository.all()).sort();
    this.store = new AppStore(config, dayStreak, presetNames);
    this.lastSavedConfig = config;

    // -- services --
    this.toasts = new ToastService(this.store, this.scheduler);
    this.feedback = new SensoryFeedback(this.store);
    this.balanceAnimator = new BalanceAnimator(this.store);
    const confetti = new ConfettiService(this.store, this.scheduler, this.random, this.ids);
    this.comments = new CommentFactory(this.store, this.random, this.ids);
    this.donations = new DonationService({
      store: this.store,
      scheduler: this.scheduler,
      random: this.random,
      ids: this.ids,
      comments: this.comments,
      confetti,
      feedback: this.feedback,
      balanceAnimator: this.balanceAnimator,
    });
    this.gifts = new GiftService(this.store, this.scheduler, this.random, this.ids);
    this.raids = new RaidService(this.store, this.scheduler, this.random, this.ids);
    this.hearts = new HeartService(this.store, this.scheduler, this.random, this.ids);
    this.hypeWave = new HypeWaveService({
      store: this.store,
      scheduler: this.scheduler,
      random: this.random,
      comments: this.comments,
      hearts: this.hearts,
      gifts: this.gifts,
    });
    this.milestones = new MilestoneService({
      store: this.store,
      scheduler: this.scheduler,
      ids: this.ids,
      confetti,
    });
    this.battleClock = new BattleClock(this.store, confetti);
    this.avatar = new AvatarService(this.store);
    this.tapZones = new TapZoneService(this.store, this.random, this.donations, this.comments);
    this.background = new BackgroundController(this.store, this.toasts);
    this.mic = new MicReactivity(this.store, this.random, this.toasts, this.comments);
    this.recorder = new ScreenRecorder(this.store, this.toasts);
    this.shareService = new ShareService(this.store, this.toasts);
    this.fullscreen = new FullscreenService();
    this.sessionClock = new SessionClock(this.store);
    this.presets = new PresetService(this.store, presetRepository, this.configRepository);
    this.showTimeline = new ShowTimeline({
      store: this.store,
      scheduler: this.scheduler,
      donations: this.donations,
      raids: this.raids,
      gifts: this.gifts,
      hypeWave: this.hypeWave,
      comments: this.comments,
    });
    this.followerGoal = new FollowerGoalWatcher(this.store, confetti);
    this.countdown = new CountdownService(this.store, this.scheduler, this.hypeWave);
    this.portability = new SettingsPortability({
      store: this.store,
      configRepository: this.configRepository,
      presetRepository,
      toasts: this.toasts,
    });
    this.remoteViewerHost = new RemoteViewerHost(this.store, this.scheduler, this.toasts, this.background);

    // -- the ambient life of the stream --
    this.simulators = createAmbientSimulators({
      store: this.store,
      random: this.random,
      comments: this.comments,
      hearts: this.hearts,
      toasts: this.toasts,
      donations: this.donations,
      raids: this.raids,
      gifts: this.gifts,
    });

    this.actions = this.buildActions();
  }

  /** Call once, after the UI has mounted (attach points exist by then). */
  start(): void {
    this.feedback.installUnlockListener();
    this.persistConfigOnChange();
    this.sessionClock.start(this.scheduler);
    this.battleClock.start(this.scheduler);
    this.milestones.start();
    this.followerGoal.start();
    this.simulators.forEach((simulator) => simulator.start(this.scheduler));
    this.background.applyPersistedCameraPreference();
  }

  dispose(): void {
    this.scheduler.dispose();
    this.balanceAnimator.cancel();
    this.mic.dispose();
    this.recorder.dispose();
    this.background.dispose();
    this.feedback.dispose();
    this.remoteViewerHost.stop();
  }

  // ---- internals -------------------------------------------------------

  /** Write config to localStorage whenever any action changed it. */
  private persistConfigOnChange(): void {
    this.store.subscribe(() => {
      const config = this.store.get().config;
      if (config !== this.lastSavedConfig) {
        this.lastSavedConfig = config;
        this.configRepository.save(config);
      }
    });
  }

  /** Replace one tap-zone setup immutably. */
  private patchZone(zoneIndex: number, update: (zone: TapZoneSetup) => TapZoneSetup): void {
    const zones = this.store.get().config.tapZoneSetups.slice();
    if (zoneIndex < 0 || zoneIndex >= zones.length) return;
    zones[zoneIndex] = update(zones[zoneIndex]);
    this.store.patchConfig({ tapZoneSetups: zones });
  }

  /** Replace one show-timeline step immutably by id. */
  private patchTimelineStep(id: string, patch: Partial<TimelineStep>): void {
    const steps = this.store.get().config.showTimeline.map((step) =>
      step.id === id ? { ...step, ...patch } : step
    );
    this.store.patchConfig({ showTimeline: steps });
  }

  /** Validated number from arbitrary input; null when unusable. */
  private asNumber(value: number, opts?: { min?: number; round?: boolean }): number | null {
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    if (opts && opts.min != null && n < opts.min) return null;
    return opts && opts.round ? Math.round(n) : n;
  }

  private buildActions(): Actions {
    const store = this.store;

    return {
      // -- plain config fields --
      setLanguage: (lang) => store.patchConfig({ language: lang }),
      setIntensity: (intensity) => store.patchConfig({ intensity }),
      setStreamerName: (name) => store.patchConfig({ streamerName: name }),
      setAvatarEmoji: (emoji) => store.patchConfig({ avatarEmoji: emoji }),
      setAvatarImage: (file) => this.avatar.setImage(file, 'avatarImage'),
      clearAvatarImage: () => this.avatar.clear('avatarImage'),
      setCurrency: (currency) => store.patchConfig({ currency: currency || '$' }),
      setSoundOn: (on) => store.patchConfig({ soundOn: !!on }),
      setHapticsOn: (on) => store.patchConfig({ hapticsOn: !!on }),
      setBalanceVisible: (on) => store.patchConfig({ balanceVisible: !!on }),
      setLeaderboardVisible: (on) => store.patchConfig({ leaderboardVisible: !!on }),
      setWatermarkVisible: (on) => store.patchConfig({ watermarkVisible: !!on }),
      setBattleMode: (on) => store.patchConfig({ battleMode: !!on }),
      setOpponentName: (name) => store.patchConfig({ opponentName: name }),
      setVerified: (on) => store.patchConfig({ verified: !!on }),
      setTrending: (on) => store.patchConfig({ trending: !!on }),
      setPlatform: (platform) => store.patchConfig({ platform }),
      setAudienceTone: (tone) => store.patchConfig({ audienceTone: tone }),
      setShowDonationText: (on) => store.patchConfig({ showDonationText: !!on }),

      // -- invisible tap zones --
      fireTapZone: (zoneIndex) => this.tapZones.fire(zoneIndex),
      setTapZonesEnabled: (on) => store.patchConfig({ tapZonesEnabled: !!on }),
      setTapZoneGrid: (grid) => store.patchConfig({ tapZoneGrid: grid }),
      setTapZoneMode: (zoneIndex, mode) => this.patchZone(zoneIndex, (zone) => ({ ...zone, mode })),
      setTapZoneMessages: (zoneIndex, messages) => this.patchZone(zoneIndex, (zone) => ({ ...zone, messages })),
      applyTapZonePreset: (zoneIndex, presetKey) => {
        const t = dictFor(store.get().config.language);
        this.patchZone(zoneIndex, () => ({
          mode: ZONE_PRESET_MODES[presetKey],
          messages: t.zonePresetPools[presetKey].slice(),
        }));
      },

      // -- validated numbers --
      setDonationGoal: (value) => {
        const v = this.asNumber(value, { min: 0 });
        if (v != null) store.patchConfig({ donationGoal: v });
      },
      setEffectStrength: (value) => {
        const v = this.asNumber(value);
        if (v != null) store.patchConfig({ effectStrength: v });
      },
      setViewerBase: (value) => {
        const v = this.asNumber(value, { min: 0, round: true });
        if (v != null) store.setViewerBase(v);
      },
      setViewerMin: (value) => {
        const v = this.asNumber(value, { min: 0, round: true });
        if (v != null) store.setViewerMin(v);
      },
      setViewerMax: (value) => {
        const v = this.asNumber(value, { min: 1, round: true });
        if (v != null) store.setViewerMax(v);
      },
      setLikeBase: (value) => {
        const v = this.asNumber(value, { min: 0, round: true });
        if (v != null) store.setLikeBase(v);
      },

      // -- background --
      setCameraBg: (on) => this.background.setCameraEnabled(on),
      setCustomBackground: (file) => this.background.setCustomFile(file),
      clearCustomBackground: () => this.background.clearCustom(),

      // -- stream moments --
      postComment: () => store.addComment(this.comments.ambient()),
      postCustomComment: (name, text) => {
        const trimmed = (text || '').trim();
        if (trimmed) store.addComment(this.comments.custom(name, trimmed));
      },
      postHostComment: (text) => {
        const trimmed = (text || '').trim();
        if (trimmed) store.addComment(this.comments.hostReply(trimmed));
      },
      fireHypeWave: () => this.hypeWave.fire(),
      fireDonation: (amount) => this.donations.fire(amount),
      fireRandomDonation: () => this.donations.fireRandom(),
      fireOpponentDonation: (amount) => this.donations.fireOpponent(amount),
      fireGift: (giftKey) => this.gifts.fire(giftKey),
      tapHeart: () => this.hearts.tap(),

      // -- device features --
      setMicReactive: (on) => this.mic.setEnabled(on),
      startRecording: () => this.recorder.start(),
      stopRecording: () => this.recorder.stop(),
      shareStream: () => this.shareService.share(),
      toggleFullscreen: () => this.fullscreen.toggle(),

      // -- director panel & modes --
      setPanelOpen: (open) => store.patchLive({ panelOpen: !!open }),
      setActiveSection: (name) => store.patchLive({ activeSection: name }),
      enterCleanCaptureMode: () => store.patchLive({ panelOpen: false, cleanCaptureMode: true }),
      exitCleanCaptureMode: () => store.patchLive({ cleanCaptureMode: false }),
      quickStart: () => {
        // One tap from "just opened the app" to "ready to show someone":
        // big-streamer numbers, verified + trending, viral pacing, then
        // straight into clean capture mode.
        store.applyQuickStart({
          viewerBase: this.random.int(15000, 45000),
          followerBase: this.random.int(200000, 900000),
          likeBase: this.random.int(1000000, 5000000),
        });
        store.patchLive({ panelOpen: false, cleanCaptureMode: true });
      },
      resetBalanceAndViewers: () => {
        this.balanceAnimator.cancel(); // an in-flight count-up must not resurrect the old balance
        store.resetMoneyAndCounts();
      },

      // -- presets --
      savePreset: (name) => this.presets.save(name),
      loadPreset: (name) => this.presets.load(name),
      deletePreset: (name) => this.presets.remove(name),

      // -- show timeline --
      runShow: () => this.showTimeline.run(),
      stopShow: () => this.showTimeline.stop(),
      addTimelineStep: () => {
        const steps = store.get().config.showTimeline;
        const lastAt = steps.length ? Math.max(...steps.map((s) => s.atSeconds)) : -15;
        const step: TimelineStep = { id: this.ids.next(), atSeconds: lastAt + 15, action: 'donation', amount: 20 };
        store.patchConfig({ showTimeline: [...steps, step] });
      },
      removeTimelineStep: (id) => {
        store.patchConfig({ showTimeline: store.get().config.showTimeline.filter((s) => s.id !== id) });
      },
      updateTimelineStep: (id, patch) => this.patchTimelineStep(id, patch),

      // -- custom commenter names --
      setCustomNames: (names) => store.patchConfig({ customNames: names }),

      // -- follower goal --
      setFollowerGoal: (value) => {
        const v = this.asNumber(value, { min: 0, round: true });
        if (v != null) store.patchConfig({ followerGoal: v });
      },
      setFollowerGoalVisible: (on) => store.patchConfig({ followerGoalVisible: !!on }),

      // -- battle upgrades --
      setBattleRoundSeconds: (seconds) => {
        const v = this.asNumber(seconds, { min: 15, round: true });
        if (v != null) store.patchConfig({ battleRoundSeconds: v });
      },
      setOpponentAvatarImage: (file) => this.avatar.setImage(file, 'opponentAvatarImage'),
      clearOpponentAvatarImage: () => this.avatar.clear('opponentAvatarImage'),

      // -- poll sticker --
      setPollEnabled: (on) => {
        if (on) store.patchLive({ pollVotes: [0, 0] }); // fresh count each time it's switched on
        store.patchConfig({ pollEnabled: !!on });
      },
      setPollQuestion: (text) => store.patchConfig({ pollQuestion: text }),
      setPollOptionA: (text) => store.patchConfig({ pollOptionA: text }),
      setPollOptionB: (text) => store.patchConfig({ pollOptionB: text }),

      // -- starting-soon countdown --
      startCountdown: (seconds) => this.countdown.start(seconds),

      // -- settings export/import --
      exportSettings: () => this.portability.exportToClipboard(),
      importSettings: (json) => this.portability.importFrom(json),

      // -- remote viewing --
      startRemoteSharing: () => this.remoteViewerHost.start(),
      stopRemoteSharing: () => this.remoteViewerHost.stop(),
      copyRemoteWatchLink: () => this.remoteViewerHost.copyLink(),
    };
  }
}
