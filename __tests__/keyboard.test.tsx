import { act, renderHook } from '@testing-library/react-native';
import { Keyboard, type KeyboardEvent } from 'react-native';
import {
  keyboardOverlap,
  useSheetKeyboard,
} from '../src/sheet/useSheetKeyboard';

afterEach(() => jest.restoreAllMocks());

test.each([
  [800, 500, 300],
  [650, 500, 150],
  [500, 500, 0],
  [400, 500, 0],
  [900, 100, 600],
])(
  'host bottom %i and keyboard top %i only compensate the overlap',
  (bottom, top, expected) => {
    expect(keyboardOverlap(bottom, top, 600)).toBe(expected);
  },
);

async function setup() {
  const root = {
    current: { getBoundingClientRect: () => ({ bottom: 800 }) },
  } as unknown as Parameters<typeof useSheetKeyboard>[0];
  const listeners = jest.spyOn(Keyboard, 'addListener');
  const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {});
  const view = await renderHook(
    ({
      active,
      mode,
    }: {
      active: boolean;
      mode: 'interactive' | 'none' | 'resize';
    }) => useSheetKeyboard(root, active, mode, 800),
    { initialProps: { active: true, mode: 'interactive' } },
  );
  async function emit(name: 'keyboardWillShow' | 'keyboardWillHide') {
    const callback = listeners.mock.calls.find(([type]) => type === name)?.[1];
    if (!callback) throw new Error('Missing keyboard listener');
    await act(() =>
      callback({
        endCoordinates: { screenY: 500 },
        duration: 0,
      } as KeyboardEvent),
    );
  }
  return { ...view, emit, dismiss };
}

test.each([true, false])(
  'handle drag freezes adjustment until release (early hide %s)',
  async (early) => {
    const { result, emit, dismiss } = await setup();
    await emit('keyboardWillShow');
    expect(result.current.overlap).toBe(300);
    await act(() => result.current.beginDrag());
    expect(dismiss).toHaveBeenCalledTimes(1);
    if (early) await emit('keyboardWillHide');
    expect(result.current.overlap).toBe(300);
    await act(() => result.current.endDrag());
    if (!early) await emit('keyboardWillHide');
    expect(result.current.overlap).toBe(0);
    expect(result.current.dragging).toBe(false);
  },
);

test('changing behavior or deactivating the sheet clears keyboard adjustment', async () => {
  const { result, emit, rerender } = await setup();
  await emit('keyboardWillShow');
  await rerender({ active: true, mode: 'resize' });
  expect(result.current.overlap).toBe(300);
  await rerender({ active: true, mode: 'none' });
  expect(result.current.overlap).toBe(0);
  await rerender({ active: false, mode: 'interactive' });
  expect(result.current.overlap).toBe(0);
});
