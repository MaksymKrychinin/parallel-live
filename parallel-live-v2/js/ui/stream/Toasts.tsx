// The three transient toasts, each bound to its own state field so they can
// never collide: status (diagnostics, plain dark card), follow (purple-pink
// gradient) and join (muted blue). Dumb renderers — ToastService owns their
// lifecycles; each returns null while its field is empty.
import { useApp } from '../AppContext';

export function StatusToast(): JSX.Element | null {
  const { live } = useApp();
  if (live.statusToast == null) return null;
  return <div id="statusToast" className="statusToast visible">{live.statusToast}</div>;
}

export function FollowToast(): JSX.Element | null {
  const { live } = useApp();
  if (live.followToast == null) return null;
  return <div id="followToast" className="followToast visible">{live.followToast}</div>;
}

export function JoinToast(): JSX.Element | null {
  const { live } = useApp();
  if (live.joinToast == null) return null;
  return <div id="joinToast" className="joinToast visible">{live.joinToast}</div>;
}
