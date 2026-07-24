// In-browser clip recording: Screen Capture API + MediaRecorder. Capture
// stays entirely on-device and is offered back as a .webm download on stop —
// no server, no upload. getDisplayMedia necessarily pops the browser's own
// screen-share picker; if the user later ends the share from the browser's
// "Stop sharing" affordance instead of our button, the track's onended
// handler routes through the same stop path.
import { dictFor } from '../data/i18n';

export class ScreenRecorder implements IScreenRecorder {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private elapsedTimer: number | null = null;
  private startedAt = 0;
  private disposed = false;

  constructor(private store: IAppStore, private toasts: IToastService) {}

  start(): void {
    if (this.store.get().live.isRecording) return;

    const t = this.dict();
    if (!window.isSecureContext) {
      this.toasts.showStatus(t.toasts.recordNeedsHttps);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || typeof MediaRecorder === 'undefined') {
      this.toasts.showStatus(t.toasts.recordNoSupport);
      return;
    }

    navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      .then((stream) => this.beginCapture(stream))
      .catch((err: any) => {
        const t2 = this.dict();
        this.toasts.showStatus(
          err && err.name === 'NotAllowedError' ? t2.toasts.recordDenied : t2.toasts.recordCouldNotStart
        );
      });
  }

  stop(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop(); // onstop finishes the download + cleanup
    } else {
      this.teardown();
      this.store.patchLive({ isRecording: false, recordingSeconds: 0 });
    }
  }

  dispose(): void {
    this.disposed = true;
    this.teardown();
  }

  // ---- internals -------------------------------------------------------

  private beginCapture(stream: MediaStream): void {
    this.stream = stream;
    this.chunks = [];

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    } catch {
      recorder = new MediaRecorder(stream); // let the browser pick a container
    }
    this.recorder = recorder;

    recorder.ondataavailable = (e: BlobEvent) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };
    recorder.onstop = () => {
      if (!this.disposed) {
        if (this.chunks.length > 0) this.download(this.chunks);
        this.store.patchLive({ isRecording: false, recordingSeconds: 0 });
      }
      this.teardown();
    };

    const videoTrack = stream.getVideoTracks()[0];
    if (videoTrack) videoTrack.onended = () => this.stop();

    this.startedAt = Date.now();
    this.store.patchLive({ isRecording: true, recordingSeconds: 0 });
    this.elapsedTimer = window.setInterval(() => {
      this.store.patchLive({ recordingSeconds: Math.floor((Date.now() - this.startedAt) / 1000) });
    }, 1000);

    recorder.start();
  }

  private download(chunks: Blob[]): void {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'parallel-live-clip-' + Date.now() + '.webm';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private teardown(): void {
    if (this.elapsedTimer != null) {
      clearInterval(this.elapsedTimer);
      this.elapsedTimer = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.recorder = null;
    this.chunks = [];
  }

  private dict(): LanguageDict {
    return dictFor(this.store.get().config.language);
  }
}
