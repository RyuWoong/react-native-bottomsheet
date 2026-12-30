# React Native Bottom Sheet

React Native New Architecture 전용 바텀시트 라이브러리다. 개발용 패키지 이름은 `@ryuwoong/react-native-bottomsheet`이며 npm 배포는 비활성화했다.

패키지에서 [useBottomSheet](src/sheet/useBottomSheet.ts)와 [useBottomSheetState](src/sheet/useBottomSheetState.ts)를 제공한다. Expo 예제 앱의 열기·닫기 버튼으로 Controller 상태 변화를 확인할 수 있다. 시트 화면과 실제 애니메이션, 제스처는 아직 구현 전이다.

## React에서 상태 구독하기

```tsx
import { Button } from 'react-native';
import {
  useBottomSheet,
  useBottomSheetState,
} from '@ryuwoong/react-native-bottomsheet';

function SheetToggle() {
  const sheet = useBottomSheet();
  const { isOpen } = useBottomSheetState(sheet);
  return (
    <Button
      title={isOpen ? '닫기' : '열기'}
      onPress={() => {
        if (isOpen) sheet.close();
        else void sheet.open();
      }}
    />
  );
}
```

명령만 실행할 컴포넌트는 상태 구독을 생략할 수 있다. [예제](example/Welcome.tsx)에서는 자식 컴포넌트만 구독한다. 화면이 연결되지 않은 상태에서는 높이가 0이고 열림·닫힘 전환은 즉시 끝난다. `open()`의 Promise는 닫거나 소유 컴포넌트가 언마운트될 때까지 대기한다.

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
