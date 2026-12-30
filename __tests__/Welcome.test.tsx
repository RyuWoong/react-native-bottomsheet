import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Welcome } from '../example/Welcome';

async function layout(id: string, height: number) {
  await fireEvent(
    screen.getByTestId(id, { includeHiddenElements: true }),
    'layout',
    { nativeEvent: { layout: { height } } },
  );
}

test('시트에서 선택한 테마가 닫힌 뒤 화면에 반영된다', async () => {
  await render(<Welcome />);
  expect(screen.getByText('@ryuwoong/react-native-bottomsheet')).toBeTruthy();
  expect(screen.queryByText('테마 선택')).toBeNull();
  await layout('bottom-sheet-root', 844);
  await fireEvent.press(screen.getByText('테마 변경'));
  await layout('bottom-sheet-content', 380);
  await waitFor(() => expect(screen.getByLabelText('배경')).toBeEnabled());
  await fireEvent.press(screen.getByText('한낮의 숲'));
  expect(await screen.findByText('Forest')).toBeTruthy();
  expect(screen.queryByText('테마 선택')).toBeNull();
});

test('배경을 누르면 테마를 유지하고 다음 열기에서 다시 측정한다', async () => {
  await render(<Welcome />);
  await layout('bottom-sheet-root', 844);
  for (const height of [340, 390]) {
    await fireEvent.press(screen.getByText('테마 변경'));
    await layout('bottom-sheet-content', height);
    await waitFor(() => expect(screen.getByLabelText('배경')).toBeEnabled());
    await fireEvent.press(screen.getByLabelText('배경'));
    await waitFor(() => expect(screen.queryByText('테마 선택')).toBeNull());
    expect(screen.getByText('Dawn')).toBeTruthy();
  }
});
