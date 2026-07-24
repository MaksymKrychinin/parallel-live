// Every piece of static data the app runs on: storage keys, pacing presets,
// pools, default config. Zero dependencies on other files — everything else
// depends on this, directly or transitively.

export const CONFIG_STORAGE_KEY = 'parallelLiveConfig'; // same key as v1 on purpose — saved settings carry over
export const PRESETS_STORAGE_KEY = 'parallelLivePresets';
export const STREAK_STORAGE_KEY = 'parallelLiveStreak';

// How fast everything happens per intensity. Gift pacing is deliberately
// faster/more casual than cash donations — gifts are background flair,
// cash stays the "big moment".
export const INTENSITY_PRESETS: Record<Intensity, IntensityPreset> = {
  chill: { commentMs: [4000, 8000], donationMs: [20000, 40000], donationAmt: [1, 20], volatility: 5, viewerIntervalMs: [3000, 6000], raidMs: [45000, 90000], raidSize: [5, 40], followerIntervalMs: [8000, 15000], likeIntervalMs: [2000, 4000], likeStep: [1, 5], giftMs: [6000, 14000], heartMs: [2500, 6000] },
  hype: { commentMs: [1500, 3500], donationMs: [8000, 16000], donationAmt: [2, 80], volatility: 20, viewerIntervalMs: [2000, 4000], raidMs: [20000, 40000], raidSize: [10, 80], followerIntervalMs: [4000, 8000], likeIntervalMs: [800, 2000], likeStep: [3, 12], giftMs: [3000, 7000], heartMs: [1000, 2500] },
  viral: { commentMs: [600, 1500], donationMs: [3000, 8000], donationAmt: [5, 300], volatility: 60, viewerIntervalMs: [1000, 2500], raidMs: [10000, 20000], raidSize: [20, 200], followerIntervalMs: [2000, 4000], likeIntervalMs: [300, 900], likeStep: [8, 30], giftMs: [1200, 3000], heartMs: [350, 1000] },
};

export const MAX_COMMENT_NODES = 40;
export const HEART_LIFETIME_MS = 2000;
export const HEART_EMOJIS = ['❤️', '💖', '💕', '🧡', '💛'];
export const DONATION_ICON = '🎁';

// Gift names are short, deliberately language-agnostic labels — the emoji
// carries the flavor, so they are not part of the i18n dictionaries.
export const GIFT_POOL: GiftDef[] = [
  { key: 'rose', emoji: '🌹', name: 'Rose', tier: 'common' },
  { key: 'heart', emoji: '💖', name: 'Heart', tier: 'common' },
  { key: 'star', emoji: '⭐', name: 'Star', tier: 'common' },
  { key: 'diamond', emoji: '💎', name: 'Diamond', tier: 'rare' },
  { key: 'crown', emoji: '👑', name: 'Crown', tier: 'rare' },
  { key: 'rocket', emoji: '🚀', name: 'Rocket', tier: 'epic' },
  { key: 'unicorn', emoji: '🦄', name: 'Unicorn', tier: 'epic' },
  { key: 'fireworks', emoji: '🎆', name: 'Fireworks', tier: 'epic' },
];
export const GIFT_FLIGHT_SECONDS: Record<GiftTier, number> = { common: 2.4, rare: 3, epic: 3.6 };

export const DONATION_BANNER_MS: Record<DonationTier, number> = { 'tier-small': 3200, 'tier-medium': 4000, 'tier-large': 5200 };
export const RAID_BANNER_MS = 4000;
export const BANNER_EXIT_MS = 400;
export const CONFETTI_LIFETIME_MS = 3500;

export const CHIME_NOTES: Record<DonationTier, number[]> = {
  'tier-small': [880],
  'tier-medium': [659.25, 987.77],
  'tier-large': [523.25, 659.25, 783.99, 1046.5],
};
export const CHIME_NOTE_DUR: Record<DonationTier, number> = { 'tier-small': 0.25, 'tier-medium': 0.4, 'tier-large': 0.55 };

export const HAPTIC_PATTERNS: Record<DonationTier, number[]> = {
  'tier-small': [20],
  'tier-medium': [30, 30, 30],
  'tier-large': [50, 40, 50, 40, 90],
};

// Each fake commenter name hashes deterministically to one of these colors,
// so a given fake user reads the same color for the whole session.
export const NAME_COLORS: string[] = [
  '#FF0000', '#0000FF', '#008000', '#B22222', '#FF7F50', '#9ACD32',
  '#FF4500', '#2E8B57', '#DAA520', '#D2691E', '#5F9EA0', '#1E90FF',
  '#FF69B4', '#8A2BE2', '#00C08B',
];

export const CONFETTI_COLORS: string[] = ['#ffd166', '#ec4899', '#7c3aed', '#22d3ee', '#4ade80'];

// Viewer/like/follower counts crossing one of these (upward, one step at a
// time) trigger a milestone celebration. Multi-step jumps — quick start,
// preset loads — pass silently; they're configuration, not achievement.
export const MILESTONE_THRESHOLDS: number[] = [1000, 5000, 10000, 50000, 100000, 500000, 1000000, 5000000, 10000000];

// Platform-flavored donation presentation, keyed by the same DonationTier
// every banner/comment already carries — no new tiering system, just a
// different label per platform for the identical underlying amount.
export const TIKTOK_DONATION_GIFTS: Record<DonationTier, { emoji: string; label: string }> = {
  'tier-small': { emoji: '🌹', label: 'a Rose' },
  'tier-medium': { emoji: '💎', label: 'a Diamond' },
  'tier-large': { emoji: '🚀', label: 'a Rocket' },
};

export const INSTAGRAM_BADGE_HEARTS: Record<DonationTier, string> = {
  'tier-small': '💕',
  'tier-medium': '💕💕',
  'tier-large': '💕💕💕',
};

// YouTube Super Chat's own color-by-amount convention, simplified to our
// three tiers (real YouTube has ~7 amount bands with distinct colors).
export const SUPERCHAT_TIER_COLORS: Record<DonationTier, string> = {
  'tier-small': '#1565c0', // blue
  'tier-medium': '#f9a825', // yellow
  'tier-large': '#e65100', // orange/red
};

// Which output each zone-preset produces. The message pools and labels
// themselves live in the i18n dicts (they're user-facing generated text);
// applying a preset snapshots the current language's pool into the zone.
export const ZONE_PRESET_MODES: Record<ZonePresetKey, TapZoneMode> = {
  dares: 'donation',
  agree: 'comment',
  disagree: 'comment',
  complimentsMe: 'comment',
  complimentsGirl: 'comment',
  hype: 'comment',
  questions: 'comment',
};

// Default setups for the 9 invisible tap zones (a 2x2 grid uses the
// first 4). Seeded in English — applying a zone preset from the panel
// re-fills from the currently selected language.
export const DEFAULT_TAP_ZONE_SETUPS: TapZoneSetup[] = [
  { mode: 'donation', messages: ['kiss him', 'hug him', 'blow a kiss'] },
  { mode: 'comment', messages: ['so true', 'facts 💯', 'agreed 100%', 'exactly!!'] },
  { mode: 'comment', messages: ['LETS GOOO', '🔥🔥🔥', 'SHEESH', 'W W W'] },
  { mode: 'comment', messages: ["you're literally the best streamer", 'your content is elite', 'so talented fr'] },
  { mode: 'donation', messages: ['dance for 10 sec', 'do a little spin', 'sing a line'] },
  { mode: 'comment', messages: ['nah that’s not true', 'disagree tbh', 'cap 🧢'] },
  { mode: 'comment', messages: ['she’s gorgeous 😍', 'queen energy 👑', 'she’s literally glowing'] },
  { mode: 'comment', messages: ['where are you from?', 'what camera is this?', 'how long have you been streaming?'] },
  { mode: 'donation', messages: ['wave to the camera', 'smile for us', 'give chat a shoutout'] },
];

export const DEFAULT_CONFIG: Config = {
  language: 'en',
  streamerName: 'yourname',
  avatarEmoji: '🧑‍🎤',
  avatarImage: null,
  platform: 'instagram',
  audienceTone: 'combined',
  showDonationText: true,
  tapZonesEnabled: false,
  tapZoneGrid: 4,
  tapZoneSetups: DEFAULT_TAP_ZONE_SETUPS,
  currency: '$',
  donationGoal: 500,
  intensity: 'hype',
  cameraBg: false,
  soundOn: true,
  hapticsOn: true,
  balanceVisible: true,
  viewerBase: 180,
  viewerMin: 50,
  viewerMax: 5000,
  likeBase: 500,
  balance: 0,
  raisedTowardGoal: 0,
  followerBase: 30,
  effectStrength: 70,
  leaderboardVisible: false,
  watermarkVisible: false,
  battleMode: false,
  opponentName: 'rival_streamer',
  opponentAvatar: '🎮',
  verified: false,
  trending: false,
  micReactive: false,
  showTimeline: [],
  customNames: [],
  followerGoal: 1000,
  followerGoalVisible: false,
  battleRoundSeconds: 180,
  opponentAvatarImage: null,
  pollEnabled: false,
  pollQuestion: 'Who wins tonight?',
  pollOptionA: 'Me 🔥',
  pollOptionB: 'Them 💀',
};

// Settings worth saving/loading as a named preset. Deliberately excludes
// session-only numbers (balance, raisedTowardGoal), permission-backed
// toggles (cameraBg, micReactive — a permission grant can't travel with
// a preset), and avatarImage (a data URL would bloat every preset).
export const PRESET_KEYS: Array<keyof Config> = [
  'language', 'streamerName', 'avatarEmoji', 'currency', 'donationGoal',
  'intensity', 'soundOn', 'hapticsOn', 'balanceVisible', 'viewerBase',
  'viewerMin', 'viewerMax', 'likeBase',
  'followerBase', 'effectStrength', 'leaderboardVisible', 'watermarkVisible',
  'battleMode', 'opponentName', 'opponentAvatar', 'verified', 'trending',
  'platform', 'audienceTone', 'showDonationText',
  'tapZonesEnabled', 'tapZoneGrid', 'tapZoneSetups',
  'showTimeline', 'customNames', 'followerGoal', 'followerGoalVisible',
  'battleRoundSeconds', 'pollEnabled', 'pollQuestion', 'pollOptionA', 'pollOptionB',
];

// Five ready-made profiles, seeded into localStorage on first run (only
// when the preset store is empty, so deleting or overwriting them sticks).
// After seeding they are ordinary presets — loadable, editable, deletable.
export const BUILTIN_PRESETS: Record<string, Partial<Config>> = {
  '🌱 Starter': {
    intensity: 'chill', donationGoal: 100,
    viewerBase: 80, viewerMin: 30, viewerMax: 300,
    likeBase: 400, followerBase: 150,
    verified: false, trending: false, leaderboardVisible: false,
    battleMode: false, effectStrength: 60,
  },
  '🎯 Rising Star': {
    intensity: 'hype', donationGoal: 1000,
    viewerBase: 1200, viewerMin: 500, viewerMax: 4000,
    likeBase: 150000, followerBase: 25000,
    verified: false, trending: true, leaderboardVisible: true,
    battleMode: false, effectStrength: 70,
  },
  '💎 Big Streamer': {
    intensity: 'viral', donationGoal: 5000,
    viewerBase: 25000, viewerMin: 12000, viewerMax: 60000,
    likeBase: 2500000, followerBase: 500000,
    verified: true, trending: true, leaderboardVisible: true,
    battleMode: false, effectStrength: 80,
  },
  '⚔️ Battle Night': {
    intensity: 'hype', donationGoal: 2000,
    viewerBase: 3000, viewerMin: 1200, viewerMax: 9000,
    likeBase: 400000, followerBase: 80000,
    verified: true, trending: false, leaderboardVisible: true,
    battleMode: true, opponentName: 'rival_streamer', effectStrength: 75,
  },
  '🎬 Chill IRL': {
    intensity: 'chill', donationGoal: 300,
    viewerBase: 350, viewerMin: 120, viewerMax: 1200,
    likeBase: 20000, followerBase: 5000,
    verified: false, trending: false, leaderboardVisible: false,
    battleMode: false, watermarkVisible: true, effectStrength: 40,
  },
};
