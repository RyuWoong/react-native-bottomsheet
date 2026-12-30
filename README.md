# React Native Bottom Sheet

React Native New Architecture 전용 바텀시트 라이브러리다. 개발용 패키지 이름은 `@ryuwoong/react-native-bottomsheet`이며 npm 배포는 비활성화했다.

현재 패키지 진입점에서는 [공개 타입](src/index.ts)을 제공한다. [Store](src/sheet/createSheetStore.ts)와 [Controller](src/sheet/createSheetController.ts)는 내부 모듈로 구현했다. Expo 예제 앱은 로컬 패키지 이름과 전환 타입을 사용한다. 시트 컴포넌트와 Hook, 실제 애니메이션 및 제스처 연결은 아직 구현 전이다.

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
