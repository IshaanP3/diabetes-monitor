type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeToRecordChanges(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitRecordChange(): void {
  listeners.forEach((listener) => listener());
}
