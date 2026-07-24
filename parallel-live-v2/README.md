# Parallel Live v2

A clean-architecture rewrite of the Parallel Live recording/prank prop — a
frontend-only mobile web app that looks like a real platform's live
broadcast UI (Instagram, TikTok, Twitch or YouTube — switchable), with fake
viewers/followers/likes, floating comments, donation banners, a goal bar,
battle mode, leaderboard, raids, gifts, invisible tap zones, a scripted show
timeline, EN/RU, camera/custom background and clean capture mode. Same
zero-build deployment as the original app, but the code is reorganized
around OOP and SOLID principles. See `FEATURES.md` for the full,
continuously-updated feature list and change log.

No backend, no network calls, no build step. React + ReactDOM + Babel
Standalone load from CDN and `.ts`/`.tsx` files are transformed at runtime
in the browser. `localStorage` keys are the same as v1, so saved settings
and presets carry over.

## Running it

```
python3 _dev_server.py 8000     # no-cache dev server, or: npx serve .
```

Open `http://localhost:8000`. For phone testing and the camera/mic/record
features (which need a secure context), deploy to any static host or use a
tunnel — see the v1 README for the full notes; they all still apply.

## Architecture

Three layers, one global namespace (`window.PLV`), no ES modules (classic
scripts in dependency order — see `index.html`):

```
js/
  types.ts            Shared contract (ambient types only; never loaded at runtime)
  data/               Static data: constants, pacing presets, pools, i18n
  core/               Framework-free building blocks:
    format.ts           pure formatters (compact numbers, money, clock, tiers)
    random.ts           RandomSource + IdSequence (injected, testable)
    scheduler.ts        Scheduler — owns every timer, cancels all on dispose
    store.ts            ObservableStore — immutable snapshot + subscribe
    storage.ts          SafeJsonStorage + Config/Preset/Streak repositories
  engine/             The simulation, framework-free:
    AppStore.ts         one snapshot { config, live }; named, pure transitions
    ToastService.ts     status/follow/join toasts with token-guarded auto-clear
    SensoryFeedback.ts  WebAudio chimes + haptics, gesture unlock
    BalanceAnimator.ts  eased count-up for the balance readout
    ConfettiService.ts  confetti bursts
    CommentFactory.ts   builds every chat comment (ids, pools, badges, tone/custom-name mixing)
    DonationService.ts  the full donation choreography
    GiftService.ts      flying fan gifts
    RaidService.ts      raids
    HeartService.ts     tap hearts / double-tap likes
    HypeWaveService.ts  one-tap staged crowd surge
    MilestoneService.ts celebrates viewer/like/follower counts crossing round thresholds
    BattleClock.ts      timed PK rounds, series score, WIN/LOSE flash
    AvatarService.ts    uploaded-photo -> small data-URL avatar (host or opponent)
    TapZoneService.ts   invisible on-stream grid firing scripted donations/comments
    ShowTimeline.ts      runs a scripted sequence of show moments on cue
    FollowerGoalWatcher.ts  follower goal bar's ×1.5-on-reach growth rule
    CountdownService.ts "starting soon" countdown, bursts into a hype wave at zero
    SettingsPortability.ts  export/import the full config + presets via clipboard JSON
    simulators.ts       ambient behaviors (viewer drift, auto comments, poll drift, ...)
    BackgroundController.ts  camera/custom/gradient state machine
    MicReactivity.ts    opt-in mic-reactive audience
    ScreenRecorder.ts   Screen Capture + MediaRecorder clip recording
    ShareService.ts     Web Share / clipboard fallback
    FullscreenService.ts
    SessionClock.ts
    PresetService.ts    named presets
    StreamEngine.ts     composition root: wires everything, exposes actions
  ui/                 Thin React layer (dumb renderers):
    AppContext.tsx      EngineProvider + useApp() via useSyncExternalStore
    stream/             on-stream visuals, grouped by screen region (includes
                        platform-specific rendering — Super Chat cards, tap-zone
                        rehearsal grid, poll sticker, countdown overlay)
    director/           the settings panel, one file per section
  main.tsx            boot
```

### How the pieces relate

- **The engine is framework-free.** `StreamEngine` builds every service and
  starts the simulators; React never owns a timer or a business rule. The
  UI reads one immutable `{ config, live }` snapshot through
  `useSyncExternalStore` and writes only through the `actions` facade.
- **State transitions are pure.** `AppStore` methods are synchronous and
  deterministic; all randomness, timers and browser APIs live in services
  that *call* the store. (This preserves v1's reducer/action-creator split,
  as named methods instead of a switch.)
- **The engine owns all lifecycle timing** for comments, banners, hearts,
  confetti and gifts. Components are dumb renderers and never start their
  own removal timers.
- **Pacing reads live config.** Simulator loops re-read the intensity
  preset before every tick, so switching chill/hype/viral applies on the
  next tick without rebuilding timers (replaces v1's `liveRef` pattern —
  services read the store at fire time, so there are no stale closures by
  construction).

### SOLID, concretely

- **S**: every class has one job (the old `AppContext.tsx` mixed reducer,
  ten simulation loops, WebAudio, camera, mic, recorder, share, presets and
  the React context in one 1300-line file).
- **O**: ambient behaviors implement `IAmbientSimulator`; adding one is a
  new class plus a line in the factory — the engine loop doesn't change.
  Intensities, gifts and i18n are data, not code.
- **L**: services are used strictly through their interfaces in
  `types.ts`; any conforming implementation can stand in.
- **I**: interfaces are narrow (`IToastService`, `IRandomSource`, ...) so
  consumers see only what they use.
- **D**: high-level services depend on abstractions (`IScheduler`,
  `IKeyValueStorage`, `IRandomSource`) injected by the composition root —
  swap in a seeded random or fake clock for tests without touching them.

### Contract changes vs. v1 (deliberate, all internal)

- `state` is now `live`, `state.toast` is `live.statusToast`.
- `useAppState()` is `useApp()`; `refs` is gone — the camera `<video>` and
  app root are attached via `engine.background.attachVideoElement()` /
  `engine.fullscreen.attach()` ref callbacks.
- `derived.presetNames` moved into `live.presetNames` (observable state).
- New `actions.fireRandomDonation()` replaces the UI picking donation
  amounts itself (`pickGiftAmount` in v1).
- Component files are grouped by screen region (`TopHud.tsx`,
  `EffectLayers.tsx`, ...) instead of one file per component; all DOM ids
  and class names are unchanged, which is why v1's `style.css` works as-is.

## Type checking

Babel Standalone only strips types. Real checking is a separate step:

```
npm run typecheck   # tsc -p tsconfig.json --strict, whole js/ tree
```

## Safety/scope notes (unchanged from v1)

The composer input is inert, no real payments or accounts exist, comment
names/messages are generic fictional pools, and the "STAGED · FOR CONTENT"
watermark toggle is available for honest labeling of recordings.
