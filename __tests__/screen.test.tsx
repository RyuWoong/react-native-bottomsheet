import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { BackHandler, Text } from 'react-native';
import {
  BottomSheet,
  BottomSheetScreen,
  BottomSheetStack,
  useBottomSheet,
  useBottomSheetStack,
  useBottomSheetStackState,
  useBottomSheetState,
} from '../src';

afterEach(() => jest.restoreAllMocks());

test('only the focused screen handles Back and the covered stack keeps its request and snap index', async () => {
  const handlers = new Set<
    Parameters<typeof BackHandler.addEventListener>[1]
  >();
  jest
    .spyOn(BackHandler, 'addEventListener')
    .mockImplementation((_event, handler) => {
      handlers.add(handler);
      return {
        remove() {
          handlers.delete(handler);
        },
      };
    });
  const { result } = await renderHook(() => {
    const first = useBottomSheet<number>();
    const second = useBottomSheet();
    const stack = useBottomSheetStack();
    return {
      first,
      second,
      stack,
      state: useBottomSheetState(first),
      detail: useBottomSheetState(second),
      stackState: useBottomSheetStackState(stack),
    };
  });
  const { first, second, stack } = result.current;
  const onOpen = jest.fn();
  const onClose = jest.fn();
  function tree(home: boolean) {
    return (
      <>
        <BottomSheetScreen focused={home}>
          <BottomSheetStack controller={stack}>
            <BottomSheet
              controller={first}
              snapPoints={[250, 420]}
              onOpen={onOpen}
              onClose={onClose}
            >
              <Text>첫 화면</Text>
            </BottomSheet>
          </BottomSheetStack>
        </BottomSheetScreen>
        <BottomSheetScreen focused={!home}>
          <BottomSheet controller={second} snapPoints={[300]}>
            <Text>다음 화면</Text>
          </BottomSheet>
        </BottomSheetScreen>
      </>
    );
  }
  const view = await render(tree(true));
  for (const root of screen.getAllByTestId('bottom-sheet-root', {
    includeHiddenElements: true,
  })) {
    await fireEvent(root, 'layout', {
      nativeEvent: { layout: { height: 800 } },
    });
  }
  let request!: Promise<number | undefined>;
  await act(() => {
    request = first.open({ snapIndex: 1 });
  });
  await waitFor(() => expect(result.current.state.status).toBe('opened'));
  expect(handlers.size).toBe(1);
  await view.rerender(tree(false));
  expect(handlers.size).toBe(0);
  expect(screen.queryByText('첫 화면')).toBeNull();
  expect(screen.queryByLabelText('배경')).toBeNull();
  expect(result.current.state).toMatchObject({
    isActive: true,
    height: 420,
    currentIndex: 1,
  });
  expect(result.current.stackState.top).toBe(first);
  expect(first.open()).toBe(request);
  await act(() => {
    void second.open();
  });
  await waitFor(() => expect(result.current.detail.status).toBe('opened'));
  expect(handlers.size).toBe(1);
  await act(() => {
    expect([...handlers][0]({ type: 'hardwareBackPress', timeStamp: 1 })).toBe(
      true,
    );
  });
  await waitFor(() => expect(result.current.detail.status).toBe('closed'));
  expect(handlers.size).toBe(0);
  await view.rerender(tree(true));
  expect(handlers.size).toBe(1);
  expect(screen.getByText('첫 화면')).toBeTruthy();
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
  expect(result.current.state.currentIndex).toBe(1);
  await act(() => first.close(42));
  await waitFor(() => expect(result.current.stackState.isEmpty).toBe(true));
  await expect(request).resolves.toBe(42);
});

test('removing a blurred screen settles a standalone sheet even inside a focused child scope', async () => {
  const { result } = await renderHook(() => useBottomSheet());
  const sheet = result.current;
  const closed = jest.fn();
  const view = await render(
    <BottomSheetScreen focused={false}>
      <BottomSheetScreen focused>
        <BottomSheet controller={sheet} snapPoints={[200]} onClosed={closed}>
          <Text>hidden</Text>
        </BottomSheet>
      </BottomSheetScreen>
    </BottomSheetScreen>,
  );
  let pending!: Promise<void | undefined>;
  await act(() => {
    pending = sheet.open();
  });
  expect(screen.queryByText('hidden')).toBeNull();
  expect(
    screen.getByTestId('bottom-sheet-root', { includeHiddenElements: true }),
  ).toHaveProp('pointerEvents', 'none');
  await view.unmount();
  await expect(pending).resolves.toBeUndefined();
  expect(closed).toHaveBeenCalledWith('unmount');
});
