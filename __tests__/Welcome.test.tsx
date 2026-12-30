import { fireEvent, render, screen } from '@testing-library/react-native';
import { Welcome } from '../example/Welcome';

test('예제 앱에 로컬 라이브러리 이름이 표시된다', async () => {
  await render(<Welcome />);
  expect(screen.getByText('@ryuwoong/react-native-bottomsheet')).toBeTruthy();
});

test('예제 화면에서 열기와 닫기가 구독 상태에 반영된다', async () => {
  await render(<Welcome />);
  expect(screen.getByText('closed')).toBeTruthy();
  await fireEvent.press(screen.getByText('열기'));
  expect(screen.getByText('opened')).toBeTruthy();
  await fireEvent.press(screen.getByText('닫기'));
  expect(screen.getByText('closed')).toBeTruthy();
});
