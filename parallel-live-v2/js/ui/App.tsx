// Root component: the #app shell containing the stream view and the
// director layer. Hands the root element to FullscreenService — the one
// DOM node the fullscreen toggle needs.
import { useApp } from './AppContext';
import { StreamView } from './stream/StreamView';
import { DirectorPanelRoot } from './director/PanelChrome';
import { CountdownOverlay } from './stream/Overlays';

export function App(): JSX.Element {
  const { config, engine } = useApp();
  return (
    <div
      id="app"
      data-platform={config.platform}
      ref={(el: HTMLDivElement | null) => engine.fullscreen.attach(el)}
    >
      <StreamView />
      <DirectorPanelRoot />
      <CountdownOverlay />
    </div>
  );
}
