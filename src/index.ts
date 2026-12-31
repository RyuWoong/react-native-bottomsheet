export type BottomSheetTransition = 'push' | 'switch' | 'morph';
export type SnapPoint = number | `${number}%` | 'content';
export type ContentSizing = 'natural' | 'viewport';
export type MountBehavior = 'always' | 'lazy' | 'keepMounted';
export type KeyboardBehavior = 'interactive' | 'resize' | 'none';
export type BottomSheetStatus = 'closed' | 'opening' | 'opened' | 'closing';
export type BottomSheetCloseReason =
  'programmatic' | 'gesture' | 'backdrop' | 'backPress' | 'stack' | 'unmount';

export type OpenOptions = {
  transition?: BottomSheetTransition;
  snapIndex?: number;
};

export {
  useBottomSheet,
  type BottomSheetController,
} from './sheet/useBottomSheet';
export { useBottomSheetState } from './sheet/useBottomSheetState';
export type { SheetState as BottomSheetState } from './sheet/createSheetStore';
export { BottomSheet, type BottomSheetProps } from './sheet/BottomSheet';
export { useBottomSheetContext } from './sheet/useBottomSheetContext';
export {
  BottomSheetStack,
  useBottomSheetStack,
  useBottomSheetStackState,
  type BottomSheetStackProps,
} from './stack/BottomSheetStack';
export type {
  BottomSheetStackController,
  BottomSheetStackState,
} from './stack/createStack';
export {
  BottomSheetScreen,
  type BottomSheetScreenProps,
} from './sheet/BottomSheetScreen';
export {
  BottomSheetProvider,
  bottomSheet,
  useGlobalBottomSheet,
  type BottomSheetProviderProps,
  type GlobalBottomSheet,
  type GlobalBottomSheetOptions,
} from './global/BottomSheetProvider';
export type { BottomSheetDefaultOptions } from './global/defaults';
