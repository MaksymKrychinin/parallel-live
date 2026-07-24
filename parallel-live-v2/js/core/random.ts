// Randomness and id generation, wrapped in injectable classes so every
// simulation receives its randomness as a dependency (swap in a seeded
// source in tests) instead of reaching for Math.random directly.

export class RandomSource implements IRandomSource {
  /** Uniform integer in [min, max], both inclusive. */
  int(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  float(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  pick<T>(items: T[]): T {
    return items[Math.floor(Math.random() * items.length)];
  }

  /** True with the given probability (0..1). */
  chance(probability: number): boolean {
    return Math.random() < probability;
  }
}

// Monotonic id source for React keys. Uniqueness only needs to hold
// within a single page session, so a plain counter is enough.
export class IdSequence implements IIdSequence {
  private counter = 0;

  next(): string {
    this.counter += 1;
    return 'id' + this.counter;
  }
}
