// Opt-in mic-reactive audience: requests a real microphone permission and,
// when it hears the user speaking (RMS over a threshold), fires a small
// rate-limited "audience reacting" burst — 1-2 instant comments plus a tiny
// viewer/like bump. Continuous talking reads as reaction, not spam.
//
// Follows the same guard/toast ladder as the camera and fully tears itself
// down (timer, tracks, AudioContext) on toggle-off and on engine dispose.
// A mic failure only ever produces a toast — it can never break anything
// else in the app.
import { clamp } from '../core/format';
import { dictFor } from '../data/i18n';

// Tuned by ear: "speaking" threshold on RMS of time-domain data, sampled
// every ~200ms, at most one reaction burst per 2.5s.
const VOLUME_THRESHOLD = 0.12;
const SAMPLE_MS = 200;
const REACTION_COOLDOWN_MS = 2500;

export class MicReactivity implements IMicReactivity {
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sampleTimer: number | null = null;
  private lastReactionAt = 0;

  constructor(
    private store: IAppStore,
    private random: IRandomSource,
    private toasts: IToastService,
    private comments: ICommentFactory
  ) {}

  setEnabled(on: boolean): void {
    if (!on) {
      this.teardown();
      this.store.patchConfig({ micReactive: false });
      return;
    }

    const t = this.dict();
    if (!window.isSecureContext) {
      this.toasts.showStatus(t.toasts.micNeedsHttps);
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.toasts.showStatus(t.toasts.micNoSupport);
      return;
    }

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then((stream) => {
        const AC = window.AudioContext || (window as any).webkitAudioContext;
        if (!AC) {
          this.toasts.showStatus(this.dict().toasts.micNoSupport);
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        this.stream = stream;
        this.audioContext = new AC();
        const source = this.audioContext.createMediaStreamSource(stream);
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 512;
        source.connect(this.analyser);
        this.lastReactionAt = 0;
        // The checkbox only flips on once the permission actually resolved.
        this.store.patchConfig({ micReactive: true });
        this.startSampling();
      })
      .catch((err: any) => {
        const t2 = this.dict();
        this.toasts.showStatus(
          err && err.name === 'NotAllowedError' ? t2.toasts.micDenied : t2.toasts.micCouldNotStart
        );
      });
  }

  dispose(): void {
    this.teardown();
  }

  // ---- internals -------------------------------------------------------

  private startSampling(): void {
    const analyser = this.analyser;
    if (!analyser) return;
    const buffer = new Uint8Array(analyser.frequencyBinCount);

    const sample = () => {
      if (!this.analyser || !this.store.get().config.micReactive) return;
      this.analyser.getByteTimeDomainData(buffer);
      if (this.rmsOf(buffer) > VOLUME_THRESHOLD && Date.now() - this.lastReactionAt > REACTION_COOLDOWN_MS) {
        this.lastReactionAt = Date.now();
        this.reactionBurst();
      }
      this.sampleTimer = window.setTimeout(sample, SAMPLE_MS);
    };
    sample();
  }

  private rmsOf(buffer: Uint8Array): number {
    let sumOfSquares = 0;
    for (let i = 0; i < buffer.length; i++) {
      const v = (buffer[i] - 128) / 128;
      sumOfSquares += v * v;
    }
    return Math.sqrt(sumOfSquares / buffer.length);
  }

  private reactionBurst(): void {
    const { config, live } = this.store.get();
    const burstSize = this.random.int(1, 2);
    for (let i = 0; i < burstSize; i++) {
      this.store.addComment(this.comments.ambient());
    }
    this.store.patchLive({
      viewerCount: clamp(live.viewerCount + this.random.int(1, 5), config.viewerMin, config.viewerMax),
      likeCount: live.likeCount + this.random.int(2, 8),
    });
  }

  private teardown(): void {
    if (this.sampleTimer != null) {
      clearTimeout(this.sampleTimer);
      this.sampleTimer = null;
    }
    this.analyser = null;
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
  }

  private dict(): LanguageDict {
    return dictFor(this.store.get().config.language);
  }
}
