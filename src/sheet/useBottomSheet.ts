import { useEffect, useState } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';
import {
  createSheetController,
  type SheetRuntime,
} from './createSheetController';

// Only the sheet renderer and subscription hook need access to these internals.
export const sheetInternals = Symbol('sheetInternals');

type ReadonlyValue = Readonly<Pick<SharedValue<number>, 'value' | 'get'>>;
type Core<T> = ReturnType<typeof createSheetController<T>>;

export type BottomSheetController<T = void> = Readonly<
  Core<T>['controller'] & {
    progress: ReadonlyValue;
    position: ReadonlyValue;
    animatedHeight: ReadonlyValue;
    [sheetInternals]: Pick<
      Core<T>,
      'store' | 'setActive' | 'dismiss' | 'resize' | 'settleDrag'
    > & {
      values: {
        progress: SharedValue<number>;
        position: SharedValue<number>;
        animatedHeight: SharedValue<number>;
      };
      attach: (runtime: SheetRuntime) => () => void;
    };
  }
>;

function createBinding<T>(
  progress: SharedValue<number>,
  position: SharedValue<number>,
  animatedHeight: SharedValue<number>,
) {
  let renderer: { runtime: SheetRuntime } | undefined;
  const { controller, dispose, release, ...internal } =
    createSheetController<T>({
      getConfig: () => renderer?.runtime.getConfig() ?? {},
      getSnapHeights: () => renderer?.runtime.getSnapHeights() ?? [],
      enter: (transition) => renderer?.runtime.enter?.(transition),
      exit() {
        animatedHeight.set(0);
        progress.set(0);
        renderer?.runtime.exit?.();
      },
      animate(motion) {
        if (renderer) return renderer.runtime.animate(motion);
        // Without a mounted view there is no layout or animation to wait for.
        progress.set(motion.type === 'close' ? 0 : 1);
        motion.complete(0);
      },
    });

  const sheet: BottomSheetController<T> = {
    ...controller,
    progress,
    position,
    animatedHeight,
    [sheetInternals]: {
      ...internal,
      values: { progress, position, animatedHeight },
      attach(runtime) {
        const attachment = { runtime };
        renderer = attachment;
        return () => {
          void Promise.resolve().then(() => {
            if (renderer !== attachment) return;
            try {
              release();
            } finally {
              if (renderer === attachment) {
                renderer = undefined;
                animatedHeight.set(0);
                progress.set(0);
              }
            }
          });
        };
      },
    },
  };

  // Strict Mode replays effect setup immediately after cleanup on first mount.
  let mounted = false;
  function mount() {
    mounted = true;
    return () => {
      mounted = false;
      void Promise.resolve().then(() => {
        if (!mounted) dispose();
      });
    };
  }
  return { sheet, mount };
}

export function useBottomSheet<T = void>(): BottomSheetController<T> {
  const progress = useSharedValue(0);
  const position = useSharedValue(0);
  const animatedHeight = useSharedValue(0);
  const [binding] = useState(() =>
    createBinding<T>(progress, position, animatedHeight),
  );
  useEffect(() => binding.mount(), [binding]);
  return binding.sheet;
}
