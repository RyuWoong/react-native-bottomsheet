import { createContext, useContext, useMemo } from 'react';
import type { BottomSheetProps } from '../sheet/BottomSheet';

export type BottomSheetDefaultOptions = Pick<
  BottomSheetProps<unknown>,
  | 'snapPoints'
  | 'initialSnapIndex'
  | 'maxHeight'
  | 'transition'
  | 'keyboardBehavior'
  | 'mountBehavior'
  | 'backdrop'
  | 'dismissOnBackdropPress'
  | 'dismissOnBackPress'
  | 'dismissOnSwipeDown'
> & { handle?: boolean };

type Styles = BottomSheetProps<unknown>['styles'];
export const OptionsContext = createContext<BottomSheetDefaultOptions>({});
export const StylesContext = createContext<Styles>(undefined);
export const GlobalOpenContext = createContext(false);

export function useSheetStyles(styles: Styles) {
  const defaults = useContext(StylesContext);
  return useMemo<Styles>(() => {
    if (!defaults || !styles) return styles ?? defaults;
    return {
      container: [defaults.container, styles.container],
      content: [defaults.content, styles.content],
      handle: [defaults.handle, styles.handle],
      handleIndicator: [defaults.handleIndicator, styles.handleIndicator],
      backdrop: [defaults.backdrop, styles.backdrop],
    };
  }, [defaults, styles]);
}
