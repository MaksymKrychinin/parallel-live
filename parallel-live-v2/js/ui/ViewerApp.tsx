// Viewer-side boot entry (mounted instead of <App /> when the page
// loads with a `?watch=<hostId>` link — see main.tsx). Owns the PeerJS
// connection lifecycle: connects to the host's Peer, feeds every incoming
// AppSnapshot into a local ObservableStore, and wraps the SAME StreamView
// used on the host in RemoteProvider so every existing dumb renderer
// (LiveOverlay, CommentsFeed, EffectLayers, ...) works completely
// unchanged — a viewer is a read-only mirror, not a second simulation.
//
// The host's camera feed rides alongside the data connection as a separate
// PeerJS media call (see RemoteViewerHost.ts) — ViewerBackgroundBridge below
// receives it and feeds it into the very same #cameraFeed <video> element
// VideoBackground.tsx already renders, so it lights up exactly when the
// synced live.backgroundMode says 'camera', no extra plumbing needed there.
// Custom image/video backgrounds still don't relay — those are a local
// file/object URL on the host's device, not a live stream, so the viewer
// falls back to the gradient whenever backgroundMode isn't 'camera'.
import { useApp, RemoteProvider } from './AppContext';
import { StreamView } from './stream/StreamView';
import { AppStore } from '../engine/AppStore';
import { FullscreenService } from '../engine/FullscreenService';
import { ObservableStore } from '../core/store';
import { DEFAULT_CONFIG } from '../data/constants';

type ViewerStatus = 'connecting' | 'connected' | 'lost';

/**
 * The viewer's stand-in for BackgroundController. Every real background
 * action (camera toggle, custom file, clear) is a no-op — a viewer never
 * triggers those, there's no Profile section in its UI — except
 * attachVideoElement, which is real: it's how the incoming camera stream
 * (once a call arrives) actually gets onto the screen. setIncomingStream
 * isn't part of IBackgroundController; ViewerRoot holds this concrete
 * class directly (not just the interface) so it can call that one extra
 * method when PeerJS hands over a stream.
 */
class ViewerBackgroundBridge implements IBackgroundController {
  private videoElement: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;

  attachVideoElement(el: HTMLVideoElement | null): void {
    this.videoElement = el;
    this.applyStream();
  }

  setIncomingStream(stream: MediaStream | null): void {
    this.stream = stream;
    this.applyStream();
  }

  applyPersistedCameraPreference(): void {}
  setCameraEnabled(): void {}
  setCustomFile(): void {}
  clearCustom(): void {}
  onCameraStreamChange(): void {}

  dispose(): void {
    this.stream = null;
    if (this.videoElement) this.videoElement.srcObject = null;
  }

  private applyStream(): void {
    if (!this.videoElement) return;
    this.videoElement.srcObject = this.stream;
    if (this.stream) {
      this.videoElement.style.transform = 'scaleX(-1)'; // match the host's selfie mirror
      const playing = this.videoElement.play();
      if (playing && playing.catch) playing.catch(() => {});
    }
  }
}

/** A valid, fully-shaped default AppSnapshot, built the same way the real
    AppStore builds one — avoids hand-duplicating LiveState's ~30 fields
    (and staying in sync with it) just to seed the viewer's local store
    before the first real snapshot arrives. Never started, never wired
    into anything else; only its initial snapshot is used. */
function defaultSnapshot(): AppSnapshot {
  return new AppStore(DEFAULT_CONFIG, 0, []).get();
}

function ViewerStatusOverlay(props: { status: 'connecting' | 'lost' }): JSX.Element {
  const { t } = useApp();
  return (
    <div id="viewerStatusOverlay">
      <div id="bootRing"></div>
      <div id="viewerStatusText">
        {props.status === 'connecting' ? t.viewerConnecting : t.viewerStreamEnded}
      </div>
    </div>
  );
}

function ViewerShell(props: { status: ViewerStatus }): JSX.Element {
  const { config, engine } = useApp();
  return (
    <div
      id="app"
      data-platform={config.platform}
      ref={(el: HTMLDivElement | null) => engine.fullscreen.attach(el)}
    >
      <StreamView />
      {props.status !== 'connected' && <ViewerStatusOverlay status={props.status} />}
    </div>
  );
}

export function ViewerRoot(props: { hostId: string }): JSX.Element {
  const [status, setStatus] = React.useState<ViewerStatus>('connecting');

  const storeRef = React.useRef<(IObservableStore<AppSnapshot> & { set(next: AppSnapshot): void }) | null>(null);
  if (!storeRef.current) storeRef.current = new ObservableStore<AppSnapshot>(defaultSnapshot());

  const backgroundBridgeRef = React.useRef<ViewerBackgroundBridge | null>(null);
  if (!backgroundBridgeRef.current) backgroundBridgeRef.current = new ViewerBackgroundBridge();

  const engineSurfaceRef = React.useRef<AppEngineSurface | null>(null);
  if (!engineSurfaceRef.current) {
    engineSurfaceRef.current = { background: backgroundBridgeRef.current, fullscreen: new FullscreenService() };
  }

  React.useEffect(() => {
    let cancelled = false;
    let peer: PeerJSPeer | null = null;
    let conn: PeerJSDataConnection | null = null;

    if (!window.isSecureContext || typeof Peer === 'undefined') {
      setStatus('lost');
      return;
    }

    try {
      peer = new Peer();
    } catch {
      setStatus('lost');
      return;
    }

    peer.on('open', () => {
      if (cancelled || !peer) return;
      conn = peer.connect(props.hostId);
      conn.on('data', (data) => {
        if (cancelled) return;
        setStatus('connected');
        storeRef.current!.set(data as AppSnapshot);
      });
      conn.on('close', () => { if (!cancelled) setStatus('lost'); });
      conn.on('error', () => { if (!cancelled) setStatus('lost'); });
    });

    // The host places a separate media call whenever its camera is on
    // (see RemoteViewerHost.ts) — answer with no stream of our own (this
    // is one-way, viewer never sends video back) and feed whatever
    // arrives into the bridge, which lights up the shared #cameraFeed
    // <video> element the moment live.backgroundMode says 'camera'.
    peer.on('call', (call) => {
      if (cancelled) return;
      call.answer();
      call.on('stream', (stream) => {
        if (!cancelled) backgroundBridgeRef.current!.setIncomingStream(stream);
      });
      call.on('close', () => {
        if (!cancelled) backgroundBridgeRef.current!.setIncomingStream(null);
      });
    });

    peer.on('error', () => { if (!cancelled) setStatus('lost'); });

    return () => {
      cancelled = true;
      backgroundBridgeRef.current!.dispose();
      if (conn) { try { conn.close(); } catch { /* already gone */ } }
      if (peer) { try { peer.destroy(); } catch { /* already gone */ } }
    };
  }, [props.hostId]);

  return (
    <RemoteProvider snapshotStore={storeRef.current} engineSurface={engineSurfaceRef.current}>
      <ViewerShell status={status} />
    </RemoteProvider>
  );
}
