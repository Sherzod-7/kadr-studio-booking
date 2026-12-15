// Qisqa bildirishnomalar (toast): ekran pastida “bounce” bilan chiqib, 3,5 soniyada yo‘qoladi.
import { useSyncExternalStore } from 'react';

interface ToastItem {
  id: number;
  text: string;
}
let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(text: string) {
  const id = ++seq;
  items = [...items.slice(-2), { id, text }];
  emit();
  window.setTimeout(() => {
    items = items.filter((i) => i.id !== id);
    emit();
  }, 3500);
}

export function Toaster() {
  const list = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => items,
  );
  return (
    <div className="toaster" role="status" aria-live="polite">
      {list.map((i) => (
        <div key={i.id} className="toast glass">
          {i.text}
        </div>
      ))}
    </div>
  );
}
