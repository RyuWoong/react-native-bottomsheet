import { createRef, useImperativeHandle, useState, type Ref } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { BackHandler, Text } from 'react-native';
import {
  BottomSheet,
  BottomSheetProvider,
  bottomSheet,
  useBottomSheet,
  useBottomSheetContext,
  useGlobalBottomSheet,
  type GlobalBottomSheet,
} from '../src';

afterEach(() => jest.restoreAllMocks());

function Capture({ ref }: { ref: Ref<GlobalBottomSheet> }) {
  const host = useGlobalBottomSheet();
  useImperativeHandle(ref, () => host, [host]);
  return null;
}

function Counter() {
  const [count, setCount] = useState(0);
  const sheet = useBottomSheetContext<number>();
  return (
    <>
      <Text onPress={() => setCount((n) => n + 1)}>수량 {count}</Text>
      <Text onPress={() => sheet.close(count)}>완료</Text>
    </>
  );
}
async function layout() {
  for (const root of screen.getAllByTestId('bottom-sheet-root', {
    includeHiddenElements: true,
  })) {
    await fireEvent(root, 'layout', {
      nativeEvent: { layout: { height: 800 } },
    });
  }
}
test('hook and external calls stack identical elements independently and preserve the covered sheet', async () => {
  const ref = createRef<GlobalBottomSheet>();
  const onOpened = jest.fn();
  const onClosed = jest.fn();
  const content = <Counter />;
  await render(
    <BottomSheetProvider
      defaultOptions={{
        snapPoints: [200, 400],
        initialSnapIndex: 1,
        maxHeight: 350,
        mountBehavior: 'keepMounted',
        handle: false,
      }}
    >
      <Capture ref={ref} />
    </BottomSheetProvider>,
  );
  const api = ref.current!;
  let first!: Promise<number | undefined>;
  let second!: Promise<number | undefined>;
  await act(() => {
    first = api.open<number>(content, { onOpened, onClosed });
  });
  await layout();
  await waitFor(() => expect(onOpened).toHaveBeenCalledTimes(1));
  expect(screen.getByTestId('bottom-sheet-content')).toHaveStyle({
    height: 350,
  });
  await fireEvent.press(screen.getByText('수량 0'));
  await act(() => {
    second = bottomSheet.open<number>(content, {
      onOpened,
      onClosed,
      snapIndex: 0,
    });
  });
  expect(second).not.toBe(first);
  await layout();
  await waitFor(() => expect(onOpened).toHaveBeenCalledTimes(2));
  expect(screen.getByTestId('bottom-sheet-content')).toHaveStyle({
    height: 200,
  });
  await fireEvent.press(screen.getByText('완료'));
  await waitFor(() => expect(onClosed).toHaveBeenCalledTimes(1));
  await expect(second).resolves.toBe(0);
  expect(screen.getByText('수량 1')).toBeTruthy();
  await fireEvent.press(screen.getByText('완료'));
  await waitFor(() =>
    expect(
      screen.queryByTestId('bottom-sheet-root', {
        includeHiddenElements: true,
      }),
    ).toBeNull(),
  );
  await expect(first).resolves.toBe(1);
  expect(onClosed).toHaveBeenCalledTimes(2);
});

test('global Back delegation skips local sheets and restores them after close', async () => {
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
  const opened = jest.fn();
  function Local() {
    const sheet = useBottomSheet();
    return (
      <>
        <Text onPress={() => void sheet.open()}>열기</Text>
        <BottomSheet
          controller={sheet}
          styles={{ content: { paddingTop: 16 } }}
          onOpened={opened}
        >
          <Text>화면</Text>
        </BottomSheet>
      </>
    );
  }
  await render(
    <BottomSheetProvider
      defaultOptions={{ snapPoints: [300], handle: false, backdrop: false }}
      defaultStyles={{ content: { paddingTop: 8, paddingLeft: 12 } }}
    >
      <Local />
    </BottomSheetProvider>,
  );
  await layout();
  await fireEvent.press(screen.getByText('열기'));
  await waitFor(() => expect(opened).toHaveBeenCalledTimes(1));
  expect(screen.getByText('화면').parent).toHaveStyle({
    paddingTop: 16,
    paddingLeft: 12,
  });
  expect(screen.queryByLabelText('배경')).toBeNull();
  await act(() => {
    void bottomSheet.open(<Counter />, {
      onOpened: opened,
      dismissOnBackPress: false,
      backdrop: true,
      handle: <Text>핸들</Text>,
    });
  });
  await layout();
  await waitFor(() => expect(opened).toHaveBeenCalledTimes(2));
  expect(screen.getByText('핸들')).toBeTruthy();
  expect(handlers.size).toBe(1);
  expect([...handlers][0]({ type: 'hardwareBackPress', timeStamp: 1 })).toBe(
    false,
  );
  await fireEvent.press(screen.getByLabelText('배경'));
  await waitFor(() => expect(screen.queryByText('완료')).toBeNull());
  expect(handlers.size).toBe(1);
  await act(() => {
    expect([...handlers][0]({ type: 'hardwareBackPress', timeStamp: 1 })).toBe(
      true,
    );
  });
  await waitFor(() => expect(screen.queryByText('화면')).toBeNull());
});

test('unmount settles pending requests and detaches both entry points', async () => {
  const ref = createRef<GlobalBottomSheet>();
  const view = await render(
    <BottomSheetProvider>
      <Capture ref={ref} />
    </BottomSheetProvider>,
  );
  const api = ref.current!;
  let pending!: Promise<void | undefined>;
  await act(() => {
    pending = api.open(<Counter />);
  });
  await view.unmount();
  await expect(pending).resolves.toBeUndefined();
  await expect(api.open(<Counter />)).rejects.toThrow('BottomSheetProvider');
  await expect(bottomSheet.open(<Counter />)).rejects.toThrow(
    'BottomSheetProvider',
  );
});
