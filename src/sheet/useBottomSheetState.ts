import { useSyncExternalStore } from 'react';
import { sheetInternals, type BottomSheetController } from './useBottomSheet';
import type { SheetState } from './createSheetStore';

export function useBottomSheetState<T>(
  sheet: BottomSheetController<T>,
): SheetState {
  const { subscribe, getSnapshot } = sheet[sheetInternals].store;
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
