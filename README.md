# React Native Bottom Sheet

React Native New Architecture 전용 바텀시트 라이브러리다. 개발용 패키지 이름은 `@ryuwoong/react-native-bottomsheet`이며 npm 배포는 비활성화했다.

Expo [예제 화면](example/Welcome.tsx)에서 **테마 변경**을 누르면 화면 안에 선언한 시트가 열린다. 테마를 고르면 시트가 닫힌 뒤 선택한 테마가 적용된다. 취소하거나 배경을 누르거나 핸들을 아래로 끌면 기존 테마를 유지한다.

## 예제에서 높이 확인하기

**시트 높이 실험**을 열면 [높이 예제](example/HeightDemo.tsx)가 `snapPoints={[300, 'content', '60%']}`의 두 번째 지점에서 시작한다. 헤더에는 전환이 끝난 높이를 반올림해 표시한다.

- **콘텐츠**에서 ＋ 또는 −를 누르면 색상 한 줄당 64pt씩 높이가 바뀐다. 최대 높이는 600pt이며 화면의 가용 높이를 넘지 않는다.
- **300pt** 또는 **60%**를 선택하면 색상 수를 바꿔도 선택한 높이를 유지한다. 짧은 시트에서는 색상 띠의 일부만 보인다. **콘텐츠**로 돌아가면 변경된 높이가 적용된다.
- 핸들을 끌어 지점 사이를 이동할 수 있다. 콘텐츠가 커지면 **콘텐츠** 지점이 **60%**보다 높아질 수 있다.

## 화면에 시트 선언하기

앱 루트에 [예제](example/App.tsx)처럼 `GestureHandlerRootView`와 `SafeAreaProvider`를 배치한다. 시트는 부모 영역을 덮으므로 화면 컨테이너의 마지막 자식으로 선언한다. 단독 시트에는 `BottomSheetProvider`가 필요 없다.

```tsx
import { Button, View } from 'react-native';
import {
  BottomSheet,
  useBottomSheet,
  useBottomSheetContext,
} from '@ryuwoong/react-native-bottomsheet';

function Confirm() {
  const sheet = useBottomSheetContext<boolean>();
  return <Button title="확인" onPress={() => sheet.close(true)} />;
}

function Screen({ onConfirm }: { onConfirm: () => void }) {
  const sheet = useBottomSheet<boolean>();
  async function ask() {
    if (await sheet.open()) onConfirm();
  }
  return (
    <View style={{ flex: 1 }}>
      <Button title="열기" onPress={() => void ask()} />
      <BottomSheet controller={sheet}>
        <Confirm />
      </BottomSheet>
    </View>
  );
}
```

`useBottomSheetContext<T>()`는 가장 가까운 시트의 Controller를 반환한다. `open()`은 닫힘이 끝나면 결과를 반환하고, 선택 없이 닫으면 `undefined`를 반환한다. 상태가 필요한 컴포넌트만 `useBottomSheetState(sheet)`로 구독한다.

## 시작하기

루트에서 pnpm 11.23.0을 사용한다. 초기 검증 환경은 Node.js 26.7.0이다.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm example
```

`pnpm example`은 Expo 개발 서버를 시작한다. 터미널에서 iOS는 `i`, Android는 `a`를 눌러 실행할 수 있다. 해당 플랫폼의 시뮬레이터 또는 에뮬레이터가 필요하다.

## 개발 명령

| 명령 | 동작 |
| --- | --- |
| `pnpm build` | Bob으로 ES 모듈과 TypeScript 선언을 lib/에 생성 |
| `pnpm check` | 빌드, 라이브러리·예제 타입 검사, ESLint, Prettier 검사, Jest 순으로 실행 |
| `pnpm test` | Jest로 시트 상태·명령을 검증하고 React Native Testing Library로 예제 화면 테스트 |
| `pnpm format` | 소스와 설정 파일 포맷 |
| `pnpm --dir example exec expo install --check` | Expo SDK와 의존성 버전 비교 |
| `pnpm --dir example exec expo export --platform all` | iOS·Android용 앱 번들을 example/dist/에 생성 |

## 구조

- [src/](src/) — 라이브러리 진입점과 타입
- [example/](example/) — pnpm workspace로 연결한 Expo SDK 58 앱
- [__tests__/](__tests__/) — 컴포넌트 테스트
- [설계 문서](docs/requirements.md) · [개발 환경](docs/architecture.md) · [API](docs/api.md) · [동작 정책](docs/behavior.md) · [로드맵](docs/roadmap.md)
