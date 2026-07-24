// The lowest visual layer: camera feed / custom image / custom video /
// animated gradient, arbitrated by live.backgroundMode alone. Also owns
// double-tap-to-like: taps that land on empty background (every real
// control sits above this layer and absorbs its own taps) within 300ms of
// each other fire the same tapHeart() the heart button uses.
import { useApp } from '../AppContext';

// Manual timestamp diffing instead of onDoubleClick: double-click synthesis
// from two quick touch taps is inconsistent across mobile browsers, and
// this is a prop meant to be screen-recorded on a real phone.
const DOUBLE_TAP_MS = 300;

export function VideoBackground(): JSX.Element {
  const { config, live, actions, engine } = useApp();
  const customVideoRef = React.useRef<HTMLVideoElement>(null);
  const lastTapAtRef = React.useRef<number>(0);
  const customVideoSrc = live.backgroundMode === 'custom-video' ? live.customBgUrl : null;

  // iOS autoplay quirk: (re)play the custom video whenever it becomes the
  // active background.
  React.useEffect(() => {
    if (customVideoSrc && customVideoRef.current) {
      customVideoRef.current.play().catch(() => {});
    }
  }, [customVideoSrc]);

  function handleBackgroundTap(e: React.MouseEvent<HTMLDivElement>): void {
    // While the invisible tap zones are on, the background is the
    // director's hidden keypad and double-tap-to-like stands down.
    if (config.tapZonesEnabled) {
      const rect = e.currentTarget.getBoundingClientRect();
      const side = config.tapZoneGrid === 9 ? 3 : 2;
      const col = Math.min(side - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * side)));
      const row = Math.min(side - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * side)));
      actions.fireTapZone(row * side + col);
      return;
    }

    const now = Date.now();
    if (now - lastTapAtRef.current < DOUBLE_TAP_MS) {
      actions.tapHeart();
      lastTapAtRef.current = 0;
    } else {
      lastTapAtRef.current = now;
    }
  }

  return (
    <div id="videoBg" onClick={handleBackgroundTap}>
      <video
        id="cameraFeed"
        // The engine sets srcObject imperatively — a MediaStream can't
        // travel through state, so the element itself is handed over.
        ref={(el: HTMLVideoElement | null) => engine.background.attachVideoElement(el)}
        autoPlay
        playsInline
        muted
        style={{ display: live.backgroundMode === 'camera' ? '' : 'none' }}
      />
      <img
        id="customBgImage"
        alt=""
        src={live.backgroundMode === 'custom-image' ? live.customBgUrl || undefined : undefined}
        style={{ display: live.backgroundMode === 'custom-image' ? '' : 'none' }}
      />
      <video
        id="customBgVideo"
        ref={customVideoRef}
        playsInline
        muted
        loop
        src={customVideoSrc || undefined}
        style={{ display: live.backgroundMode === 'custom-video' ? '' : 'none' }}
      />
      <div id="gradientBg" style={{ display: live.backgroundMode === 'gradient' ? '' : 'none' }} />
    </div>
  );
}
