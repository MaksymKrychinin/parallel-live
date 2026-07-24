// The background state machine: camera feed, custom image/video, or the
// animated gradient. Which layer shows is arbitrated by a single value
// (live.backgroundMode) — this class owns the messy parts around it: the
// getUserMedia flow with its guard/toast/fallback ladder, MediaStream track
// lifecycle, and object-URL lifecycle for custom files.
//
// The <video> element is handed in by the UI (attachVideoElement) because a
// live MediaStream can't travel through state — it must be set imperatively
// as srcObject.
import { dictFor } from '../data/i18n';

export class BackgroundController implements IBackgroundController {
  private videoElement: HTMLVideoElement | null = null;
  private cameraStream: MediaStream | null = null;
  private cameraStreamListener: ((stream: MediaStream | null) => void) | null = null;

  constructor(private store: IAppStore, private toasts: IToastService) {}

  attachVideoElement(el: HTMLVideoElement | null): void {
    this.videoElement = el;
  }

  onCameraStreamChange(listener: (stream: MediaStream | null) => void): void {
    this.cameraStreamListener = listener;
  }

  /** Called once after mount: honor a persisted camera-on preference. */
  applyPersistedCameraPreference(): void {
    if (this.store.get().config.cameraBg) this.setCameraEnabled(true);
  }

  setCameraEnabled(on: boolean): void {
    if (!on) {
      this.fallbackToGradient();
      return;
    }

    // Guard ladder — each failure explains itself in a toast and falls
    // back cleanly instead of failing silently (iOS Safari shows no
    // permission prompt at all on an insecure origin).
    const t = this.dict();
    if (!window.isSecureContext) {
      this.toasts.showStatus(t.toasts.needsHttps);
      this.fallbackToGradient();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.toasts.showStatus(t.toasts.noSupport);
      this.fallbackToGradient();
      return;
    }

    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
      .then((stream) => {
        this.cameraStream = stream;
        this.revokeCustomUrl();
        if (this.videoElement) {
          this.videoElement.srcObject = stream;
          this.videoElement.style.transform = 'scaleX(-1)'; // selfie mirror
          const playing = this.videoElement.play();
          if (playing && playing.catch) playing.catch(() => {});
        }
        this.store.cameraOn();
        if (this.cameraStreamListener) this.cameraStreamListener(stream);
      })
      .catch((err: any) => {
        const t2 = this.dict();
        this.toasts.showStatus(
          err && err.name === 'NotAllowedError' ? t2.toasts.denied : t2.toasts.couldNotStart
        );
        this.fallbackToGradient();
      });
  }

  setCustomFile(file: File): void {
    if (!file) return;
    this.stopCameraTracks();
    this.revokeCustomUrl();
    const url = URL.createObjectURL(file);
    const isVideo = file.type.indexOf('video/') === 0;
    this.store.customBackgroundSet(url, isVideo ? 'custom-video' : 'custom-image');
  }

  clearCustom(): void {
    this.revokeCustomUrl();
    const { config } = this.store.get();
    this.store.customBackgroundCleared(config.cameraBg ? 'camera' : 'gradient');
  }

  dispose(): void {
    this.stopCameraTracks();
    this.revokeCustomUrl();
  }

  // ---- internals -------------------------------------------------------

  private fallbackToGradient(): void {
    this.stopCameraTracks();
    this.store.cameraFallback();
  }

  private stopCameraTracks(): void {
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach((track) => track.stop());
      this.cameraStream = null;
      if (this.cameraStreamListener) this.cameraStreamListener(null);
    }
    if (this.videoElement) this.videoElement.srcObject = null;
  }

  private revokeCustomUrl(): void {
    const url = this.store.get().live.customBgUrl;
    if (url) URL.revokeObjectURL(url);
  }

  private dict(): LanguageDict {
    return dictFor(this.store.get().config.language);
  }
}
