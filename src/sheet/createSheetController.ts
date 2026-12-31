import type {
  BottomSheetCloseReason,
  BottomSheetTransition,
  OpenOptions,
  SnapPoint,
} from '../index';
import { createSheetStore } from './createSheetStore';
import { dragSpring, timing, type SheetAnimation } from './sheetAnimation';

declare const __DEV__: boolean;

export type SheetMotion = { animation: SheetAnimation } & (
  | {
      type: 'open';
      transition: BottomSheetTransition;
      index: number;
      complete: (height: number) => void;
    }
  | { type: 'snap'; index: number; complete: (height: number) => void }
  | { type: 'close'; transition: BottomSheetTransition; complete: () => void }
);

export type SheetConfig = {
  snapPoints?: readonly SnapPoint[];
  initialSnapIndex?: number;
  transition?: BottomSheetTransition;
  onOpen?: () => void;
  onOpened?: () => void;
  onClose?: (reason: BottomSheetCloseReason) => void;
  onClosed?: (reason: BottomSheetCloseReason) => void;
  onSnapChange?: (index: number, previousIndex: number) => void;
};

export type SheetRuntime = {
  // Read the latest props and measured heights, in declaration order.
  getConfig: () => SheetConfig;
  getSnapHeights: () => readonly number[];
  animate: (motion: SheetMotion) => void;
  enter?: (transition: BottomSheetTransition) => void;
  exit?: () => void;
};

function createRequest<T>(options: OpenOptions) {
  let resolve!: (result: T | undefined) => void;
  const promise = new Promise<T | undefined>((done) => {
    resolve = done;
  });
  return { options: { ...options }, promise, resolve };
}

function validIndex(index: number, count: number) {
  if (Number.isInteger(index) && index >= 0 && index < count) return true;
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`Invalid snap index ${index} for ${count} snap points`);
  }
  return false;
}

export function createSheetController<T = void>(runtime: SheetRuntime) {
  const { getSnapshot, subscribe, update } = createSheetStore();
  type Request = ReturnType<typeof createRequest<T>>;
  let current: Request | undefined;
  let queued: Request | undefined;
  let transition: BottomSheetTransition = 'push';
  let closing: BottomSheetCloseReason | undefined;
  let disposed = false;
  // Completions may arrive after another animation has taken over.
  let motionId = 0;

  function start(request: Request) {
    current = request;
    const id = ++motionId;
    const config = runtime.getConfig();
    const count = config.snapPoints?.length ?? 1;
    const requested = request.options.snapIndex;
    const initial = config.initialSnapIndex ?? 0;
    const index =
      requested !== undefined && validIndex(requested, count)
        ? requested
        : validIndex(initial, count)
          ? initial
          : 0;
    transition = request.options.transition ?? config.transition ?? 'push';
    update({ status: 'opening', isActive: true, currentIndex: index });
    if (id !== motionId) return;
    runtime.enter?.(transition);
    if (id !== motionId) return;
    config.onOpen?.();
    if (id !== motionId) return;
    runtime.animate({
      type: 'open',
      animation: timing.open,
      index,
      transition,
      complete(height) {
        if (id !== motionId) return;
        ++motionId;
        update({ status: 'opened', height });
        if (current === request && !closing) runtime.getConfig().onOpened?.();
      },
    });
  }

  // Keep promise identity even when multiple callers await the same opening.
  function open(options: OpenOptions = {}) {
    if (disposed) return Promise.resolve(undefined);
    if (closing) {
      queued ??= createRequest<T>(options);
      return queued.promise;
    }
    if (current) return current.promise;
    const request = createRequest<T>(options);
    start(request);
    return request.promise;
  }

  function finish(reason: BottomSheetCloseReason, value?: T) {
    const request = current;
    if (!request) return;
    ++motionId;
    current = undefined;
    try {
      update({ status: 'closed' });
      runtime.exit?.();
      runtime.getConfig().onClosed?.(reason);
    } finally {
      request.resolve(value);
      closing = undefined;
      const next = queued;
      queued = undefined;
      if (next && !disposed) start(next);
    }
  }

  function close(
    value?: T,
    reason: BottomSheetCloseReason = 'programmatic',
    animation: SheetAnimation = timing.close,
  ) {
    if (disposed || !current || closing) return;
    closing = reason;
    const id = ++motionId;
    const immediate = !getSnapshot().isActive;
    if (!immediate) update({ status: 'closing' });
    if (id !== motionId) return;
    runtime.getConfig().onClose?.(reason);
    if (id !== motionId) return;
    if (immediate) {
      finish(reason, value);
      return;
    }
    runtime.animate({
      type: 'close',
      animation,
      transition,
      complete() {
        if (id === motionId) finish(reason, value);
      },
    });
  }

  // A conditional view can unmount while its controller owner remains mounted.
  function release() {
    queued?.resolve(undefined);
    queued = undefined;
    if (!current) return;
    ++motionId;
    const notifyClose = !closing;
    closing ??= 'unmount';
    try {
      if (notifyClose) runtime.getConfig().onClose?.('unmount');
    } finally {
      finish(closing);
    }
  }

  function snapTo(index: number, animation: SheetAnimation = timing.snap) {
    const state = getSnapshot();
    if (state.status !== 'opened' || closing) return;
    if (!validIndex(index, runtime.getConfig().snapPoints?.length ?? 1)) return;
    const id = ++motionId;
    runtime.animate({
      type: 'snap',
      animation,
      index,
      complete(height) {
        if (id !== motionId) return;
        ++motionId;
        update({ currentIndex: index, height });
        if (state.currentIndex !== index) {
          runtime.getConfig().onSnapChange?.(index, state.currentIndex);
        }
      },
    });
  }

  function snapToExtreme(extreme: typeof Math.max) {
    if (getSnapshot().status !== 'opened') return;
    const heights = runtime.getSnapHeights();
    if (!heights.length) return;
    const height = extreme(...heights);
    const index = getSnapshot().currentIndex;
    snapTo(heights[index] === height ? index : heights.indexOf(height));
  }

  return {
    controller: {
      open,
      close: (value?: T) => close(value),
      snapTo: (index: number) => snapTo(index),
      expand: () => snapToExtreme(Math.max),
      collapse: () => snapToExtreme(Math.min),
    },
    store: { getSnapshot, subscribe },
    resize: () => snapTo(getSnapshot().currentIndex, timing.resize),
    settleDrag(destination: number | 'close', velocityY: number) {
      const spring = dragSpring(velocityY);
      if (destination === 'close') close(undefined, 'gesture', spring);
      else snapTo(destination, spring);
    },
    setActive(isActive: boolean) {
      if (getSnapshot().isOpen) update({ isActive });
    },
    dismiss: (
      reason: Exclude<BottomSheetCloseReason, 'programmatic' | 'unmount'>,
    ) => close(undefined, reason),
    release,
    dispose() {
      if (disposed) return;
      disposed = true;
      release();
    },
  };
}
