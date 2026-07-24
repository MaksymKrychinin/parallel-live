// Lets other people watch this exact stream live, from their own device —
// a read-only mirror, not a second copy of the simulation. Uses PeerJS
// (loaded from CDN) purely to set up a direct WebRTC connection: its free
// public cloud broker only ever sees a one-time handshake between this
// device and each viewer's device, never the stream data itself, which
// flows peer-to-peer over the resulting DataChannel (state) and, while the
// camera is on, a parallel MediaConnection (video) for as long as sharing
// stays on. Custom image/video backgrounds still don't relay — only the
// live camera does, since it's the one background source that's an actual
// live MediaStream rather than a local file/object URL.
//
// Broadcasting uses its own window.setInterval (not the shared
// Scheduler) because sharing must start/stop repeatedly within one
// session, and Scheduler.every() intentionally has no per-timer cancel —
// the same reasoning MicReactivity/ScreenRecorder already use for their
// own start/stop-able sampling and elapsed-seconds timers.
import { dictFor } from '../data/i18n';

const BROADCAST_INTERVAL_MS = 500;

export class RemoteViewerHost implements IRemoteViewerHost {
  private peer: PeerJSPeer | null = null;
  private connections: PeerJSDataConnection[] = [];
  private broadcastTimer: number | null = null;
  private cameraStream: MediaStream | null = null;
  private mediaCalls = new Map<string, PeerJSMediaConnection>();

  constructor(
    private store: IAppStore,
    private scheduler: IScheduler,
    private toasts: IToastService,
    private background: IBackgroundController
  ) {
    // Registered once, up front (not just while sharing is live), so a
    // camera toggle that happens before the very first "Start viewer
    // link" tap doesn't get missed.
    this.background.onCameraStreamChange((stream) => this.handleCameraStreamChange(stream));
  }

  start(): void {
    if (this.peer) return; // already starting/live

    const t = this.dict();
    if (!window.isSecureContext) {
      this.toasts.showStatus(t.toasts.remoteNeedsHttps);
      return;
    }
    if (typeof Peer === 'undefined') {
      this.toasts.showStatus(t.toasts.remoteNoSupport);
      return;
    }

    this.store.patchLive({ remoteSharingStatus: 'starting' });

    let peer: PeerJSPeer;
    try {
      peer = new Peer();
    } catch {
      this.store.patchLive({ remoteSharingStatus: 'error' });
      this.toasts.showStatus(this.dict().toasts.remoteCouldNotStart);
      return;
    }
    this.peer = peer;

    peer.on('open', (id) => {
      const link = location.origin + location.pathname + '?watch=' + encodeURIComponent(id);
      this.store.patchLive({ remoteWatchLink: link, remoteSharingStatus: 'live' });
      this.startBroadcasting();
    });

    peer.on('connection', (conn) => this.handleIncomingConnection(conn));

    peer.on('error', () => {
      this.store.patchLive({ remoteSharingStatus: 'error' });
      this.toasts.showStatus(this.dict().toasts.remoteCouldNotStart);
    });

    peer.on('disconnected', () => {
      this.store.patchLive({ remoteSharingStatus: 'error' });
    });
  }

  stop(): void {
    if (this.broadcastTimer != null) {
      window.clearInterval(this.broadcastTimer);
      this.broadcastTimer = null;
    }
    this.connections.forEach((conn) => {
      try { conn.close(); } catch { /* already gone */ }
    });
    this.connections = [];
    this.closeAllMediaCalls();
    if (this.peer) {
      try { this.peer.destroy(); } catch { /* already gone */ }
      this.peer = null;
    }
    this.store.patchLive({ remoteSharingStatus: 'off', remoteWatchLink: null, remoteViewerCount: 0 });
  }

  copyLink(): void {
    const link = this.store.get().live.remoteWatchLink;
    if (!link) return;
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      this.toasts.showStatus(this.dict().toasts.remoteLinkCouldNotCopy);
      return;
    }
    navigator.clipboard.writeText(link)
      .then(() => this.toasts.showStatus(this.dict().toasts.remoteLinkCopied, 2500))
      .catch(() => this.toasts.showStatus(this.dict().toasts.remoteLinkCouldNotCopy));
  }

  private handleIncomingConnection(conn: PeerJSDataConnection): void {
    conn.on('open', () => {
      this.connections.push(conn);
      this.store.patchLive({ remoteViewerCount: this.connections.length });
      conn.send(this.store.get()); // catch this viewer up immediately, don't wait for the next tick
      // Camera might already be on when this viewer joins — start sending
      // them video right away rather than waiting for the next toggle.
      if (this.cameraStream) this.callViewer(conn.peer, this.cameraStream);
    });
    conn.on('close', () => this.dropConnection(conn));
    conn.on('error', () => this.dropConnection(conn));
  }

  private dropConnection(conn: PeerJSDataConnection): void {
    const before = this.connections.length;
    this.connections = this.connections.filter((c) => c !== conn);
    if (this.connections.length !== before) {
      this.store.patchLive({ remoteViewerCount: this.connections.length });
    }
    this.closeMediaCall(conn.peer);
  }

  private startBroadcasting(): void {
    this.broadcastTimer = window.setInterval(() => {
      const snapshot = this.store.get();
      this.connections.forEach((conn) => {
        if (conn.open) conn.send(snapshot);
      });
    }, BROADCAST_INTERVAL_MS);
  }

  /** Camera turned on/off — (re)call every currently-connected viewer, or
      hang up on all of them if it just turned off. Placing a fresh call
      per viewer (rather than trying to swap the track on an existing
      one) keeps this simple; a camera toggle is rare enough that the
      brief re-negotiation is unnoticeable. */
  private handleCameraStreamChange(stream: MediaStream | null): void {
    this.cameraStream = stream;
    if (!this.peer) return; // not sharing yet — just remember the stream for later

    this.closeAllMediaCalls();
    if (stream) {
      this.connections.forEach((conn) => {
        if (conn.open) this.callViewer(conn.peer, stream);
      });
    }
  }

  private callViewer(viewerId: string, stream: MediaStream): void {
    if (!this.peer) return;
    try {
      const call = this.peer.call(viewerId, stream);
      this.mediaCalls.set(viewerId, call);
      call.on('close', () => this.mediaCalls.delete(viewerId));
      call.on('error', () => this.mediaCalls.delete(viewerId));
    } catch {
      // A dropped call here only costs that one viewer their video feed —
      // the data sync (comments, counts, donations) is unaffected.
    }
  }

  private closeMediaCall(viewerId: string): void {
    const call = this.mediaCalls.get(viewerId);
    if (call) {
      try { call.close(); } catch { /* already gone */ }
      this.mediaCalls.delete(viewerId);
    }
  }

  private closeAllMediaCalls(): void {
    this.mediaCalls.forEach((call) => {
      try { call.close(); } catch { /* already gone */ }
    });
    this.mediaCalls.clear();
  }

  private dict(): LanguageDict {
    return dictFor(this.store.get().config.language);
  }
}
