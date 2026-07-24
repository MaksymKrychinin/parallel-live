// Pure formatting/number helpers. No state, no DOM, no randomness.
import { NAME_COLORS } from '../data/constants';

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

// Real platforms compact big stat numbers (1.2k, 3.4m) rather than
// spelling out every digit — big streamer stats should read as such.
export const compact = (n: number): string => {
  n = Math.round(n);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs < 1000) return sign + abs;
  const units: Array<[number, string]> = [[1e9, 'b'], [1e6, 'm'], [1e3, 'k']];
  for (const [size, suffix] of units) {
    if (abs >= size) {
      return sign + (abs / size).toFixed(1).replace(/\.0$/, '') + suffix;
    }
  }
  return sign + abs;
};

export const money = (currency: string, value: number, decimals: number): string =>
  currency + (decimals === 0 ? String(Math.round(value)) : value.toFixed(decimals));

// mm:ss, rolling over to h:mm:ss past an hour. Shared by the session
// timer and the REC indicator so the two can never format differently.
export const clock = (totalSeconds: number): string => {
  const elapsed = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(elapsed / 3600);
  const m = Math.floor((elapsed % 3600) / 60);
  const s = elapsed % 60;
  const pad = (n: number) => (n < 10 ? '0' + n : String(n));
  return (h > 0 ? h + ':' + pad(m) : pad(m)) + ':' + pad(s);
};

export const tierFor = (amount: number): DonationTier => {
  if (amount < 10) return 'tier-small';
  if (amount < 50) return 'tier-medium';
  return 'tier-large';
};

export const colorForName = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length];
};

// Twitch cheers are priced in Bits, not cash; ~100 Bits per dollar is the
// platform's own real-money rate, so it doubles as a believable "cheer
// this many Bits" number for the prop without a separate currency model.
export const bitsFor = (amount: number): number => Math.round(amount * 100);
