import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Text } from 'react-native';
import {
  BottomSheet,
  BottomSheetStack,
  useBottomSheet,
  useBottomSheetStack,
  useBottomSheetStackState,
} from '../src';
import { sheetInternals } from '../src/sheet/useBottomSheet';
import { stackInternals } from '../src/stack/createStack';

async function fixture() {
  const owner = await renderHook(() => ({
    a: useBottomSheet<number>(),
    b: useBottomSheet<number>(),
    c: useBottomSheet<number>(),
    stack: useBottomSheetStack(),
    inner: useBottomSheetStack(),
  }));
  const { a, b, c, stack, inner } = owner.result.current;
  const state = await renderHook(() => useBottomSheetStackState(stack));
  const snapshot = () => state.result.current;
  const topClosed = jest.fn();
  function Wrapped() {
    return (
      <BottomSheet
        controller={b}
        snapPoints={[300]}
        transition="morph"
        dismissOnBackdropPress={false}
      >
        <Text>B</Text>
      </BottomSheet>
    );
  }
  function tree(nested = false) {
    const third = (
      <BottomSheet
        controller={c}
        snapPoints={[360]}
        onClosed={topClosed}
        backdrop={false}
      >
        <Text>C</Text>
      </BottomSheet>
    );
    return (
      <BottomSheetStack controller={stack} transition="switch">
        <BottomSheet controller={a} snapPoints={[420]}>
          <Text>A</Text>
        </BottomSheet>
        <>
          <Wrapped />
        </>
        {nested ? (
          <BottomSheetStack controller={inner}>{third}</BottomSheetStack>
        ) : (
          third
        )}
      </BottomSheetStack>
    );
  }
  const view = await render(tree());
  async function layout() {
    for (const root of screen.getAllByTestId('bottom-sheet-root', {
      includeHiddenElements: true,
    }))
      await fireEvent(root, 'layout', {
        nativeEvent: { layout: { height: 800 } },
      });
  }
  await layout();
  async function open(sheet: typeof a, override = false) {
    let result!: Promise<number | undefined>;
    await act(() => {
      result = sheet.open(override ? { transition: 'push' } : {});
    });
    await waitFor(() =>
      expect(sheet[sheetInternals].store.getSnapshot().status).toBe('opened'),
    );
    return { result };
  }
  return {
    a,
    b,
    c,
    stack,
    inner,
    view,
    tree,
    layout,
    open,
    snapshot,
    topClosed,
  };
}

test('keeps covered sheets mounted and restores the previous controller only after close', async () => {
  const { a, b, c, stack, snapshot, open, topClosed } = await fixture();
  expect(snapshot()).toEqual({
    size: 0,
    isEmpty: true,
    canGoBack: false,
    top: undefined,
  });
  const first = await open(a);
  const second = await open(b);
  expect(snapshot().top).toBe(b);
  expect(a[sheetInternals].store.getSnapshot()).toMatchObject({
    isOpen: true,
    isActive: false,
  });
  expect(screen.getByText('A', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getAllByLabelText('배경')).toHaveLength(1);
  expect(screen.getByLabelText('배경')).toBeDisabled();
  const third = await open(c, true);
  expect(screen.queryByLabelText('배경')).toBeNull();
  expect(stack[stackInternals].getEntries().map((x) => x.transition)).toEqual([
    'switch',
    'morph',
    'push',
  ]);
  expect(b.open()).toBe(second.result);
  await act(() => {
    b.close(0);
  });
  await expect(second.result).resolves.toBe(0);
  expect(snapshot().size).toBe(2);
  expect(snapshot().top).toBe(c);
  await act(() => stack.pop());
  expect(snapshot().top).toBe(c);
  expect(a[sheetInternals].store.getSnapshot().isActive).toBe(false);
  await waitFor(() => expect(snapshot().top).toBe(a));
  expect(a[sheetInternals].store.getSnapshot().isActive).toBe(true);
  await expect(third.result).resolves.toBeUndefined();
  expect(topClosed).toHaveBeenCalledWith('stack');
  await fireEvent.press(screen.getByLabelText('배경'));
  await waitFor(() => expect(snapshot().isEmpty).toBe(true));
  await expect(first.result).resolves.toBeUndefined();
});

test.each(['pop', 'popTo', 'popToTop', 'closeAll'] as const)(
  '%s immediately removes intermediate sheets and animates only the top',
  async (command) => {
    const { a, b, c, stack, snapshot, open } = await fixture();
    const first = await open(a);
    const second = await open(b);
    const third = await open(c);
    await act(() => {
      stack.pop(0);
      stack.popTo(c);
      if (command === 'pop') stack.pop(2);
      else if (command === 'popTo') stack.popTo(a);
      else stack[command]();
    });
    expect(snapshot().top).toBe(c);
    expect(snapshot().size).toBe(command === 'closeAll' ? 1 : 2);
    expect(c[sheetInternals].store.getSnapshot().status).toBe('closing');
    await expect(second.result).resolves.toBeUndefined();
    await waitFor(() =>
      expect(snapshot().size).toBe(command === 'closeAll' ? 0 : 1),
    );
    await expect(third.result).resolves.toBeUndefined();
    if (command !== 'closeAll') await act(() => stack.pop(99));
    await waitFor(() => expect(snapshot().isEmpty).toBe(true));
    await expect(first.result).resolves.toBeUndefined();
  },
);

test('nearest context owns a nested sheet and unmount releases it', async () => {
  const { c, inner, view, tree, layout, open, snapshot } = await fixture();
  await view.rerender(tree(true));
  await layout();
  const third = await open(c);
  expect(snapshot().isEmpty).toBe(true);
  expect(inner[stackInternals].getSnapshot().top).toBe(c);
  await view.unmount();
  await expect(third.result).resolves.toBeUndefined();
  expect(inner[stackInternals].getSnapshot().size).toBe(0);
});

test('a queued reopen keeps its measured height and registers one fresh entry', async () => {
  const { result } = await renderHook(() => ({
    sheet: useBottomSheet(),
    stack: useBottomSheetStack(),
  }));
  const { sheet, stack } = result.current;
  await render(
    <BottomSheetStack controller={stack}>
      <BottomSheet controller={sheet}>
        <Text>content</Text>
      </BottomSheet>
    </BottomSheetStack>,
  );
  await fireEvent(
    screen.getByTestId('bottom-sheet-root', { includeHiddenElements: true }),
    'layout',
    { nativeEvent: { layout: { height: 800 } } },
  );
  await act(() => {
    void sheet.open();
  });
  await fireEvent(screen.getByTestId('bottom-sheet-content'), 'layout', {
    nativeEvent: { layout: { height: 324 } },
  });
  const snapshot = sheet[sheetInternals].store.getSnapshot;
  await waitFor(() => expect(snapshot().status).toBe('opened'));
  await act(() => {
    sheet.close();
    void sheet.open({ transition: 'morph' });
  });
  await waitFor(() =>
    expect(snapshot()).toMatchObject({ status: 'opened', height: 324 }),
  );
  expect(
    stack[stackInternals].getEntries().map((entry) => entry.transition),
  ).toEqual(['morph']);
});
