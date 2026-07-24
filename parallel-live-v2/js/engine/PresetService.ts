// Named presets: snapshot/restore the reusable subset of config (PRESET_KEYS
// — session money and permission-backed toggles are deliberately excluded).
// The sorted name list lives in live state so the UI re-renders when it
// changes.
import { PRESET_KEYS } from '../data/constants';

export class PresetService implements IPresetService {
  constructor(
    private store: IAppStore,
    private repository: IPresetRepository,
    private configRepository: IConfigRepository
  ) {}

  save(name: string): void {
    if (!name) return;
    const config = this.store.get().config;
    const snapshot: Partial<Config> = {};
    PRESET_KEYS.forEach((key) => {
      (snapshot as any)[key] = config[key];
    });
    const presets = this.repository.all();
    presets[name] = snapshot;
    this.repository.saveAll(presets);
    this.refreshNames();
  }

  load(name: string): void {
    if (!name) return;
    const preset = this.repository.all()[name];
    if (!preset) return;
    this.store.applyPresetConfig(this.configRepository.withDefaults(preset));
  }

  remove(name: string): void {
    if (!name) return;
    const presets = this.repository.all();
    delete presets[name];
    this.repository.saveAll(presets);
    this.refreshNames();
  }

  private refreshNames(): void {
    this.store.patchLive({ presetNames: Object.keys(this.repository.all()).sort() });
  }
}
