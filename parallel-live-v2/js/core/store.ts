// Minimal observable state container. Holds one immutable snapshot and
// notifies subscribers when it is replaced — exactly the contract React 18's
// useSyncExternalStore needs (stable subscribe/get identities, new object
// identity per update).

export class ObservableStore<T> implements IObservableStore<T> {
  private snapshot: T;
  private listeners = new Set<() => void>();

  constructor(initial: T) {
    this.snapshot = initial;
  }

  // Arrow-function fields keep `get`/`subscribe` identity stable when
  // passed straight into useSyncExternalStore.
  get = (): T => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  set(next: T): void {
    this.snapshot = next;
    this.listeners.forEach((listener) => listener());
  }
}
