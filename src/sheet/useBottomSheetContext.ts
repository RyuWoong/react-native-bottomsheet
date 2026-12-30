import { createContext, useContext } from 'react';
import type { BottomSheetController } from './useBottomSheet';

// The enclosing sheet determines the result type at each provider boundary.
export const SheetContext = createContext<unknown>(null);

export function useBottomSheetContext<T = void>(): BottomSheetController<T> {
  const controller = useContext(SheetContext);
  if (!controller) {
    throw new Error('useBottomSheetContext must be used inside a BottomSheet.');
  }
  return controller as BottomSheetController<T>;
}
