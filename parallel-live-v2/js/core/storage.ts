// Everything persistence: a defensive localStorage wrapper plus one small
// repository per stored document (config, presets, day streak). The rest of
// the app never touches localStorage or JSON directly.
import { CONFIG_STORAGE_KEY, DEFAULT_CONFIG, PRESETS_STORAGE_KEY, STREAK_STORAGE_KEY } from '../data/constants';

// localStorage can throw (private mode, quota). The app must keep working
// without persistence, so reads fall back to null and writes are best-effort.
export class SafeJsonStorage implements IKeyValueStorage {
  read<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  }

  write(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Persistence unavailable — the session still runs fine.
    }
  }
}

export class ConfigRepository implements IConfigRepository {
  constructor(private storage: IKeyValueStorage) {}

  withDefaults(partial: Partial<Config>): Config {
    return Object.assign({}, DEFAULT_CONFIG, partial);
  }

  load(): Config {
    return this.withDefaults(this.storage.read<Partial<Config>>(CONFIG_STORAGE_KEY) || {});
  }

  save(config: Config): void {
    this.storage.write(CONFIG_STORAGE_KEY, config);
  }
}

export class PresetRepository implements IPresetRepository {
  constructor(private storage: IKeyValueStorage) {}

  all(): Record<string, Partial<Config>> {
    return this.storage.read<Record<string, Partial<Config>>>(PRESETS_STORAGE_KEY) || {};
  }

  saveAll(presets: Record<string, Partial<Config>>): void {
    this.storage.write(PRESETS_STORAGE_KEY, presets);
  }

  // Only when the store is completely empty (true first run): seeding on
  // every boot would resurrect built-ins the user deliberately deleted
  // or overwrote.
  seedIfEmpty(defaults: Record<string, Partial<Config>>): void {
    if (Object.keys(this.all()).length === 0) {
      this.saveAll(Object.assign({}, defaults));
    }
  }
}

export class StreakRepository implements IStreakRepository {
  constructor(private storage: IKeyValueStorage) {}

  load(): StreakData {
    const stored = this.storage.read<StreakData>(STREAK_STORAGE_KEY);
    if (stored && typeof stored.lastVisitDate === 'string' && typeof stored.streakCount === 'number') {
      return stored;
    }
    return { lastVisitDate: '', streakCount: 0 };
  }

  save(streak: StreakData): void {
    this.storage.write(STREAK_STORAGE_KEY, streak);
  }
}

/**
 * "🔥 N day streak" bookkeeping, computed once at boot and held fixed for
 * the session: same calendar day → unchanged; exactly one day later →
 * +1; a 2+ day gap or no prior record → reset to 1.
 */
export class DayStreakCounter {
  constructor(private repository: IStreakRepository) {}

  currentForToday(): number {
    const today = this.todayDateString();
    const previous = this.repository.load();

    let next: StreakData;
    if (!previous.lastVisitDate) {
      next = { lastVisitDate: today, streakCount: 1 };
    } else if (previous.lastVisitDate === today) {
      return previous.streakCount; // already counted today — no write needed
    } else {
      const dayGap = Math.round(
        (Date.parse(today + 'T00:00:00') - Date.parse(previous.lastVisitDate + 'T00:00:00')) / 86400000
      );
      next = { lastVisitDate: today, streakCount: dayGap === 1 ? previous.streakCount + 1 : 1 };
    }
    this.repository.save(next);
    return next.streakCount;
  }

  private todayDateString(): string {
    const d = new Date();
    const pad = (n: number) => (n < 10 ? '0' + n : String(n));
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
}
