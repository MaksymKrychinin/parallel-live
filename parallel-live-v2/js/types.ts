// Shared TypeScript contract for Parallel Live v2.
//
// Ambient declarations only — this file is never imported directly.
// Every runtime file (js/core, js/engine, js/ui/**) is a real ES module now
// (real `import`/`export`, bundled by esbuild — see build.mjs), but the
// domain types and service interfaces below stay in this one plain,
// import-free file so they're visible everywhere as ambient globals
// without a `import type { ... }` line in every single file — the same
// convention TypeScript's own DOM lib types use. This is orthogonal to
// (and not a version of) the old shared-mutable-namespace pattern: types
// have no runtime existence and no coupling cost, so keeping them ambient
// is just avoiding boilerplate, not hiding a dependency. Runtime *values*
// (classes, functions, data) are never declared here — those are real
// exports from their owning module, imported explicitly wherever they're
// used.

// ---------------------------------------------------------------------------
// Domain value types
// ---------------------------------------------------------------------------

type Language = 'en' | 'ru';
type Intensity = 'chill' | 'hype' | 'viral';
type DonationTier = 'tier-small' | 'tier-medium' | 'tier-large';
type GiftTier = 'common' | 'rare' | 'epic';
type BackgroundMode = 'camera' | 'custom-image' | 'custom-video' | 'gradient';
type ConnectionQuality = 'good' | 'fair';
type SectionName = 'profile' | 'audience' | 'money' | 'battle' | 'more';
type CommentKind = 'comment' | 'donation' | 'raid' | 'hostReply';
type CommentBadge = 'mod' | 'vip';
type BattleResult = 'win' | 'lose';
type TapZoneGrid = 4 | 9; // 2x2 or 3x3
type TapZoneMode = 'donation' | 'comment';
type ZonePresetKey = 'dares' | 'agree' | 'disagree' | 'complimentsMe' | 'complimentsGirl' | 'hype' | 'questions';
type Platform = 'instagram' | 'tiktok' | 'twitch' | 'youtube';
type AudienceTone = 'combined' | 'hater' | 'hype' | 'happy' | 'flirty' | 'funny' | 'curious';
type TimelineActionKind = 'donation' | 'raid' | 'gift' | 'hypeWave' | 'comment';
type RemoteSharingStatus = 'off' | 'starting' | 'live' | 'error';

/** One scripted moment in the director's show timeline, fired at atSeconds. */
interface TimelineStep {
  id: string;
  atSeconds: number;
  action: TimelineActionKind;
  amount?: number; // donation only
  text?: string; // comment only
}

/** One invisible tap zone: what a tap there produces, and from which lines. */
interface TapZoneSetup {
  mode: TapZoneMode;
  messages: string[];
}

/** Persisted director settings (localStorage), merged over defaults on load. */
interface Config {
  language: Language;
  streamerName: string;
  avatarEmoji: string;
  avatarImage: string | null; // small square data URL from an uploaded photo; null = use avatarEmoji
  currency: string;
  donationGoal: number;
  intensity: Intensity;
  cameraBg: boolean;
  soundOn: boolean;
  hapticsOn: boolean;
  balanceVisible: boolean;
  viewerBase: number;
  viewerMin: number;
  viewerMax: number;
  likeBase: number;
  balance: number;
  raisedTowardGoal: number;
  followerBase: number;
  effectStrength: number;
  leaderboardVisible: boolean;
  watermarkVisible: boolean;
  battleMode: boolean;
  opponentName: string;
  opponentAvatar: string;
  verified: boolean;
  trending: boolean;
  micReactive: boolean;
  tapZonesEnabled: boolean; // invisible on-stream tap zones firing scripted donations/comments
  tapZoneGrid: TapZoneGrid;
  tapZoneSetups: TapZoneSetup[]; // always 9; a 2x2 grid uses indices 0-3
  platform: Platform; // which app's live UI to imitate
  audienceTone: AudienceTone; // mood of generated comments
  showDonationText: boolean; // show the dare/message big on the donation banner
  showTimeline: TimelineStep[]; // scripted show events, run on demand via actions.runShow()
  customNames: string[]; // extra commenter names mixed into the ambient pool alongside the built-ins
  followerGoal: number; // 0 disables the follower goal bar
  followerGoalVisible: boolean;
  battleRoundSeconds: number;
  opponentAvatarImage: string | null; // same small-data-URL contract as avatarImage
  pollEnabled: boolean;
  pollQuestion: string;
  pollOptionA: string;
  pollOptionB: string;
}

interface CommentItem {
  id: string;
  kind: CommentKind;
  name: string;
  text: string; // default/fallback composed sentence (used verbatim by platforms with no bespoke phrasing)
  tier?: DonationTier;
  badge?: CommentBadge; // MOD/VIP chip on ambient viewer comments
  amount?: number; // donation comments only — lets platform-specific rendering rephrase without string-parsing text
  message?: string; // donation dare/message, no ' — ' prefix — same role as BannerItem.message
}

interface BannerItem {
  id: string;
  kind: 'donation' | 'raid' | 'milestone';
  name?: string;
  amount?: number;
  tier?: DonationTier;
  text?: string;
  message?: string; // donation dare/message, shown big on the banner when config.showDonationText
  leaving: boolean;
}

interface HeartItem {
  id: string;
  emoji: string;
  drift: number; // horizontal drift in px
}

interface ConfettiItem {
  id: string;
  x: number; // spawn position, vw %
  color: string;
  drift: number; // px
  rot: number; // deg
  dur: number; // seconds
}

interface GiftItem {
  id: string;
  emoji: string;
  name: string;
  tier: GiftTier;
  x: number; // spawn position, vw %
  drift: number; // px
  dur: number; // seconds
}

interface GiftDef {
  key: string;
  emoji: string;
  name: string;
  tier: GiftTier;
}

interface StreakData {
  lastVisitDate: string; // 'YYYY-MM-DD', '' when never visited
  streakCount: number;
}

/** Per-intensity pacing for every ambient simulation. All ranges are [min, max]. */
interface IntensityPreset {
  commentMs: [number, number];
  donationMs: [number, number];
  donationAmt: [number, number];
  volatility: number;
  viewerIntervalMs: [number, number];
  raidMs: [number, number];
  raidSize: [number, number];
  followerIntervalMs: [number, number];
  likeIntervalMs: [number, number];
  likeStep: [number, number];
  giftMs: [number, number];
  heartMs: [number, number]; // ambient floating-heart pacing
}

/** Ephemeral runtime state — never persisted, resets on reload. */
interface LiveState {
  viewerCount: number;
  followerCount: number;
  likeCount: number;
  displayedBalance: number;
  sessionTimerText: string;
  opponentBalance: number;
  donorTotals: Record<string, number>;
  backgroundMode: BackgroundMode;
  customBgUrl: string | null;
  panelOpen: boolean;
  activeSection: SectionName;
  cleanCaptureMode: boolean;
  statusToast: string | null; // camera/mic/recording/share diagnostics
  followToast: string | null; // "X just followed!"
  joinToast: string | null;   // "X joined the stream"
  comments: CommentItem[];
  donationBanners: BannerItem[];
  hearts: HeartItem[];
  confetti: ConfettiItem[];
  gifts: GiftItem[];
  connectionQuality: ConnectionQuality;
  dayStreak: number;
  isRecording: boolean;
  recordingSeconds: number;
  presetNames: string[];
  battleSecondsLeft: number | null; // null while battle mode is off
  battleResult: BattleResult | null; // non-null during the end-of-round flash
  battleWins: number; // series score, resets only when battle mode is turned off then on again
  battleLosses: number;
  showRunning: boolean; // a scripted show timeline is currently playing
  pollVotes: [number, number]; // drifted by PollDriftSimulator while config.pollEnabled
  countdownSecondsLeft: number | null; // "starting soon" overlay; null when not counting down
  remoteSharingStatus: RemoteSharingStatus; // host side: is the watch link live
  remoteWatchLink: string | null; // host side: shareable ?watch=<peerId> URL, once live
  remoteViewerCount: number; // host side: how many viewer tabs are currently connected
}

/** The one immutable snapshot the UI subscribes to. */
interface AppSnapshot {
  config: Config;
  live: LiveState;
}

/** Small values computed from the snapshot on each render. */
interface Derived {
  leaderboardTop5: Array<{ name: string; total: number }>;
  goalPct: number; // 0..100
  battleMeterPct: number; // 0..100, 50 when both balances are 0
  followerGoalPct: number; // 0..100, 0 when the follower goal is disabled
  pollTotal: number; // live.pollVotes[0] + live.pollVotes[1]
  pollPctA: number; // 0..100, 50 when pollTotal is 0
}

interface LanguageDict {
  names: string[];
  messages: string[];
  hostReplies: string[];
  donateActions: string[];
  raidMessages: string[];
  viewersWord: string;
  raidedInWith: string;
  live: string;
  balance: string;
  goalPrefix: string;
  topDonors: string;
  watermarkText: string;
  placeholder: string;
  toasts: {
    needsHttps: string;
    noSupport: string;
    denied: string;
    couldNotStart: string;
    micNeedsHttps: string;
    micNoSupport: string;
    micDenied: string;
    micCouldNotStart: string;
    recordNeedsHttps: string;
    recordNoSupport: string;
    recordDenied: string;
    recordCouldNotStart: string;
    shareLinkCopied: string;
    shareCouldNotCopy: string;
    remoteNeedsHttps: string;
    remoteNoSupport: string;
    remoteCouldNotStart: string;
    remoteLinkCopied: string;
    remoteLinkCouldNotCopy: string;
  };
  chill: string; hype: string; viral: string;
  streamerName: string; avatar: string;
  avatarImage: string; clearAvatarImage: string;
  viewerCount: string; likeCount: string;
  viewersFrom: string; viewersTo: string;
  donationGoal: string; currency: string; effectStrength: string;
  camera: string; sound: string; haptics: string;
  showBalance: string; showTopDonors: string;
  showWatermark: string; battleMode: string;
  opponentName: string; oppTrig10: string; oppTrig50: string;
  customBg: string; clearBg: string;
  presetsPlaceholder: string; savePreset: string;
  loadPreset: string; deletePreset: string;
  presetNamePrompt: string;
  postComment: string;
  resetBtn: string;
  cleanMode: string;
  quickStart: string;
  secProfile: string; secAudience: string; secMoney: string;
  secBattle: string; secMore: string;
  verified: string; trending: string; trendingTag: string;
  newFollower: string;
  connectionGood: string;
  connectionFair: string;
  micReactive: string;
  dayStreak: string;
  sendGift: string;
  newJoin: string;
  customName: string;
  customMessage: string;
  sendAsViewer: string;
  sendAsHost: string;
  hypeWave: string;
  statViewers: string;
  statLikes: string;
  statFollowers: string;
  milestone: string; // '{value} {stat}' template
  battleWin: string;
  battleLose: string;
  tapZones: string;
  tapZoneLayout: string;
  grid2x2: string;
  grid3x3: string;
  zoneLabel: string; // 'Zone {n}' template
  tapZoneHint: string;
  zoneModeDonation: string;
  zoneModeComment: string;
  zonePreset: string;
  zonePresetLabels: Record<ZonePresetKey, string>;
  zonePresetPools: Record<ZonePresetKey, string[]>;
  platform: string;
  audienceTone: string;
  toneLabels: Record<AudienceTone, string>;
  tonePools: Record<Exclude<AudienceTone, 'combined'>, string[]>;
  followBtn: string;
  subscribeBtn: string;
  supportRow: string; // 'Buy a badge to support {name}' template
  supportBuy: string;
  showDonationText: string;
  platformPlaceholders: Record<Platform, string>;

  // show timeline
  showTimeline: string;
  runShow: string;
  stopShow: string;
  addStep: string;
  timelineAt: string; // 'At {n}s' template
  timelineActions: Record<TimelineActionKind, string>;
  timelineAmountLabel: string;
  timelineTextLabel: string;
  removeStep: string;

  // custom commenter names
  customNamesLabel: string;
  customNamesHint: string;

  // follower goal
  followerGoalLabel: string;
  showFollowerGoal: string;
  followerGoalPrefix: string;

  // battle upgrades
  roundLength: string;
  seriesScore: string; // '{w}-{l}' handled by caller, this is just the row label
  opponentAvatarImage: string;
  clearOpponentAvatarImage: string;

  // poll sticker
  pollLabel: string;
  pollQuestionLabel: string;
  pollOptionALabel: string;
  pollOptionBLabel: string;

  // starting-soon countdown
  startCountdownLabel: string;
  countdownSecondsLabel: string;
  startingSoonPrefix: string; // '{name} is starting soon' template

  // settings export/import
  exportSettings: string;
  importSettings: string;
  importPrompt: string;
  exportedToClipboard: string;
  exportFailed: string;
  importSucceeded: string;
  importFailed: string;

  // remote viewing
  remoteViewersLabel: string;
  remoteViewersHint: string;
  startSharingBtn: string;
  stopSharingBtn: string;
  copyWatchLinkBtn: string;
  watchingCount: string; // '{n} watching remotely' template
  viewerConnecting: string;
  viewerStreamEnded: string;
}

// ---------------------------------------------------------------------------
// PeerJS bridge (loaded from CDN as a UMD global — see index.html)
//
// PeerJS wraps raw WebRTC's offer/answer/ICE-candidate dance behind a tiny
// "Peer" + "DataConnection" API, and its default cloud broker (a free,
// third-party, community-run service) exists solely to help two browsers
// find each other and hand off — once connected, the actual stream data
// flows directly between the two devices' DataChannels, never through the
// broker. These are narrow ambient types for only the handful of members
// this app actually calls; the full PeerJS API surface is much larger.
// ---------------------------------------------------------------------------

interface PeerJSDataConnection {
  peer: string;
  open: boolean;
  send(data: unknown): void;
  close(): void;
  on(event: 'open', cb: () => void): void;
  on(event: 'data', cb: (data: unknown) => void): void;
  on(event: 'close', cb: () => void): void;
  on(event: 'error', cb: (err: unknown) => void): void;
}

/** A one-way video "call" — used here purely to relay the host's camera
    feed to viewers alongside the DataConnection that carries everything
    else. Same shape whether we placed the call (peer.call) or received it
    (peer.on('call', ...)) — PeerJS uses one MediaConnection type for both. */
interface PeerJSMediaConnection {
  readonly peer: string;
  answer(stream?: MediaStream): void;
  close(): void;
  on(event: 'stream', cb: (stream: MediaStream) => void): void;
  on(event: 'close', cb: () => void): void;
  on(event: 'error', cb: (err: unknown) => void): void;
}

interface PeerJSPeer {
  readonly id: string;
  readonly disconnected: boolean;
  connect(id: string): PeerJSDataConnection;
  call(id: string, stream: MediaStream): PeerJSMediaConnection;
  destroy(): void;
  on(event: 'open', cb: (id: string) => void): void;
  on(event: 'connection', cb: (conn: PeerJSDataConnection) => void): void;
  on(event: 'call', cb: (call: PeerJSMediaConnection) => void): void;
  on(event: 'disconnected' | 'close', cb: () => void): void;
  on(event: 'error', cb: (err: { type?: string; message?: string }) => void): void;
}

declare var Peer: { new (): PeerJSPeer };

// ---------------------------------------------------------------------------
// Core building blocks (framework-free, injectable)
// ---------------------------------------------------------------------------

/** Source of randomness. Injected everywhere so simulations are testable. */
interface IRandomSource {
  int(min: number, max: number): number;
  float(min: number, max: number): number;
  pick<T>(items: T[]): T;
  chance(probability: number): boolean;
}

/** Monotonic id source for React keys (comments/banners/hearts/confetti/gifts). */
interface IIdSequence {
  next(): string;
}

/**
 * Owns every timer it creates and cancels them all on dispose(), so no
 * scheduled callback can outlive the engine.
 */
interface IScheduler {
  after(delayMs: number, callback: () => void): void;
  every(intervalMs: number, callback: () => void): void;
  /** Self-rescheduling loop; nextDelayMs is re-evaluated before each tick. */
  loop(nextDelayMs: () => number, tick: () => void): void;
  dispose(): void;
}

/** Minimal observable state container (the UI subscribes via this shape). */
interface IObservableStore<T> {
  get(): T;
  subscribe(listener: () => void): () => void;
}

/** localStorage guarded against private-mode/quota failures. */
interface IKeyValueStorage {
  read<T>(key: string): T | null;
  write(key: string, value: unknown): void;
}

interface IConfigRepository {
  load(): Config;
  save(config: Config): void;
  withDefaults(partial: Partial<Config>): Config;
}

interface IPresetRepository {
  all(): Record<string, Partial<Config>>;
  saveAll(presets: Record<string, Partial<Config>>): void;
  /** First run only: fill an empty store with the built-in presets. */
  seedIfEmpty(defaults: Record<string, Partial<Config>>): void;
}

interface IStreakRepository {
  load(): StreakData;
  save(data: StreakData): void;
}

// ---------------------------------------------------------------------------
// Engine services (each a single responsibility, consumed via interface)
// ---------------------------------------------------------------------------

/**
 * The app's single state container. All transitions are named, synchronous
 * and pure — randomness, timers and browser APIs live in the services that
 * call them.
 */
interface IAppStore extends IObservableStore<AppSnapshot> {
  patchConfig(patch: Partial<Config>): void;
  patchLive(patch: Partial<LiveState>): void;

  addComment(item: CommentItem): void;
  addBanner(item: BannerItem): void;
  markBannerLeaving(id: string): void;
  removeBanner(id: string): void;
  addHeart(item: HeartItem, likeDelta: number): void;
  removeHeart(id: string): void;
  addConfetti(items: ConfettiItem[]): void;
  removeConfetti(id: string): void;
  addGift(item: GiftItem): void;
  removeGift(id: string): void;

  applyDonation(args: {
    comment: CommentItem;
    banner: BannerItem;
    donorName: string;
    amount: number;
    newBalance: number;
    newRaised: number;
    newGoal: number;
  }): void;
  applyRaid(args: { comment: CommentItem; banner: BannerItem; sizeBoost: number }): void;

  cameraOn(): void;
  cameraFallback(): void;
  customBackgroundSet(url: string, mode: BackgroundMode): void;
  customBackgroundCleared(mode: BackgroundMode): void;

  setViewerBase(value: number): void;
  setViewerMin(value: number): void;
  setViewerMax(value: number): void;
  setLikeBase(value: number): void;

  applyQuickStart(args: { viewerBase: number; followerBase: number; likeBase: number }): void;
  resetMoneyAndCounts(): void;
  applyPresetConfig(config: Config): void;
}

interface IToastService {
  showStatus(message: string, autoClearMs?: number): void;
  showFollow(message: string): void;
  showJoin(message: string): void;
}

/** Donation chime (WebAudio synth) + haptic buzz, scaled by effect strength. */
interface ISensoryFeedback {
  installUnlockListener(): void;
  celebrate(tier: DonationTier): void;
  dispose(): void;
}

interface IBalanceAnimator {
  animateTo(target: number): void;
  cancel(): void;
}

interface IConfettiService {
  burst(count: number): void;
}

interface IDonationService {
  /** options.dare pins the appended dare text instead of the random roll. */
  fire(amount: number, options?: { dare?: string }): void;
  fireRandom(): void;
  fireOpponent(amount: number): void;
}

/** Invisible tap-zone grid: taps on the empty stream fire scripted donations. */
interface ITapZoneService {
  fire(zoneIndex: number): void;
}

interface IGiftService {
  fire(giftKey?: string): void;
}

interface IRaidService {
  fire(): void;
}

interface IHeartService {
  tap(): void;
}

/** Builds every kind of chat comment (ids, random pools, badges) in one place. */
interface ICommentFactory {
  ambient(): CommentItem; // random name + message, may carry a MOD/VIP badge
  custom(name: string | undefined, text: string): CommentItem; // director-scripted
  hostReply(text?: string): CommentItem; // as the streamer; random thank-you if no text
}

/** One-tap staged crowd surge: comments + hearts + gifts + viewer spike. */
interface IHypeWaveService {
  fire(): void;
}

/** Celebrates viewer/like/follower counts crossing round thresholds. */
interface IMilestoneService {
  start(): void;
}

/** Timed PK battle rounds with a WIN/LOSE flash at the end. */
interface IBattleClock {
  start(scheduler: IScheduler): void;
}

/** Turns an uploaded photo into a small persistable avatar (host or opponent). */
type AvatarTarget = 'avatarImage' | 'opponentAvatarImage';
interface IAvatarService {
  setImage(file: File, target: AvatarTarget): void;
  clear(target: AvatarTarget): void;
}

/** Runs a scripted sequence of show moments at their configured offsets. */
interface IShowTimeline {
  run(): void;
  stop(): void;
}

/** Ticks live.pollVotes while config.pollEnabled, dumb drift only. */
interface IPollDriftSimulator extends IAmbientSimulator {}

/** Watches live.followerCount against config.followerGoal; grows ×1.5 + confetti on reach. */
interface IFollowerGoalWatcher {
  start(): void;
}

/** "Starting soon" countdown overlay; bursts into a hype wave at zero. */
interface ICountdownService {
  start(seconds: number): void;
}

/** Export/import the full persisted setup (config + presets) as JSON text. */
interface ISettingsPortability {
  exportToClipboard(): void;
  importFrom(json: string): void;
}

/**
 * Host side of remote viewing: opens a Peer, hands back a shareable
 * `?watch=<id>` link, and broadcasts the live AppSnapshot to every
 * connected viewer on a fixed interval for as long as sharing is on.
 */
interface IRemoteViewerHost {
  start(): void;
  stop(): void;
  copyLink(): void;
}

/** One ambient background behavior (viewer drift, auto comments, ...). */
interface IAmbientSimulator {
  start(scheduler: IScheduler): void;
}

interface IBackgroundController {
  attachVideoElement(el: HTMLVideoElement | null): void;
  applyPersistedCameraPreference(): void;
  setCameraEnabled(on: boolean): void;
  setCustomFile(file: File): void;
  clearCustom(): void;
  dispose(): void;
  /** Single-listener: fires with the live camera MediaStream whenever it
      starts, and with null whenever it stops. RemoteViewerHost is the one
      consumer — it relays whatever comes through to connected viewers. */
  onCameraStreamChange(listener: (stream: MediaStream | null) => void): void;
}

interface IMicReactivity {
  setEnabled(on: boolean): void;
  dispose(): void;
}

interface IScreenRecorder {
  start(): void;
  stop(): void;
  dispose(): void;
}

interface IShareService {
  share(): void;
}

interface IFullscreenService {
  attach(el: HTMLElement | null): void;
  toggle(): void;
}

interface IPresetService {
  save(name: string): void;
  load(name: string): void;
  remove(name: string): void;
}

/** Every mutation the UI may trigger. The only write-path the view layer has. */
interface Actions {
  setLanguage(lang: Language): void;
  setIntensity(intensity: Intensity): void;
  setStreamerName(name: string): void;
  setAvatarEmoji(emoji: string): void;
  setAvatarImage(file: File): void;
  clearAvatarImage(): void;
  setCurrency(currency: string): void;
  setDonationGoal(value: number): void;
  setViewerBase(value: number): void;
  setViewerMin(value: number): void;
  setViewerMax(value: number): void;
  setLikeBase(value: number): void;
  setEffectStrength(value: number): void;
  setCameraBg(on: boolean): void;
  setSoundOn(on: boolean): void;
  setHapticsOn(on: boolean): void;
  setBalanceVisible(on: boolean): void;
  setLeaderboardVisible(on: boolean): void;
  setWatermarkVisible(on: boolean): void;
  setBattleMode(on: boolean): void;
  setOpponentName(name: string): void;
  setVerified(on: boolean): void;
  setTrending(on: boolean): void;
  setCustomBackground(file: File): void;
  clearCustomBackground(): void;
  postComment(): void;
  postCustomComment(name: string | undefined, text: string): void;
  postHostComment(text: string): void;
  fireHypeWave(): void;
  fireDonation(amount: number): void;
  fireRandomDonation(): void;
  fireOpponentDonation(amount: number): void;
  fireTapZone(zoneIndex: number): void;
  setTapZonesEnabled(on: boolean): void;
  setTapZoneGrid(grid: TapZoneGrid): void;
  setTapZoneMode(zoneIndex: number, mode: TapZoneMode): void;
  setTapZoneMessages(zoneIndex: number, messages: string[]): void;
  applyTapZonePreset(zoneIndex: number, presetKey: ZonePresetKey): void;
  setPlatform(platform: Platform): void;
  setAudienceTone(tone: AudienceTone): void;
  setShowDonationText(on: boolean): void;
  fireGift(giftKey?: string): void;
  setMicReactive(on: boolean): void;
  tapHeart(): void;
  resetBalanceAndViewers(): void;
  setPanelOpen(open: boolean): void;
  setActiveSection(name: SectionName): void;
  toggleFullscreen(): void;
  enterCleanCaptureMode(): void;
  exitCleanCaptureMode(): void;
  quickStart(): void;
  savePreset(name: string): void;
  loadPreset(name: string): void;
  deletePreset(name: string): void;
  startRecording(): void;
  stopRecording(): void;
  shareStream(): void;

  // show timeline
  runShow(): void;
  stopShow(): void;
  addTimelineStep(): void;
  removeTimelineStep(id: string): void;
  updateTimelineStep(id: string, patch: Partial<TimelineStep>): void;

  // custom commenter names
  setCustomNames(names: string[]): void;

  // follower goal
  setFollowerGoal(value: number): void;
  setFollowerGoalVisible(on: boolean): void;

  // battle upgrades
  setBattleRoundSeconds(seconds: number): void;
  setOpponentAvatarImage(file: File): void;
  clearOpponentAvatarImage(): void;

  // poll sticker
  setPollEnabled(on: boolean): void;
  setPollQuestion(text: string): void;
  setPollOptionA(text: string): void;
  setPollOptionB(text: string): void;

  // starting-soon countdown
  startCountdown(seconds: number): void;

  // settings export/import
  exportSettings(): void;
  importSettings(json: string): void;

  // remote viewing
  startRemoteSharing(): void;
  stopRemoteSharing(): void;
  copyRemoteWatchLink(): void;
}

/** Composition root: builds and wires everything, owns lifecycle. */
interface IStreamEngine {
  store: IAppStore;
  actions: Actions;
  background: IBackgroundController;
  fullscreen: IFullscreenService;
  start(): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------
// What the UI reads (returned by useApp(), from js/ui/AppContext.tsx)
// ---------------------------------------------------------------------------

// The only two engine members any descendant component actually reaches for
// (App.tsx's fullscreen ref, VideoBackground.tsx's camera <video> ref) — the
// rest of IStreamEngine (store, actions, start/dispose) is either exposed
// separately on AppView already or is EngineProvider's own lifecycle
// concern. Narrowing to this surface is what lets a viewer-only "fake
// engine" (no real StreamEngine, no simulation) satisfy the type trivially.
interface AppEngineSurface {
  background: IBackgroundController;
  fullscreen: IFullscreenService;
}

interface AppView {
  config: Config;
  live: LiveState;
  t: LanguageDict;
  derived: Derived;
  actions: Actions;
  engine: AppEngineSurface;
}

/** What RemoteProvider hands descendants in place of a real StreamEngine. */
interface RemoteContextValue {
  snapshotStore: IObservableStore<AppSnapshot> & { set(next: AppSnapshot): void };
  engineSurface: AppEngineSurface;
}

interface RemoteProviderProps {
  snapshotStore: IObservableStore<AppSnapshot> & { set(next: AppSnapshot): void };
  engineSurface: AppEngineSurface;
  children: React.ReactNode;
}

// Loaded from CDN as UMD globals (see index.html) — React/ReactDOM/PeerJS
// stay ambient globals rather than real imports on purpose: the JSX
// transform emits bare `React.createElement(...)` calls (classic runtime,
// same as before), so there's nothing to import here even in a real ES
// module world. Only the app's OWN inter-file wiring moved to real
// import/export — see each module for its imports instead of a shared
// namespace shape.
declare var React: typeof import('react');
declare var ReactDOM: { createRoot(el: Element): { render(node: React.ReactNode): void } };
