import type { BottomSheetStatus } from '../index';

export type SheetState = Readonly<{
  status: BottomSheetStatus;
  isOpen: boolean;
  isActive: boolean;
  currentIndex: number;
  height: number;
}>;

const closed: SheetState = Object.freeze({
  status: 'closed',
  isOpen: false,
  isActive: false,
  currentIndex: -1,
  height: 0,
});

export function createSheetStore() {
  let snapshot = closed;
  const listeners = new Set<() => void>();

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function update(changes: Partial<Omit<SheetState, 'isOpen'>>) {
    const next =
      changes.status === 'closed' || (!changes.status && !snapshot.isOpen)
        ? closed
        : { ...snapshot, ...changes, isOpen: true };
    if (
      next.status === snapshot.status &&
      next.isActive === snapshot.isActive &&
      next.currentIndex === snapshot.currentIndex &&
      next.height === snapshot.height
    )
      return;

    snapshot = Object.freeze(next);
    for (const listener of [...listeners]) listener();
  }

  return { getSnapshot: () => snapshot, subscribe, update };
}
