import {
  type ComponentRef,
  useLayoutEffect,
  type RefObject,
  useState,
} from 'react';
import {
  Keyboard,
  Platform,
  type KeyboardEvent,
  type View,
} from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import type { KeyboardBehavior } from '../index';

export function keyboardOverlap(
  bottom: number,
  keyboardTop: number,
  parent: number,
) {
  return Math.max(0, Math.min(parent, bottom - keyboardTop));
}

export function useSheetKeyboard(
  root: RefObject<ComponentRef<typeof View> | null>,
  active: boolean,
  behavior: KeyboardBehavior,
  parent: number,
) {
  const [frame, setFrame] = useState({ overlap: 0, duration: 0 });
  const [dragOffset, setDragOffset] = useState<number>();
  const offset = useSharedValue(0);
  const enabled = active && behavior !== 'none';

  useLayoutEffect(() => {
    if (!enabled || !parent) return;
    // The OS may already have resized the host. Only compensate the part
    // actually obscured in window coordinates, not the full keyboard height.
    function update(top: number | undefined, duration: number) {
      const bottom =
        top === undefined
          ? undefined
          : root.current?.getBoundingClientRect().bottom;
      const overlap =
        top === undefined || bottom === undefined
          ? 0
          : keyboardOverlap(bottom, top, parent);
      setFrame({ overlap, duration });
    }
    const show = (event: KeyboardEvent) =>
      update(event.endCoordinates.screenY, event.duration);
    const hide = (event: KeyboardEvent) => update(undefined, event.duration);
    const ios = Platform.OS === 'ios';
    const subscriptions = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', show),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', hide),
    ];
    if (ios)
      subscriptions.push(Keyboard.addListener('keyboardWillChangeFrame', show));
    update(Keyboard.metrics()?.screenY, 0);
    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [enabled, parent, root]);

  const overlap = enabled ? (dragOffset ?? frame.overlap) : 0;
  useLayoutEffect(() => {
    offset.set(withTiming(overlap, { duration: active ? frame.duration : 0 }));
  }, [offset, overlap, active, frame.duration]);

  function beginDrag() {
    setDragOffset(overlap);
    Keyboard.dismiss();
  }
  function endDrag() {
    setFrame({ overlap: 0, duration: 200 });
    setDragOffset(undefined);
  }

  return {
    overlap,
    offset,
    dragging: dragOffset !== undefined,
    beginDrag,
    endDrag,
  };
}
