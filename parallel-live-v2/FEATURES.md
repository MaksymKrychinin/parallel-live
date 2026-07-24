# Parallel Live v2 — Feature Inventory

## Reference: the real "Parallel Live" app

The commercial app this prop imitates ships: AI-simulated viewers reacting
in real time, likes/comments/messages from virtual fans, viewer counts up
to 100k, fan gifts, built-in clip recording and sharing, and streak-style
gamification. Everything in that list has an equivalent here.

## Current features

### On-stream simulation
- Viewer count random walk within configurable bounds; follower growth
  with "just followed!" toasts; auto-climbing likes
- Ambient chat comments from generic name/message pools (EN/RU), some
  carrying **MOD/VIP badges**
- **Ambient floating hearts** (audience heart stream), plus tap-to-heart
  and double-tap-to-like
- Cash donations on a schedule and on manual triggers: tiered banners,
  pinned donor comment with playful dares, balance count-up, goal bar that
  grows ×1.5 when reached, confetti, chime + haptics, delayed host reply
- Flying fan gifts (8-item pool, common/rare/epic tiers)
- Raids, join toasts, connection-quality flicker, session timer
- **Milestone celebrations**: gold banner + confetti when viewers, likes
  or followers organically cross 1k/5k/10k/.../10m (config jumps such as
  quick start are ignored)
- Top-donor leaderboard + pinned top-donor bar
- **Timed battle (PK) rounds**: 3-minute countdown over the meter, WIN /
  LOSE flash at zero (confetti on a win), opponent resets each round

### Director controls
- Profile: name, avatar, verified, trending, camera/custom background
- Audience: viewer/like bases and bounds, chill/hype/viral intensity,
  post-a-comment button, **🌊 Hype wave** (staged ~4s crowd surge),
  **scripted comments** — type any message and send it as a named viewer
  or as a host reply
- Money: goal, currency, balance/leaderboard visibility, +2/+10/+50/+200
  triggers, gift trigger row
- Battle: mode toggle, opponent name, opponent donation triggers
- More: effect strength, sound/haptics/watermark/mic-reactive toggles,
  day streak readout, named presets, reset
- Quick start ("make me famous"), clean capture mode, fullscreen,
  in-browser clip recording, share, EN/RU language

### Platform
- No build step (CDN React + Babel Standalone), static-server deployable,
  config persisted to localStorage (same keys as v1), strict-TypeScript
  checked via `npm run typecheck`

## Feature log for this iteration

| Feature | Kind | Where |
| --- | --- | --- |
| Ambient floating hearts | gap vs. real IG Live | `AmbientHeartSimulator` (simulators.ts), `heartMs` pacing per intensity |
| MOD/VIP comment badges | new | `CommentFactory.rollBadge()`, `.commentBadge` CSS |
| Scripted comments (viewer/host) | new | `actions.postCustomComment/postHostComment`, Audience section composer |
| 🌊 Hype wave | new | `HypeWaveService`, Audience section button |
| Milestone celebrations | gamification parity | `MilestoneService`, `MILESTONE_THRESHOLDS`, gold `.milestoneBanner` |
| Timed battle rounds | new | `BattleClock`, `#battleTimer` + `#battleResult` UI/CSS |

Supporting refactor: all comment construction (ids, pools, badges) was
centralized into `CommentFactory`, now used by the ambient comment tick,
mic reaction bursts, donation host replies and the director panel sends.

## Second feature wave

| Feature | Where |
| --- | --- |
| iOS "Liquid Glass" settings sheet | frosted-glass override layer at the end of `style.css` (segmented tabs, grouped toggle cards, iOS switches/slider, glass capsule buttons) |
| Custom avatar photo | `AvatarService` (canvas downscale → data URL in `config.avatarImage`), Profile section upload/remove, host chip + battle panel render it |
| 5 built-in presets | `BUILTIN_PRESETS` in constants, seeded via `PresetRepository.seedIfEmpty` on first run (empty store only, so deletes stick): 🌱 Starter, 🎯 Rising Star, 💎 Big Streamer, ⚔️ Battle Night, 🎬 Chill IRL |
| Invisible tap zones (2×2 / 3×3) | `TapZoneService` + `config.tapZoneSetups`; each zone is **donation** mode (fires a donation with that zone's dare line) or **comment** mode (posts a viewer comment from its list); per-zone preset library (Dares / Agree / Disagree / Compliments me / Compliments her / Hype / Questions) + free-text editor in the Money section; background taps route to zones instead of double-tap-like while enabled |
| Platform skins | `config.platform` → `data-platform` on `#app`; Instagram (default), TikTok, Twitch, YouTube themes re-tint the avatar ring, LIVE pill, goal fill, accents and chat-row shapes via CSS variables; picker in Profile |
| Audience tone | `config.audienceTone` (Mixed / Hype / Happy / Flirty / Funny / Curious / Hater) drives which message pool `CommentFactory.ambient()` draws from, EN+RU pools; picker in Audience |

## Third wave: authentic platform chrome

- **Instagram-accurate base layout** (built against a real IG Live screenshot):
  bare avatar + name + caret top-left, LIVE pill / viewer pill / ✕ clustered
  top-right, bubble-less two-line comments (avatar, bold name, message) over
  the video, outlined "Comment" composer with inline gift/share/heart, hearts
  rising along the right edge, and the "Buy a badge to support {name}" row
  whose Buy button fires a real donation. The follower chip and vertical side
  rail were removed (no real platform has them).
- **TikTok skin**: dark identity pill with cyan/pink ring avatar and pink
  Follow chip, bubbled chat rows with dim names, borderless input.
- **Twitch skin**: purple accents, avatar-less inline `name: message` chat
  with per-user colored names, boxy input, red LIVE tag.
- **YouTube skin**: red accents, Subscribe chip, plain inline chat with small
  avatars and dim names, pill input.
- **Show donation message on banner** (Money toggle, on by default): the
  donation's dare/message renders big and gold on the banner itself
  («kiss him»), not just in the pinned comment row.

## Fourth wave: platform-accuracy corrections

- **Real verification seal**: the plain blue-circle ✔ was replaced with an
  inline scalloped-seal SVG (matching Instagram's actual badge shape),
  tinted per platform via `currentColor` (IG blue, TikTok cyan, Twitch
  purple, YouTube grey).
- **True Twitch mobile layout**: rebuilt to match the real app instead of
  overlaying chat on the camera — a video band across the top (~31dvh),
  channel-info row below it (purple Follow chip, red presence-dot viewer
  count), then a solid `#0e0e10` chat panel and a boxy dark message bar.
  Hearts float only over the video band.

## Fifth wave: platform-correct donations, show tooling, new stream features

### Platform-correct donation presentation
Each cash donation now reads like that platform's own money moment, driven
by `config.amount`/`message` carried structurally on `CommentItem`/
`BannerItem` (no more parsing English text back apart):
- **Instagram**: comment row reads "bought a badge 💕💕" (hearts scale with
  tier, no amount — matches the real app), banner is a pink badge callout.
- **Twitch**: "cheered 1,500 Bits" (amount ×100), purple banner with a gem icon.
- **TikTok**: banner becomes a named gift toast (🌹/💎/🚀 by tier).
- **YouTube**: donations render as a full-width colored **Super Chat card**
  in the chat feed itself (blue/yellow/orange by tier), not an inline row.
- **TikTok viewer avatar stack** (3 stable colored dots, top-right) and a
  **YouTube 👍 like chip** next to the viewer pill — both CSS-gated by
  `data-platform`, no new engine state.

### Director power tools
- **Show timeline**: script events (donation/raid/gift/hype wave/comment)
  at time offsets, then ▶ Run / ⏹ Stop on cue. `ShowTimeline` service
  delegates every step to the existing DonationService/RaidService/
  GiftService/HypeWaveService/CommentFactory, so a scripted moment is
  indistinguishable from an organic one. Steps travel with presets.
- **Tap-zone rehearsal overlay**: a labeled, dashed grid appears over the
  video while the director panel is open and zones are armed, showing each
  zone's number and mode (💸/💬) — invisible again the moment the panel
  closes.
- **Custom commenter names**: a free-text pool (`config.customNames`,
  one per line) mixed 50/50 with the built-in names when non-empty.
- **Settings export/import**: the full config (minus avatar photos) plus
  every named preset round-trips through the clipboard as one JSON blob —
  `SettingsPortability` service, buttons in More.

### New show features
- **Poll sticker**: a drifting two-option vote card (own `PollDriftSimulator`
  ambient tick), IG/TikTok-question-sticker styled, toggle + question/option
  fields in Audience.
- **Follower goal bar**: a second, slimmer goal bar under the donation goal
  bar, same ×1.5-growth-on-reach rule as donations (`FollowerGoalWatcher`).
- **Battle upgrades**: selectable round length (60/180/300s, was a fixed
  180s), a live series score (`2–1`) shown both in the panel and on-stream,
  and an opponent avatar photo upload (`AvatarService` now takes a
  host/opponent target).
- **"Starting soon" countdown**: a full-screen overlay counts down from a
  chosen number of seconds, then clears and fires a hype wave so the crowd
  is "already there" the instant it lifts.

### Fixes
- **Boot splash**: static HTML inside `#root` (spinner + "Going live…")
  covers the gap between first paint and Babel finishing its in-browser
  compile, so an early tap on the gear button can no longer silently do
  nothing.
- **iOS switch pills**: the generic field styling (44px min-height, .85rem
  radius) was leaking onto checkboxes, turning them into tall rounded blobs
  instead of true 49×30 pills with a centered knob — reset explicitly.
- **Battle avatar photo sizing**: the opponent side of the battle panel had
  no matching `.avatarImg` size rule (only the host side did), so an
  opponent photo would have rendered unsized — fixed to share the rule.

## Verification status

Everything above passes `npm run typecheck` (strict). The visual/browser
pass for this wave is still pending — the Claude Chrome extension was
disconnected for the whole session, so nothing here has been screenshotted.
Worth a deliberate look next time Chrome is available: the Super Chat card
colors, the timeline editor's compact row layout, the poll sticker's
placement inside `#topChrome`, the tap-zone rehearsal grid alignment over
the video, and the countdown overlay's full-screen cover.

## Backlog ideas (not implemented)

- Optional PWA manifest + service worker for installable offline use
- Production (non-development) CDN React builds for phone performance
- Best-of-N battle series auto-stop (currently rounds repeat indefinitely
  while battle mode stays on)
