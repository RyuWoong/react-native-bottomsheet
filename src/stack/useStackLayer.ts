import {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { sheetInternals } from '../sheet/useBottomSheet';
import type { StackEntry, StackSheet } from './createStack';

export function useStackLayer(
  entries: readonly StackEntry[] | undefined,
  sheet: StackSheet,
  offset: SharedValue<number>,
) {
  const index = entries?.findIndex((entry) => entry.sheet === sheet) ?? -1;
  const depth = entries && index >= 0 ? entries.length - index - 1 : 0;
  const next = index < 0 ? undefined : entries?.[index + 1];
  const previous = entries?.[index - 1];
  const { animatedHeight, progress } = sheet[sheetInternals].values;
  const above = next?.sheet[sheetInternals].values;
  const cover = above?.progress;
  const nextHeight = above?.animatedHeight;
  const transition = next?.transition;
  const morphFrom =
    entries?.[index]?.transition === 'morph'
      ? previous?.sheet[sheetInternals].values.animatedHeight
      : undefined;
  const topProgress = entries?.at(-1)?.sheet[sheetInternals].values.progress;

  // Include the previous surface in the new sheet's height while morphing.
  // The same values run backwards on close and track a cancelled drag.
  const lift = useDerivedValue(() => {
    const h = animatedHeight.get() + offset.get();
    const p = cover?.get() ?? 0;
    if (transition === 'switch') return h * (1 - p);
    if (transition === 'morph') return h * (1 - p) + (nextHeight?.get() ?? 0);
    if (transition === 'push') return h - 16 * p;
    return h + (morphFrom?.get() ?? 0) * (1 - progress.get());
  });
  const panelStyle = useAnimatedStyle(() => {
    const p = cover?.get() ?? 0;
    let opacity = 1;
    if (depth > 2) opacity = 0;
    else if (depth === 2) {
      opacity = transition === 'push' ? 1 - (topProgress?.get() ?? 1) : 0;
    } else if (transition === 'morph') {
      // Keep an opaque surface behind the incoming crossfade.
      opacity = p >= 1 ? 0 : 1;
    } else if (morphFrom && !transition) opacity = progress.get();
    return {
      opacity,
      transform: [
        { translateY: -lift.get() },
        { scale: transition === 'push' ? 1 - 0.05 * p : 1 },
      ],
    };
  });
  const dimStyle = useAnimatedStyle(() => ({
    opacity: 0.2 * (cover?.get() ?? 0),
  }));
  return {
    lift,
    panelStyle,
    dimStyle,
    dim: transition === 'push',
    zIndex: index + 1,
  };
}
