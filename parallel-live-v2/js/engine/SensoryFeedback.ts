// Donation chime (WebAudio synth — no audio assets) plus haptic buzz.
// Richer/longer chord and stronger vibration for bigger tiers, both scaled
// by config.effectStrength. Mobile browsers keep an AudioContext suspended
// until a user gesture, so a one-shot unlock listener resumes it on the
// first tap/keypress.
import { clamp } from '../core/format';
import { CHIME_NOTES, CHIME_NOTE_DUR, HAPTIC_PATTERNS } from '../data/constants';

export class SensoryFeedback implements ISensoryFeedback {
  private audioContext: AudioContext | null = null;
  private unlock = () => this.ensureAudioRunning();

  constructor(private store: IAppStore) {}

  installUnlockListener(): void {
    document.addEventListener('pointerdown', this.unlock, { once: true, passive: true });
    document.addEventListener('keydown', this.unlock, { once: true, passive: true });
  }

  celebrate(tier: DonationTier): void {
    this.playChime(tier);
    this.vibrate(tier);
  }

  dispose(): void {
    document.removeEventListener('pointerdown', this.unlock);
    document.removeEventListener('keydown', this.unlock);
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
  }

  // ---- sound -----------------------------------------------------------

  private playChime(tier: DonationTier): void {
    const strength = this.strength();
    if (!this.store.get().config.soundOn || strength <= 0) return;
    this.ensureAudioRunning();
    const ctx = this.audioContext;
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const duration = CHIME_NOTE_DUR[tier];
    const peakGain = 0.25 * strength;
    CHIME_NOTES[tier].forEach((frequency, i) => {
      this.playTone(ctx, frequency, now + i * 0.07, duration, peakGain);
    });
  }

  private playTone(ctx: AudioContext, frequency: number, startTime: number, duration: number, peakGain: number): void {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.05);
  }

  private ensureAudioRunning(): void {
    if (!this.audioContext) {
      // `webkitAudioContext` is Safari's vendor-prefixed name the DOM lib
      // doesn't declare — the one narrow `any` bridge in this file.
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.audioContext = new AC();
    }
    if (this.audioContext.state === 'suspended') this.audioContext.resume().catch(() => {});
  }

  // ---- haptics ---------------------------------------------------------

  private vibrate(tier: DonationTier): void {
    const strength = this.strength();
    if (!this.store.get().config.hapticsOn || strength <= 0) return;
    if (typeof navigator.vibrate !== 'function') return; // silently unsupported
    navigator.vibrate(HAPTIC_PATTERNS[tier].map((ms) => Math.round(ms * strength)));
  }

  /** Effect strength as 0..1. */
  private strength(): number {
    return clamp(this.store.get().config.effectStrength, 0, 100) / 100;
  }
}
