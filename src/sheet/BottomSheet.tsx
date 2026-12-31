import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  BackHandler,
  Keyboard,
  PixelRatio,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useAnimatedReaction,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { KeyboardBehavior, MountBehavior, SnapPoint } from '../index';
import type { SheetConfig, SheetMotion } from './createSheetController';
import { type BottomSheetController, sheetInternals } from './useBottomSheet';
import { resolveDragTarget, type DragEnd } from './resolveDragTarget';
import { SheetContext } from './useBottomSheetContext';
import { useBottomSheetState } from './useBottomSheetState';
import { useSheetKeyboard } from './useSheetKeyboard';

type Styles = Partial<
  Record<
    'container' | 'backdrop' | 'content' | 'handle' | 'handleIndicator',
    StyleProp<ViewStyle>
  >
>;

export type BottomSheetProps<T = void> = SheetConfig & {
  controller: BottomSheetController<T>;
  children: ReactNode;
  keyboardBehavior?: KeyboardBehavior;
  mountBehavior?: MountBehavior;
  maxHeight?: Exclude<SnapPoint, 'content'>;
  handle?: boolean | ReactElement;
  backdrop?: boolean;
  dismissOnBackdropPress?: boolean;
  dismissOnBackPress?: boolean;
  dismissOnSwipeDown?: boolean;
  styles?: Styles;
};

function pixels(point: Exclude<SnapPoint, 'content'>, available: number) {
  return typeof point === 'number'
    ? point
    : (available * parseFloat(point)) / 100;
}

export function BottomSheet<T>(props: BottomSheetProps<T>) {
  const {
    controller,
    children,
    keyboardBehavior = 'interactive',
    mountBehavior = 'lazy',
    handle = true,
    backdrop = true,
    dismissOnBackdropPress = true,
    dismissOnBackPress = true,
    dismissOnSwipeDown = true,
    snapPoints = ['content'],
    styles,
  } = props;
  const state = useBottomSheetState(controller);
  const internal = controller[sheetInternals];
  const { progress, animatedHeight, position } = internal.values;
  const insets = useContext(SafeAreaInsetsContext);
  const [parent, setParent] = useState(0);
  const [content, setContent] = useState<number>();
  const [motion, setMotion] = useState<SheetMotion>();
  const [openedOnce, setOpenedOnce] = useState(false);
  const mounted =
    state.isOpen ||
    mountBehavior === 'always' ||
    (mountBehavior === 'keepMounted' && openedOnce);
  const root = useRef<ComponentRef<typeof View>>(null);
  const { overlap, offset, dragging, beginDrag, endDrag } = useSheetKeyboard(
    root,
    state.isActive,
    keyboardBehavior,
    parent,
  );
  const fullHeight = Math.max(0, parent - (insets?.top ?? 0));
  const visible = Math.max(0, fullHeight - overlap);
  const available = keyboardBehavior === 'resize' ? visible : fullHeight;
  const limit = Math.min(visible, pixels(props.maxHeight ?? '100%', available));
  const heights = snapPoints.map((point) =>
    Math.min(
      limit,
      point === 'content' ? (content ?? 0) : pixels(point, available),
    ),
  );
  const latest = useRef({ props, heights });
  useLayoutEffect(() => {
    latest.current = { props, heights };
  });
  useLayoutEffect(
    () =>
      internal.attach({
        getConfig: () => latest.current.props,
        getSnapHeights: () => latest.current.heights,
        animate: (next) => {
          if (next.type === 'open') setOpenedOnce(true);
          if (next.type === 'close') {
            const input = TextInput.State.currentlyFocusedInput();
            if (input && root.current?.contains(input)) Keyboard.dismiss();
          }
          setMotion(next);
        },
      }),
    [internal],
  );

  const index =
    motion && motion.type !== 'close' ? motion.index : state.currentIndex;
  const target = heights[index] ?? 0;
  const closing = motion?.type === 'close';
  const hasContentPoint = snapPoints.includes('content');
  const needsContent = hasContentPoint && content === undefined;
  // Measure once at the full limit for mixed snap points. After that the
  // viewport must fit the selected point, even when 'content' is also listed.
  const measuring =
    needsContent || snapPoints[index] === 'content' || index < 0;
  const viewport = measuring ? limit : target;
  // A keyboard hide can relayout the host during dismissal. Keep the closing
  // destination stable so that it cannot restart the outgoing animation.
  const endHeight = closing ? 0 : target;
  const ready = closing || (parent > 0 && !needsContent);
  const active = state.isActive && state.status === 'opened';
  const draggingFrom = useSharedValue(0);

  useLayoutEffect(() => {
    if (!motion || !ready) return;
    let cancelled = false;
    const finish = () => {
      if (cancelled) return;
      motion.complete(endHeight);
      if (
        closing &&
        mountBehavior === 'lazy' &&
        !internal.store.getSnapshot().isOpen
      )
        setContent(undefined);
      setMotion((value) => (value === motion ? undefined : value));
    };
    const onFinish = (done?: boolean) => {
      'worklet';
      if (done) scheduleOnRN(finish);
    };
    const { animation } = motion;
    const endProgress = closing ? 0 : 1;
    if ('duration' in animation) {
      const config = { ...animation, easing: Easing.out(Easing.cubic) };
      progress.set(withTiming(endProgress, config));
      animatedHeight.set(withTiming(endHeight, config, onFinish));
    } else {
      // Scale height velocity into the backdrop's 0..1 progress range.
      const distance = endHeight - animatedHeight.get();
      const velocity =
        distance === 0
          ? 0
          : (animation.velocity * (endProgress - progress.get())) / distance;
      progress.set(withSpring(endProgress, { ...animation, velocity }));
      animatedHeight.set(withSpring(endHeight, animation, onFinish));
    }
    return () => {
      cancelled = true;
      cancelAnimation(animatedHeight);
      cancelAnimation(progress);
    };
  }, [
    internal,
    mountBehavior,
    motion,
    closing,
    endHeight,
    ready,
    animatedHeight,
    progress,
  ]);

  useEffect(() => {
    if (active && !dragging && !motion && target !== state.height)
      internal.resize();
  }, [active, dragging, motion, target, state.height, internal]);

  useEffect(() => {
    if (!state.isActive) return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (Keyboard.isVisible()) {
          Keyboard.dismiss();
          return true;
        }
        if (!active) return true;
        if (!dismissOnBackPress) return false;
        internal.dismiss('backPress');
        return true;
      },
    );
    return () => subscription.remove();
  }, [active, state.isActive, dismissOnBackPress, internal]);

  useAnimatedReaction(
    () => parent - animatedHeight.get() - offset.get(),
    (y) => {
      position.set(y);
    },
  );
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -animatedHeight.get() - offset.get() }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  function settle(drag: DragEnd) {
    endDrag();
    const current = internal.store.getSnapshot();
    if (current.status !== 'opened') return;
    const destination = resolveDragTarget(
      heights,
      current.currentIndex,
      dismissOnSwipeDown,
      drag,
    );
    internal.settleDrag(destination, drag.canceled ? 0 : drag.velocityY);
  }
  const max = Math.max(0, ...heights);
  const min = Math.min(...heights);
  const pan = usePanGesture({
    enabled: active && !motion && handle !== false,
    onActivate: () => {
      'worklet';
      draggingFrom.set(animatedHeight.get());
      scheduleOnRN(beginDrag);
    },
    onUpdate: (event) => {
      'worklet';
      const height = Math.max(
        dismissOnSwipeDown ? 0 : min,
        Math.min(max, draggingFrom.get() - event.translationY),
      );
      animatedHeight.set(height);
      progress.set(Math.min(1, height / Math.max(1, min)));
    },
    onDeactivate: (event) => {
      'worklet';
      scheduleOnRN(settle, {
        height: animatedHeight.get(),
        translationY: event.translationY,
        velocityY: event.velocityY,
        canceled: event.canceled,
      });
    },
  });

  return (
    <View
      ref={root}
      testID="bottom-sheet-root"
      style={base.root}
      pointerEvents={state.isOpen ? 'box-none' : 'none'}
      onLayout={(event) => setParent(event.nativeEvent.layout.height)}
      accessibilityViewIsModal={backdrop && state.isOpen}
      accessibilityElementsHidden={!state.isOpen}
      importantForAccessibility={state.isOpen ? 'auto' : 'no-hide-descendants'}
    >
      {state.isOpen && backdrop && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            base.backdrop,
            styles?.backdrop,
            backdropStyle,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="배경"
            disabled={!dismissOnBackdropPress || !active}
            style={StyleSheet.absoluteFill}
            onPress={() => internal.dismiss('backdrop')}
          />
        </Animated.View>
      )}
      {mounted && (
        <SheetContext.Provider value={controller}>
          <Animated.View
            style={[
              base.panel,
              styles?.container,
              {
                height: limit + overlap,
                opacity: state.isOpen && target > 0 ? 1 : 0,
              },
              panelStyle,
            ]}
            pointerEvents={active ? 'auto' : 'none'}
          >
            <View
              style={{
                height: hasContentPoint ? undefined : target,
                maxHeight: viewport || undefined,
                paddingBottom: Math.max(0, (insets?.bottom ?? 0) - overlap),
              }}
              testID="bottom-sheet-content"
              onLayout={(event) => {
                if (!hasContentPoint) return;
                const measured = event.nativeEvent.layout.height;
                // A clipped viewport does not reveal the natural content height.
                if (
                  measuring ||
                  PixelRatio.getPixelSizeForLayoutSize(measured) <
                    PixelRatio.getPixelSizeForLayoutSize(viewport)
                )
                  setContent(measured);
              }}
            >
              {handle !== false && (
                <GestureDetector gesture={pan}>
                  <View
                    style={[base.handle, styles?.handle]}
                    collapsable={false}
                  >
                    {handle === true ? (
                      <View style={[base.indicator, styles?.handleIndicator]} />
                    ) : (
                      handle
                    )}
                  </View>
                </GestureDetector>
              )}
              <View style={[base.content, styles?.content]}>{children}</View>
            </View>
          </Animated.View>
        </SheetContext.Provider>
      )}
    </View>
  );
}

const base = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  backdrop: { backgroundColor: 'rgba(13, 19, 36, 0.45)' },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '100%',
    overflow: 'hidden',
    backgroundColor: 'white',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  handle: { alignItems: 'center', justifyContent: 'center', height: 44 },
  indicator: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#CDD1DA',
  },
  content: { flexShrink: 1 },
});
