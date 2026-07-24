// Fullscreen toggle on the app root, with Safari's vendor-prefixed
// fallbacks. The root element is handed in by the UI after mount.
export class FullscreenService implements IFullscreenService {
  private element: HTMLElement | null = null;

  attach(el: HTMLElement | null): void {
    this.element = el;
  }

  toggle(): void {
    const el = this.element as (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> }) | null;
    if (!el) return;

    if (!document.fullscreenElement) {
      const request = el.requestFullscreen || el.webkitRequestFullscreen;
      if (request) {
        const p = request.call(el);
        if (p && p.catch) p.catch(() => {});
      }
    } else {
      // `webkitExitFullscreen` is Safari-prefixed and absent from the DOM lib.
      const exit = document.exitFullscreen || (document as any).webkitExitFullscreen;
      if (exit) exit.call(document);
    }
  }
}
