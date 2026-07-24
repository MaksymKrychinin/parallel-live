// Export/import the full persisted setup — config plus every named preset —
// as one JSON blob round-tripped through the clipboard (paste it into a
// note, send it to a co-streamer, restore it after clearing localStorage).
// Avatar photos are excluded from the export: they're local data URLs that
// would bloat the blob past anything comfortable to paste, and re-uploading
// a photo takes one tap anyway.
import { dictFor } from '../data/i18n';

interface ExportedSettings {
  version: 1;
  config: Config;
  presets: Record<string, Partial<Config>>;
}

export class SettingsPortability implements ISettingsPortability {
  private store: IAppStore;
  private configRepository: IConfigRepository;
  private presetRepository: IPresetRepository;
  private toasts: IToastService;

  constructor(deps: {
    store: IAppStore;
    configRepository: IConfigRepository;
    presetRepository: IPresetRepository;
    toasts: IToastService;
  }) {
    this.store = deps.store;
    this.configRepository = deps.configRepository;
    this.presetRepository = deps.presetRepository;
    this.toasts = deps.toasts;
  }

  exportToClipboard(): void {
    const { config } = this.store.get();
    const payload: ExportedSettings = {
      version: 1,
      config: { ...config, avatarImage: null, opponentAvatarImage: null },
      presets: this.presetRepository.all(),
    };
    const text = JSON.stringify(payload);

    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      this.toast('exportFailed');
      return;
    }
    navigator.clipboard.writeText(text)
      .then(() => this.toast('exportedToClipboard', 2500))
      .catch(() => this.toast('exportFailed'));
  }

  importFrom(json: string): void {
    try {
      const parsed = JSON.parse(json) as Partial<ExportedSettings>;
      if (!parsed || typeof parsed !== 'object' || !parsed.config || typeof parsed.config !== 'object') {
        throw new Error('unrecognized settings payload');
      }

      this.store.applyPresetConfig(this.configRepository.withDefaults(parsed.config));

      if (parsed.presets && typeof parsed.presets === 'object') {
        this.presetRepository.saveAll(parsed.presets);
        this.store.patchLive({ presetNames: Object.keys(parsed.presets).sort() });
      }

      this.toast('importSucceeded', 2500);
    } catch {
      this.toast('importFailed');
    }
  }

  private toast(key: 'exportedToClipboard' | 'exportFailed' | 'importSucceeded' | 'importFailed', autoClearMs?: number): void {
    const t = dictFor(this.store.get().config.language);
    this.toasts.showStatus(t[key], autoClearMs);
  }
}
