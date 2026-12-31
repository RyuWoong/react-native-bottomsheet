import type { StyleProp, ViewStyle } from 'react-native';
import type { BottomSheetTransition } from '../index';
import {
  sheetInternals,
  type BottomSheetController,
} from '../sheet/useBottomSheet';

// A stack may contain controllers with unrelated result types. Stack operations
// only dismiss sheets, never supply a typed result.
export type StackSheet = Omit<BottomSheetController<unknown>, 'close'> & {
  close(): void;
};
export type BackdropOptions = {
  visible: boolean;
  style?: StyleProp<ViewStyle>;
  dismiss: boolean;
  moving: boolean;
};
export type StackEntry = {
  backdrop: BackdropOptions;
  sheet: StackSheet;
  transition: BottomSheetTransition;
};
export type BottomSheetStackState = Readonly<{
  size: number;
  top: StackSheet | undefined;
  isEmpty: boolean;
  canGoBack: boolean;
}>;

export const stackInternals = Symbol('stackInternals');
export type BottomSheetStackController = ReturnType<typeof createStack>;

export function createStack() {
  const listeners = new Set<() => void>();
  let entries: readonly StackEntry[] = [];
  let state: BottomSheetStackState = {
    size: 0,
    top: undefined,
    isEmpty: true,
    canGoBack: false,
  };

  function publish(next: readonly StackEntry[]) {
    const previous = state.top;
    entries = next;
    const top = next.at(-1)?.sheet;
    state = {
      size: next.length,
      top,
      isEmpty: !top,
      canGoBack: next.length > 1,
    };
    if (previous !== top) {
      previous?.[sheetInternals].setActive(false);
      top?.[sheetInternals].setActive(true);
    }
    for (const notify of [...listeners]) notify();
  }
  function pop(count = 1) {
    if (!Number.isInteger(count) || count < 0) {
      if (typeof __DEV__ !== 'undefined' && __DEV__)
        console.warn('Invalid stack pop count', count);
      return;
    }
    if (!count || !state.top) return;
    const targets = entries.slice(-count);
    const top = targets.pop()!;
    // Remove from the top down without activating an intermediate sheet.
    for (const { sheet } of targets.reverse())
      sheet[sheetInternals].dismiss('stack');
    top.sheet[sheetInternals].dismiss('stack');
  }

  return {
    pop,
    popTo(sheet: StackSheet) {
      const index = entries.findIndex((entry) => entry.sheet === sheet);
      if (index < 0) {
        if (typeof __DEV__ !== 'undefined' && __DEV__)
          console.warn('Sheet is not in this stack');
        return;
      }
      pop(entries.length - index - 1);
    },
    popToTop: () => pop(Math.max(0, entries.length - 1)),
    closeAll: () => pop(entries.length),
    [stackInternals]: {
      subscribe(listener: () => void) {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      getSnapshot: () => state,
      getEntries: () => entries,
      enter(
        sheet: StackSheet,
        transition: BottomSheetTransition,
        backdrop: BackdropOptions,
      ) {
        if (!entries.some((entry) => entry.sheet === sheet))
          publish([...entries, { sheet, transition, backdrop }]);
      },
      updateBackdrop(sheet: StackSheet, backdrop: BackdropOptions) {
        const current = entries.find(
          (entry) => entry.sheet === sheet,
        )?.backdrop;
        if (
          !current ||
          (current.visible === backdrop.visible &&
            current.style === backdrop.style &&
            current.dismiss === backdrop.dismiss &&
            current.moving === backdrop.moving)
        )
          return;
        entries = entries.map((entry) =>
          entry.sheet === sheet ? { ...entry, backdrop } : entry,
        );
        for (const notify of [...listeners]) notify();
      },
      exit(sheet: StackSheet) {
        if (entries.some((entry) => entry.sheet === sheet))
          publish(entries.filter((entry) => entry.sheet !== sheet));
      },
    },
  };
}
