import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
} from 'react-native-reanimated';
import type { BottomSheetTransition } from '../index';
import { OptionsContext } from '../global/defaults';
import { useScreenFocus } from '../sheet/BottomSheetScreen';
import { sheetInternals } from '../sheet/useBottomSheet';
import {
  createStack,
  stackInternals,
  type BottomSheetStackController,
  type StackEntry,
} from './createStack';

export function useBottomSheetStack(): BottomSheetStackController {
  return useState(createStack)[0];
}

export function useBottomSheetStackState(stack: BottomSheetStackController) {
  const { subscribe, getSnapshot } = stack[stackInternals];
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export type BottomSheetStackProps = {
  children: ReactNode;
  controller?: BottomSheetStackController;
  transition?: BottomSheetTransition;
};
export const StackContext = createContext<{
  store: BottomSheetStackController[typeof stackInternals];
  entries: readonly StackEntry[];
  transition: BottomSheetTransition;
} | null>(null);

function backdropStyle(entry?: StackEntry) {
  const style = StyleSheet.flatten(entry?.backdrop.style);
  return {
    color:
      typeof style?.backgroundColor === 'string'
        ? style.backgroundColor
        : 'rgba(13, 19, 36, 0.45)',
    opacity: entry?.backdrop.visible
      ? typeof style?.opacity === 'number'
        ? style.opacity
        : 1
      : 0,
  };
}

function StackBackdrop({
  top,
  previous,
}: {
  top: StackEntry;
  previous?: StackEntry;
}) {
  const focused = useScreenFocus();
  const internal = top.sheet[sheetInternals];
  const progress = internal.values.progress;
  const before = backdropStyle(previous);
  const after = backdropStyle(top);
  const from = previous?.backdrop.visible ? before.color : after.color;
  const to = top.backdrop.visible ? after.color : from;
  const animated = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: before.opacity + (after.opacity - before.opacity) * p,
      backgroundColor:
        from === to ? to : interpolateColor(p, [0, 1], [from, to]),
    };
  });
  const { moving, visible, dismiss } = top.backdrop;
  if (!visible && !(moving && previous?.backdrop.visible)) return null;
  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, top.backdrop.style, animated]}
    >
      <Pressable
        accessibilityLabel="배경"
        accessibilityRole="button"
        style={StyleSheet.absoluteFill}
        disabled={!focused || moving || !dismiss}
        onPress={() => {
          if (internal.store.getSnapshot().status === 'opened')
            internal.dismiss('backdrop');
        }}
      />
    </Animated.View>
  );
}

export function BottomSheetStack({
  children,
  controller,
  transition,
}: BottomSheetStackProps) {
  const focused = useScreenFocus();
  const defaults = useContext(OptionsContext);
  const local = useBottomSheetStack();
  const store = (controller ?? local)[stackInternals];
  const entries = useSyncExternalStore(
    store.subscribe,
    store.getEntries,
    store.getEntries,
  );
  const top = entries.at(-1);
  return (
    <StackContext.Provider
      value={{
        store,
        entries,
        transition: transition ?? defaults.transition ?? 'push',
      }}
    >
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents={focused ? 'box-none' : 'none'}
        accessibilityElementsHidden={!focused}
        importantForAccessibility={focused ? 'auto' : 'no-hide-descendants'}
        accessibilityViewIsModal={focused && !!top?.backdrop.visible}
      >
        {top && <StackBackdrop top={top} previous={entries.at(-2)} />}
        {children}
      </View>
    </StackContext.Provider>
  );
}
