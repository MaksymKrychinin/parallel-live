// The one bridge between the framework-free engine and React — and the
// fork point between the two ways this app boots (see main.tsx):
//
//   - EngineProvider: the normal, host path. Constructs a StreamEngine once,
//     starts it after the tree has mounted (so DOM attach points — the
//     camera <video>, the app root — already exist) and disposes it on
//     unmount.
//   - RemoteProvider: the viewer path (?watch=<id> links). No StreamEngine,
//     no simulation, no localStorage — just an AppSnapshot store fed by
//     whatever the host's RemoteViewerHost broadcasts over the DataChannel,
//     paired with a no-op Actions object (the viewer is watch-only) and a
//     minimal AppEngineSurface (fullscreen still works locally; background
//     is a no-op since camera/custom media can't be relayed — see
//     ViewerApp.tsx for why).
//
// Either way, useApp() hands every descendant component the exact same
// shape: the snapshot, the resolved i18n dict, derived values and the
// actions facade — which is what lets every dumb renderer in stream/ work
// completely unchanged in both modes.
import { clamp } from '../core/format';
import { dictFor } from '../data/i18n';
import { StreamEngine } from '../engine/StreamEngine';

const EngineContext = React.createContext<IStreamEngine | null>(null);
const RemoteContext = React.createContext<RemoteContextValue | null>(null);

export function EngineProvider(props: { children: React.ReactNode }): JSX.Element {
  const engineRef = React.useRef<IStreamEngine | null>(null);
  if (!engineRef.current) engineRef.current = new StreamEngine();
  const engine = engineRef.current;

  React.useEffect(() => {
    engine.start();
    return () => engine.dispose();
  }, [engine]);

  return React.createElement(EngineContext.Provider, { value: engine }, props.children);
}

export function RemoteProvider(props: RemoteProviderProps): JSX.Element {
  const value = React.useMemo<RemoteContextValue>(
    () => ({ snapshotStore: props.snapshotStore, engineSurface: props.engineSurface }),
    [props.snapshotStore, props.engineSurface]
  );
  return React.createElement(RemoteContext.Provider, { value }, props.children);
}

function computeDerived(config: Config, live: LiveState): Derived {
  const leaderboardTop5 = Object.keys(live.donorTotals)
    .map((name) => ({ name, total: live.donorTotals[name] }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const goal = Math.max(config.donationGoal, 0);
  const goalPct = goal > 0 ? clamp((config.raisedTowardGoal / goal) * 100, 0, 100) : 0;

  const totalBattleMoney = config.balance + live.opponentBalance;
  const battleMeterPct = totalBattleMoney > 0 ? (config.balance / totalBattleMoney) * 100 : 50;

  const followerGoal = Math.max(config.followerGoal, 0);
  const followerGoalPct = followerGoal > 0 ? clamp((live.followerCount / followerGoal) * 100, 0, 100) : 0;

  const pollTotal = live.pollVotes[0] + live.pollVotes[1];
  const pollPctA = pollTotal > 0 ? (live.pollVotes[0] / pollTotal) * 100 : 50;

  return { leaderboardTop5, goalPct, battleMeterPct, followerGoalPct, pollTotal, pollPctA };
}

// A fully-typed no-op stand-in for the whole Actions surface — every
// member just does nothing. A Proxy (rather than hand-listing 70-odd
// methods) means this can never drift out of sync as Actions grows: any
// property read returns a no-op function, satisfying the interface at
// both the type level (the Proxy constructor is typed to return exactly
// what's handed to it) and at runtime. Built once, module-level — it's
// stateless, so every remote-mode render reuses the same instance.
const NOOP_ACTIONS: Actions = new Proxy({} as Actions, { get: () => () => {} });

export function useApp(): AppView {
  const engine = React.useContext(EngineContext);
  const remote = React.useContext(RemoteContext);
  if (!engine && !remote) {
    throw new Error('useApp() must be called from a descendant of EngineProvider or RemoteProvider');
  }

  const store = engine ? engine.store : (remote as RemoteContextValue).snapshotStore;
  const snapshot = React.useSyncExternalStore(store.subscribe, store.get);
  const { config, live } = snapshot;
  const t = dictFor(config.language);

  const derived = React.useMemo<Derived>(
    () => computeDerived(config, live),
    [
      live.donorTotals, config.donationGoal, config.raisedTowardGoal, config.balance, live.opponentBalance,
      live.followerCount, config.followerGoal, live.pollVotes,
    ]
  );

  const actions = engine ? engine.actions : NOOP_ACTIONS;
  const engineSurface: AppEngineSurface = engine || (remote as RemoteContextValue).engineSurface;

  return { config, live, t, derived, actions, engine: engineSurface };
}

// Count "bump" pulse: React can't restart a CSS animation via a props diff
// when the class name doesn't change, so this stays an imperative
// remove/reflow/re-add whenever the watched value changes.
export function useBumpCount<T extends HTMLElement>(ref: { current: T | null }, value: unknown): void {
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('bump');
    void el.offsetWidth; // force reflow so re-adding restarts the animation
    el.classList.add('bump');
  }, [value]);
}
