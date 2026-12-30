import { render, screen } from '@testing-library/react-native';
import { Welcome } from '../example/Welcome';

test('예제 앱에 로컬 라이브러리 이름이 표시된다', async () => {
  await render(<Welcome />);
  expect(screen.getByText('@ryuwoong/react-native-bottomsheet')).toBeTruthy();
});
