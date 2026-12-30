import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react-native';
import {
  useBottomSheet,
  useBottomSheetState,
  type BottomSheetController,
} from '../src';
import { sheetInternals } from '../src/sheet/useBottomSheet';
import type { SheetMotion } from '../src/sheet/createSheetController';

test('only subscribers rerender; the controller survives parent renders and Strict Mode', async () => {
  const renderOwner = jest.fn();
  const owner = await renderHook(
    () => {
      renderOwner();
      return useBottomSheet<boolean>();
    },
    { wrapper: StrictMode },
  );
  const sheet = owner.result.current;
  const calls = renderOwner.mock.calls.length;
  const view = await renderHook(() => useBottomSheetState(sheet));
  expect(view.result.current.status).toBe('closed');
  let result!: Promise<boolean | undefined>;
  await act(() => {
    result = sheet.open();
    expect(sheet.open()).toBe(result);
  });
  expect(view.result.current).toMatchObject({
    status: 'opened',
    isActive: true,
    isOpen: true,
  });
  expect(sheet.progress.get()).toBe(1);
  expect(renderOwner).toHaveBeenCalledTimes(calls);
  await owner.rerender(undefined);
  expect(owner.result.current).toBe(sheet);
  await act(() => sheet.close(false));
  expect(await result).toBe(false);
  expect(view.result.current).toEqual({
    status: 'closed',
    isOpen: false,
    isActive: false,
    currentIndex: -1,
    height: 0,
  });
  expect(sheet.progress.get()).toBe(0);
});

test('switching controllers unsubscribes from the old store', async () => {
  const { result } = await renderHook(
    () => [useBottomSheet(), useBottomSheet()] as const,
  );
  const [a, b] = result.current;
  const renders = jest.fn();
  const view = await renderHook(
    (controller: BottomSheetController) => {
      renders();
      return useBottomSheetState(controller);
    },
    { initialProps: a },
  );
  await act(() => {
    void a.open();
  });
  expect(view.result.current.isOpen).toBe(true);
  await view.rerender(b);
  const count = renders.mock.calls.length;
  await act(() => a.close());
  expect(renders).toHaveBeenCalledTimes(count);
  expect(view.result.current.isOpen).toBe(false);
  await act(() => {
    void b.open();
  });
  expect(view.result.current.isOpen).toBe(true);
});

test('motion completion drives the snapshot; unmount cancels current and queued requests', async () => {
  const { result, unmount } = await renderHook(() => {
    const sheet = useBottomSheet<number>();
    return { sheet, state: useBottomSheetState(sheet) };
  });
  const { sheet } = result.current;
  const motions: SheetMotion[] = [];
  sheet[sheetInternals].attach({
    getConfig: () => ({ snapPoints: [100, 300] }),
    getSnapHeights: () => [100, 300],
    animate: (motion) => motions.push(motion),
  });
  let first!: Promise<number | undefined>;
  let next!: Promise<number | undefined>;
  await act(() => {
    first = sheet.open({ snapIndex: 1 });
  });
  expect(result.current.state.status).toBe('opening');
  await act(() => motions[0].complete(300));
  expect(result.current.state).toMatchObject({
    status: 'opened',
    currentIndex: 1,
    height: 300,
  });
  await act(() => sheet.collapse());
  await act(() => motions[1].complete(100));
  expect(result.current.state.height).toBe(100);
  await act(() => {
    sheet.close(42);
    next = sheet.open();
    expect(sheet.open()).toBe(next);
  });
  expect(result.current.state.status).toBe('closing');
  await unmount();
  await expect(Promise.all([first, next])).resolves.toEqual([
    undefined,
    undefined,
  ]);
  motions[2].complete(0);
  expect(motions).toHaveLength(3);
  await expect(sheet.open()).resolves.toBeUndefined();
});

test('view cleanup skips immediate reattachment and leaves the owner reusable', async () => {
  const { result } = await renderHook(() => useBottomSheet<number>());
  const sheet = result.current;
  const onClosed = jest.fn();
  const runtime = {
    getConfig: () => ({ onClosed }),
    getSnapHeights: () => [120],
    animate: (motion: SheetMotion) => motion.complete(120),
  };
  const { attach } = sheet[sheetInternals];
  const detach = attach(runtime);
  const first = sheet.open();
  detach();
  const unbind = attach(runtime);
  await Promise.resolve();
  expect(sheet.open()).toBe(first);
  unbind();
  await expect(first).resolves.toBeUndefined();
  expect(onClosed).toHaveBeenCalledWith('unmount');
  const next = sheet.open();
  sheet.close(0);
  await expect(next).resolves.toBe(0);
});
