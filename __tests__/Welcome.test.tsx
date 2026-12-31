import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Welcome } from '../example/Welcome';

async function layout(id: string, height: number) {
  for (const view of screen.getAllByTestId(id, {
    includeHiddenElements: true,
  })) {
    await fireEvent(view, 'layout', { nativeEvent: { layout: { height } } });
  }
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

test('콘텐츠 높이와 고정·비율 지점을 오가며 최신 측정값과 상한을 적용한다', async () => {
  await render(<Welcome />);
  await layout('bottom-sheet-root', 800);
  await fireEvent.press(screen.getByText('시트 높이 실험'));
  await layout('bottom-sheet-content', 390);
  expect(await screen.findByText('390 pt')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('색상 추가'));
  await layout('bottom-sheet-content', 454);
  expect(await screen.findByText('454 pt')).toBeTruthy();
  await fireEvent.press(screen.getByText('300pt'));
  expect(await screen.findByText('300 pt')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('색상 삭제'));
  await layout('bottom-sheet-content', 390);
  expect(screen.getByText('300 pt')).toBeTruthy();
  await fireEvent.press(screen.getByText('60%'));
  expect(await screen.findByText('480 pt')).toBeTruthy();
  await fireEvent.press(screen.getByText('콘텐츠'));
  expect(await screen.findByText('390 pt')).toBeTruthy();
  await layout('bottom-sheet-content', 710);
  expect(await screen.findByText('600 pt')).toBeTruthy();
  await layout('bottom-sheet-content', 326);
  expect(await screen.findByText('326 pt')).toBeTruthy();
});

test('혼합 지점은 목록 영역을 현재 높이로 제한하고 콘텐츠 지점의 측정값은 보존한다', async () => {
  await render(<Welcome />);
  await layout('bottom-sheet-root', 800);
  await fireEvent.press(screen.getByText('스크롤 실험'));
  await layout('bottom-sheet-content', 600);
  const viewport = () => screen.getByTestId('bottom-sheet-content');
  expect(await screen.findByText(/시트 360pt/)).toBeTruthy();
  expect(viewport()).toHaveStyle({ maxHeight: 360 });
  await layout('bottom-sheet-content', 360);
  await fireEvent.press(screen.getByText('FlatList'));
  await fireEvent.press(screen.getByText('60%'));
  expect(await screen.findByText(/시트 480pt/)).toBeTruthy();
  expect(viewport()).toHaveStyle({ maxHeight: 480 });
  await layout('bottom-sheet-content', 480);
  await fireEvent.press(screen.getByText('콘텐츠'));
  expect(await screen.findByText(/시트 600pt/)).toBeTruthy();
  expect(viewport()).toHaveStyle({ maxHeight: 600 });
});

test('고정 높이에서 커진 콘텐츠가 비율 지점을 넘으면 expand는 콘텐츠로 이동한다', async () => {
  await render(<Welcome />);
  await layout('bottom-sheet-root', 800);
  await fireEvent.press(screen.getByText('시트 높이 실험'));
  await layout('bottom-sheet-content', 390);
  expect(await screen.findByText('390 pt')).toBeTruthy();
  await fireEvent.press(screen.getByText('300pt'));
  expect(await screen.findByText('300 pt')).toBeTruthy();
  expect(screen.getByTestId('bottom-sheet-content')).toHaveStyle({
    maxHeight: 600,
  });
  await fireEvent.press(screen.getByLabelText('색상 추가'));
  await layout('bottom-sheet-content', 454);
  await fireEvent.press(screen.getByLabelText('색상 추가'));
  await layout('bottom-sheet-content', 518);
  expect(screen.getByText('300 pt')).toBeTruthy();
  await fireEvent.press(screen.getByText('최대'));
  expect(await screen.findByText('518 pt')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: '콘텐츠', selected: true }),
  ).toBeTruthy();
});

test('content가 없으면 콘텐츠 측정 없이 선택한 비율로 표시 영역을 정한다', async () => {
  await render(<Welcome />);
  await layout('bottom-sheet-root', 800);
  await fireEvent.press(screen.getByText('키보드 실험'));
  expect(await screen.findByText('50% · 400pt')).toBeTruthy();
  expect(screen.getByTestId('bottom-sheet-content')).toHaveStyle({
    height: 400,
    maxHeight: 400,
  });
});
