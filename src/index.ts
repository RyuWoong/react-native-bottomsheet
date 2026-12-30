export type BottomSheetTransition = 'push' | 'switch' | 'morph';
export type SnapPoint = number | `${number}%` | 'content';
export type MountBehavior = 'always' | 'lazy' | 'keepMounted';
export type KeyboardBehavior = 'interactive' | 'resize' | 'none';
export type BottomSheetStatus = 'closed' | 'opening' | 'opened' | 'closing';
export type BottomSheetCloseReason =
  'programmatic' | 'gesture' | 'backdrop' | 'backPress' | 'stack' | 'unmount';

export type OpenOptions = {
  transition?: BottomSheetTransition;
  snapIndex?: number;
};
