// Custom avatar photos — host or battle opponent, same contract for both. An
// uploaded image is center-cropped to a square and downscaled to a small
// canvas, then stored in config as a PNG data URL — tiny enough for
// localStorage, so the avatar survives reloads (unlike an object URL).
// Clearing falls back to the emoji avatar.
// 128px covers the largest on-screen rendering (a ~2rem circle) at 3x
// device pixel ratio while keeping the data URL a few dozen KB at most.
const AVATAR_SIZE_PX = 128;

export class AvatarService implements IAvatarService {
  constructor(private store: IAppStore) {}

  setImage(file: File, target: AvatarTarget): void {
    if (!file || file.type.indexOf('image/') !== 0) return;
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      try {
        const dataUrl = this.squareThumbnail(image);
        if (dataUrl) this.store.patchConfig({ [target]: dataUrl } as Partial<Config>);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    image.onerror = () => URL.revokeObjectURL(url);
    image.src = url;
  }

  clear(target: AvatarTarget): void {
    this.store.patchConfig({ [target]: null } as Partial<Config>);
  }

  /** Center-crop to a square, downscale, return a PNG data URL (or null). */
  private squareThumbnail(image: HTMLImageElement): string | null {
    const canvas = document.createElement('canvas');
    canvas.width = AVATAR_SIZE_PX;
    canvas.height = AVATAR_SIZE_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const side = Math.min(image.naturalWidth, image.naturalHeight);
    if (side <= 0) return null;
    ctx.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      AVATAR_SIZE_PX,
      AVATAR_SIZE_PX
    );
    try {
      return canvas.toDataURL('image/png'); // PNG keeps transparency
    } catch {
      return null; // e.g. a tainted canvas — just keep the emoji
    }
  }
}
