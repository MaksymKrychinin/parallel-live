// Boot: mount the React tree. A `?watch=<hostId>` URL — the link
// RemoteViewerHost hands the director — mounts the read-only viewer tree
// instead of the normal director-controlled one; everything else about the
// page (script loading, CSS) is identical either way.
import './data/commentPhrasesLoader';
import { ViewerRoot } from './ui/ViewerApp';
import { EngineProvider } from './ui/AppContext';
import { App } from './ui/App';

const watchHostId = new URLSearchParams(location.search).get('watch');
const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

if (watchHostId) {
  root.render(<ViewerRoot hostId={watchHostId} />);
} else {
  root.render(
    <EngineProvider>
      <App />
    </EngineProvider>
  );
}
