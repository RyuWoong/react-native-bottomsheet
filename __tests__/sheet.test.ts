import { createSheetStore } from '../src/sheet/createSheetStore';
import {
  createSheetController,
  type SheetMotion,
} from '../src/sheet/createSheetController';

const closed = {
  status: 'closed',
  isOpen: false,
  isActive: false,
  currentIndex: -1,
  height: 0,
};

test('store caches immutable snapshots and unsubscribes listeners independently', () => {
  const store = createSheetStore();
  const initial = store.getSnapshot();
  expect(initial).toEqual(closed);
  const first = jest.fn();
  const second = jest.fn();
  const unsubscribe = store.subscribe(first);
  store.subscribe(second);
  store.update({ status: 'opening', isActive: true });
  const snapshot = store.getSnapshot();
  expect(Object.isFrozen(snapshot)).toBe(true);
  expect(initial).toEqual(closed);
  store.update({ status: 'opening' });
  expect(store.getSnapshot()).toBe(snapshot);
  unsubscribe();
  store.update({ status: 'closed' });
  expect(store.getSnapshot()).toBe(initial);
  expect(first).toHaveBeenCalledTimes(1);
  expect(second).toHaveBeenCalledTimes(2);
});

function setup() {
  const motions: SheetMotion[] = [];
  const heights = [300, 150, 720];
  const config = {
    snapPoints: [300, 'content', '90%'] as const,
    initialSnapIndex: 1,
    onOpen: jest.fn(),
    onOpened: jest.fn(),
    onClose: jest.fn(),
    onClosed: jest.fn(),
    onSnapChange: jest.fn(),
  };
  const sheet = createSheetController<boolean | number>({
    getConfig: () => config,
    getSnapHeights: () => heights,
    animate: (motion) => motions.push(motion),
  });
  function complete() {
    const motion = motions.shift();
    if (!motion) throw new Error('Missing motion');
    if (motion.type === 'close') motion.complete();
    else motion.complete(heights[motion.index]);
  }
  return {
    ...sheet,
    config,
    heights,
    motions,
    complete,
    state: sheet.store.getSnapshot,
  };
}

test('opening and closing publish snapshots before callbacks and settle after onClosed', async () => {
  const { controller, state, config, complete, motions } = setup();
  const log: string[] = [];
  for (const callback of [
    config.onOpen,
    config.onOpened,
    config.onClose,
    config.onClosed,
  ]) {
    callback.mockImplementation(() => log.push(state().status));
  }
  const result = controller.open({ transition: 'morph' });
  void result.then(() => log.push('resolved'));
  expect(controller.open()).toBe(result);
  expect(motions[0]).toMatchObject({
    type: 'open',
    transition: 'morph',
    index: 1,
  });
  expect(state()).toMatchObject({
    status: 'opening',
    isOpen: true,
    isActive: true,
  });
  complete();
  expect(controller.open()).toBe(result);
  expect(state().height).toBe(150);
  controller.close(false);
  controller.close(true);
  expect(motions).toHaveLength(1);
  expect(motions[0]).toMatchObject({ type: 'close', transition: 'morph' });
  expect(state()).toMatchObject({
    status: 'closing',
    isOpen: true,
    isActive: true,
  });
  await Promise.resolve();
  expect(log).toEqual(['opening', 'opened', 'closing']);
  complete();
  expect(state()).toEqual(closed);
  expect(await result).toBe(false);
  expect(log).toEqual(['opening', 'opened', 'closing', 'closed', 'resolved']);
  expect(config.onClosed).toHaveBeenCalledWith('programmatic');
  expect(config.onSnapChange).not.toHaveBeenCalled();
});

test('only the first queued open supplies options and all queued callers share a new promise', async () => {
  const { controller, motions, complete } = setup();
  const previous = controller.open();
  complete();
  controller.close(0);
  const next = controller.open({ snapIndex: 0, transition: 'switch' });
  expect(next).not.toBe(previous);
  expect(controller.open({ snapIndex: 1 })).toBe(next);
  expect(controller.open({ snapIndex: 2 })).toBe(next);
  expect(motions).toHaveLength(1);
  complete();
  expect(await previous).toBe(0);
  expect(motions).toHaveLength(1);
  expect(motions[0]).toMatchObject({ index: 0, transition: 'switch' });
  complete();
  controller.close(true);
  complete();
  expect(await next).toBe(true);
});

test('inactive sheets close immediately without an extra animation', async () => {
  const { controller, state, complete, setActive, motions, config } = setup();
  const result = controller.open();
  complete();
  setActive(false);
  expect(state()).toMatchObject({
    status: 'opened',
    isActive: false,
    isOpen: true,
  });
  config.onClose.mockImplementation(() =>
    expect(state().status).toBe('opened'),
  );
  controller.close(0);
  expect(state()).toEqual(closed);
  expect(motions).toHaveLength(0);
  expect(await result).toBe(0);
});

test.each(['gesture', 'backdrop', 'backPress', 'stack'] as const)(
  '%s dismisses once and ignores stale open completion',
  async (reason) => {
    const { controller, dismiss, complete, state, config } = setup();
    const result = controller.open();
    dismiss(reason);
    complete();
    expect(state().status).toBe('closing');
    expect(config.onOpened).not.toHaveBeenCalled();
    complete();
    expect(await result).toBeUndefined();
    expect(config.onClose).toHaveBeenCalledWith(reason);
    expect(config.onClosed).toHaveBeenCalledWith(reason);
  },
);

test('unmount settles both pending promises and invalidates late completions', async () => {
  const { controller, dispose, complete, state, config } = setup();
  const result = controller.open();
  complete();
  controller.close(5);
  const queued = controller.open();
  dispose();
  dispose();
  complete();
  expect(await Promise.all([result, queued])).toEqual([undefined, undefined]);
  expect(state()).toEqual(closed);
  expect(config.onClosed).toHaveBeenCalledTimes(1);
  expect(config.onOpen).toHaveBeenCalledTimes(1);
});

test('unmount while opening does not require an animation to finish', async () => {
  const { controller, dispose, config } = setup();
  const result = controller.open();
  dispose();
  expect(await result).toBeUndefined();
  expect(config.onClose).toHaveBeenCalledWith('unmount');
  expect(config.onClosed).toHaveBeenCalledWith('unmount');
});

test('uses measured extrema, preserves declaration indices and ignores stale snaps', () => {
  const { controller, complete, state, heights, config } = setup();
  controller.open({ snapIndex: 0 });
  complete();
  controller.expand();
  controller.collapse();
  complete();
  expect(state().currentIndex).toBe(0);
  complete();
  expect(state()).toMatchObject({ currentIndex: 1, height: 150 });
  expect(config.onSnapChange).toHaveBeenCalledWith(1, 0);
  heights[1] = 300;
  controller.collapse();
  complete();
  expect(state()).toMatchObject({ currentIndex: 1, height: 300 });
  expect(config.onSnapChange).toHaveBeenCalledTimes(1);
  controller.snapTo(0);
  complete();
  expect(config.onSnapChange).toHaveBeenLastCalledWith(0, 1);
  controller.expand();
  complete();
  expect(state()).toMatchObject({ currentIndex: 2, height: 720 });
});

test('invalid indices fall back on open and leave an open sheet unchanged', () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    const { controller, complete, state, motions, config } = setup();
    controller.open({ snapIndex: 10 });
    complete();
    expect(state().currentIndex).toBe(1);
    controller.snapTo(-1);
    controller.snapTo(3);
    expect(motions).toHaveLength(0);
    controller.close();
    complete();
    config.initialSnapIndex = 5;
    controller.open();
    expect(state().currentIndex).toBe(0);
    expect(warn).toHaveBeenCalledTimes(4);
  } finally {
    warn.mockRestore();
  }
});

test('onOpen can close without scheduling a stale opening motion', async () => {
  const { controller, config, motions, complete } = setup();
  config.onOpen.mockImplementation(() => controller.close(false));
  const result = controller.open();
  expect(motions.map((motion) => motion.type)).toEqual(['close']);
  complete();
  expect(await result).toBe(false);
  expect(config.onOpened).not.toHaveBeenCalled();
});

test('onClosed can reopen without replacing a queued request', async () => {
  const { controller, config, motions, complete } = setup();
  const first = controller.open();
  complete();
  controller.close(0);
  const next = controller.open({ snapIndex: 2 });
  config.onClosed.mockImplementationOnce(() => {
    expect(controller.open({ snapIndex: 1 })).toBe(next);
  });
  complete();
  expect(await first).toBe(0);
  expect(motions).toHaveLength(1);
  expect(motions[0]).toMatchObject({ type: 'open', index: 2 });
  complete();
  controller.close();
  complete();
  expect(await next).toBeUndefined();
});

test('opening, explicit snaps, content resizing and closing use distinct timing policies', () => {
  const { controller, motions, complete, resize } = setup();
  void controller.open();
  expect(motions[0].animation).toEqual({ duration: 300 });
  complete();
  resize();
  expect(motions[0].animation).toEqual({ duration: 200 });
  complete();
  controller.snapTo(0);
  expect(motions[0].animation).toEqual({ duration: 250 });
  complete();
  controller.close();
  expect(motions[0].animation).toEqual({ duration: 250 });
  complete();
});

test('drag settling and dismissal use clamped critical damping and follow release velocity', async () => {
  const { controller, motions, complete, settleDrag, config } = setup();
  const result = controller.open();
  complete();
  settleDrag(2, -700);
  const animation = motions[0].animation;
  if ('duration' in animation) throw new Error('Expected spring');
  expect(animation.velocity).toBe(700);
  expect(animation.overshootClamping).toBe(true);
  expect(animation.damping ** 2).toBeCloseTo(
    4 * animation.mass * animation.stiffness,
  );
  complete();
  settleDrag('close', 1200);
  expect(motions[0].animation).toEqual({ ...animation, velocity: -1200 });
  expect(config.onClosed).not.toHaveBeenCalled();
  complete();
  expect(config.onClosed).toHaveBeenCalledWith('gesture');
  await expect(result).resolves.toBeUndefined();
});
