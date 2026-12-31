import {
  useCallback,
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
import type {
  ContentSizing,
  KeyboardBehavior,
  MountBehavior,
  SnapPoint,
} from '../index';
import type { SheetConfig, SheetMotion } from './createSheetController';
import { type BottomSheetController, sheetInternals } from './useBottomSheet';
import { resolveDragTarget, type DragEnd } from './resolveDragTarget';
import { SheetContext } from './useBottomSheetContext';
import { useBottomSheetState } from './useBottomSheetState';
import { useScreenFocus } from './BottomSheetScreen';
import { useSheetKeyboard } from './useSheetKeyboard';
import {
  OptionsContext,
  GlobalOpenContext,
  useSheetStyles,
} from '../global/defaults';
import { StackContext } from '../stack/BottomSheetStack';
import { useStackLayer } from '../stack/useStackLayer';

type Styles = Partial<
  Record<
    'container' | 'backdrop' | 'content' | 'handle' | 'handleIndicator',
    StyleProp<ViewStyle>
  >
>;

export type BottomSheetProps<T = void> = SheetConfig & {
  controller: BottomSheetController<T>;
  children: ReactNode;
  contentSizing?: ContentSizing;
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
  const defaults = useContext(OptionsContext);
  const globalOpen = useContext(GlobalOpenContext);
  const styles = useSheetStyles(props.styles);
  const {
    controller,
    children,
    contentSizing = 'natural',
    keyboardBehavior = defaults.keyboardBehavior ?? 'interactive',
    mountBehavior = defaults.mountBehavior ?? 'lazy',
    handle = defaults.handle ?? true,
    backdrop = defaults.backdrop ?? true,
    dismissOnBackdropPress = defaults.dismissOnBackdropPress ?? true,
    dismissOnBackPress = defaults.dismissOnBackPress ?? true,
    dismissOnSwipeDown = defaults.dismissOnSwipeDown ?? true,
    snapPoints = defaults.snapPoints ?? ['content'],
    maxHeight = defaults.maxHeight,
    initialSnapIndex = defaults.initialSnapIndex,
  } = props;
  const stack = useContext(StackContext);
  const store = stack?.store;
  const state = useBottomSheetState(controller);
  const focused = useScreenFocus();
  // Navigation focus gates input, not stack membership or the open request.
  const receivesInput = focused && state.isActive;
  const internal = controller[sheetInternals];
  const { progress, animatedHeight, position } = internal.values;
  const insets = useContext(SafeAreaInsetsContext);
  const [parent, setParent] = useState(0);
  const [content, setContent] = useState<number>();
  // A queued reopen may keep the content view mounted, so only forget its
  // measurement when React actually detaches that view.
  const contentRef = useCallback((view: ComponentRef<typeof View> | null) => {
    if (!view) setContent(undefined);
  }, []);
  const [motion, setMotion] = useState<SheetMotion>();
  const [openedOnce, setOpenedOnce] = useState(false);
  const mounted =
    state.isOpen ||
    mountBehavior === 'always' ||
    (mountBehavior === 'keepMounted' && openedOnce);
  const root = useRef<ComponentRef<typeof View>>(null);
  const dismissOwnKeyboard = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput();
    if (input && root.current?.contains(input)) Keyboard.dismiss();
  }, []);
  useLayoutEffect(() => {
    if (!focused && state.isActive) dismissOwnKeyboard();
  }, [focused, state.isActive, dismissOwnKeyboard]);
  const { overlap, offset, dragging, beginDrag, endDrag } = useSheetKeyboard(
    root,
    receivesInput,
    keyboardBehavior,
    parent,
  );
  const fullHeight = Math.max(0, parent - (insets?.top ?? 0));
  const visible = Math.max(0, fullHeight - overlap);
  const available = keyboardBehavior === 'resize' ? visible : fullHeight;
  const limit = Math.min(visible, pixels(maxHeight ?? '100%', available));
  const heights = snapPoints.map((point) =>
    Math.min(
      limit,
      point === 'content' ? (content ?? 0) : pixels(point, available),
    ),
  );
  const presentation = {
    visible: backdrop,
    style: styles?.backdrop,
    dismiss: dismissOnBackdropPress,
    moving: dragging || !!motion || state.status !== 'opened',
  };
  const config = {
    ...props,
    snapPoints,
    initialSnapIndex,
    transition: props.transition ?? stack?.transition ?? defaults.transition,
  };
  const latest = useRef({ config, heights, presentation, receivesInput });
  useLayoutEffect(() => {
    latest.current = { config, heights, presentation, receivesInput };
    store?.updateBackdrop(controller, presentation);
  });
  useLayoutEffect(
    () =>
      internal.attach({
        getConfig: () => latest.current.config,
        enter: (transition) =>
          store?.enter(controller, transition, latest.current.presentation),
        exit: () => {
          store?.exit(controller);
          setMotion(undefined);
        },
        getSnapHeights: () => latest.current.heights,
        animate: (next) => {
          if (next.type === 'open') setOpenedOnce(true);
          if (next.type === 'close') dismissOwnKeyboard();
          setMotion(next);
        },
      }),
    [internal, controller, store, dismissOwnKeyboard],
  );

  const index =
    motion && motion.type !== 'close' ? motion.index : state.currentIndex;
  const target = heights[index] ?? 0;
  const closing = motion?.type === 'close';
  const hasContentPoint = snapPoints.includes('content');
  const needsContent = hasContentPoint && content === undefined;
  // The root clips the translated panel. Natural content can therefore keep
  // measuring up to the sheet limit even when a smaller point is visible.
  const measureAtLimit =
    hasContentPoint &&
    (contentSizing === 'natural' ||
      needsContent ||
      snapPoints[index] === 'content' ||
      index < 0);
  const layoutLimit = measureAtLimit ? limit : target;
  // A keyboard hide can relayout the host during dismissal. Keep the closing
  // destination stable so that it cannot restart the outgoing animation.
  const endHeight = closing ? 0 : target;
  const ready = closing || (parent > 0 && !needsContent);
  const active = receivesInput && state.status === 'opened';
  const draggingFrom = useSharedValue(0);

  useLayoutEffect(() => {
    if (!motion || !ready) return;
    let cancelled = false;
    const finish = () => {
      if (cancelled) return;
      motion.complete(endHeight);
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
  }, [motion, closing, endHeight, ready, animatedHeight, progress]);

  useEffect(() => {
    if (active && !dragging && !motion && target !== state.height)
      internal.resize();
  }, [active, dragging, motion, target, state.height, internal]);

  useLayoutEffect(() => {
    if (!receivesInput || globalOpen) return;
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
  }, [active, receivesInput, globalOpen, dismissOnBackPress, internal]);

  const { lift, panelStyle, dimStyle, dim, zIndex } = useStackLayer(
    stack?.entries,
    controller,
    offset,
  );
  useAnimatedReaction(
    () => parent - lift.get(),
    (y) => {
      position.set(y);
    },
  );
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  function startDrag() {
    if (latest.current.receivesInput) beginDrag();
  }
  function settle(drag: DragEnd) {
    endDrag();
    const current = internal.store.getSnapshot();
    if (current.status !== 'opened') return;
    // A worklet can deliver its final event after the screen lost focus.
    if (!latest.current.receivesInput) {
      internal.settleDrag(current.currentIndex, 0);
      return;
    }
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
      scheduleOnRN(startDrag);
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
      style={[base.root, stack && { zIndex }]}
      pointerEvents={receivesInput ? 'box-none' : 'none'}
      onLayout={(event) => {
        const height = event.nativeEvent.layout.height;
        if (height > 0) setParent(height);
      }}
      accessibilityViewIsModal={!stack && backdrop && receivesInput}
      accessibilityElementsHidden={!receivesInput}
      importantForAccessibility={receivesInput ? 'auto' : 'no-hide-descendants'}
    >
      {!stack && state.isOpen && backdrop && (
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
                transformOrigin: 'top center',
              },
              panelStyle,
              (!state.isOpen || target <= 0) && { opacity: 0 },
            ]}
            pointerEvents={active ? 'auto' : 'none'}
          >
            <View
              style={{
                height: hasContentPoint ? undefined : target,
                maxHeight: layoutLimit || undefined,
                paddingBottom: Math.max(0, (insets?.bottom ?? 0) - overlap),
              }}
              ref={contentRef}
              testID="bottom-sheet-content"
              onLayout={(event) => {
                if (!hasContentPoint) return;
                const measured = event.nativeEvent.layout.height;
                // A clipped viewport does not reveal the natural content height.
                if (
                  measureAtLimit ||
                  PixelRatio.getPixelSizeForLayoutSize(measured) <
                    PixelRatio.getPixelSizeForLayoutSize(layoutLimit)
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
            {dim && (
              <Animated.View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  { backgroundColor: '#000' },
                  dimStyle,
                ]}
              />
            )}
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
