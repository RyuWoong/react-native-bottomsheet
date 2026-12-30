# 아키텍처와 개발 환경

[요구사항](requirements.md) · [공개 API](api.md) · [동작 정책](behavior.md) · [로드맵](roadmap.md)

## 설계 원칙

기능별로 코드를 모으고, 상태 전이와 Promise 처리처럼 React 없이 검증할 수 있는 핵심 로직을 분리한다. 처음부터 기능마다 별도의 추상 계층을 만들지 않는다. 아래 표는 책임을 설명하며 실제 파일 수와 디렉터리 이름은 구현하면서 정한다.

| 영역 | 책임 |
| --- | --- |
| 개별 시트 | Controller 명령, 마운트 상태, 활성 호출의 Promise, 콘텐츠 렌더링 |
| 스택 | 시트 순서, 최상위 시트, 전환 선택, 중간 시트 제거, 공유 Backdrop 관리 |
| 전역 | Provider의 공통 설정, Hook과 컴포넌트 외부 호출 연결, 전역 시트 표시 |
| 레이아웃 | 가용 높이와 콘텐츠 측정, Snap Point 해석, 선언 인덱스와 높이 순서 대응 |
| 입력·애니메이션 | Handle 제스처, 시트 위치와 높이 변화, 키보드 대응 |
| 공통 | 실제로 공유하는 Store 구독 로직과 타입 |

## 상태 흐름

자체 Store와 `useSyncExternalStore`를 사용한다. 전역과 화면 내 시트는 동작 규칙을 공유하며 서로의 스택과 결과 대기를 분리한다.

1. **명령** — Controller가 열기·닫기 요청을 받는다. 열린 상태에서 다시 열면 기존 Promise를 반환한다. 닫히는 중에는 첫 열기 요청만 보관하고 이후 호출에 예약된 Promise를 공유한다. 기존 Promise를 완료한 뒤 예약을 한 번 실행한다.
2. **렌더링** — React가 콘텐츠와 Context를 연결한다. 선택 상품 변경 직후 열었다면 변경된 콘텐츠를 기준으로 초기 높이를 측정해야 한다.
3. **프레임 처리** — 시트 내부에서만 Reanimated SharedValue를 갱신한다. Controller는 `progress`, `position`, `animatedHeight`에 대한 읽기만 허용한다. 드래그 매 프레임마다 React 상태를 갱신하지 않는다.
4. **상태 구독** — 확정된 상태 변경을 별도 Hook에서 구독한다. 제어만 하는 컴포넌트는 상태 구독을 요구하지 않는다.
5. **종료** — 닫힘 완료 또는 강제 제거 시 대기 중인 호출을 한 번만 완료한다. [종료 규칙](behavior.md)을 따른다.

## 렌더링 배치

화면 내 시트와 스택은 부모 View를 기준으로 `position: 'absolute'`로 배치한다. 화면 전체를 덮으려면 화면 루트에서 콘텐츠와 형제로 선언한다. 전역 시트는 `BottomSheetProvider` 내부에서 Navigation과 형제인 Root Host에 렌더링한다. 초기에는 Portal이나 별도 네이티브 오버레이를 사용하지 않는다.

```text
BottomSheetProvider (전역 기능 또는 공통 설정 사용 시)
├── Navigation
│   ├── 상품 화면
│   │   ├── FlatList
│   │   └── BottomSheetStack
│   │       ├── 옵션 시트
│   │       └── 쿠폰 시트
│   └── 사이즈 가이드 화면
└── Root Host (전역 시트)
```

- 화면 내 시트는 `BottomSheetProvider` 없이도 동작해야 한다. 기반 라이브러리의 앱 초기 설정은 별도다.
- 화면 내 시트는 부모의 크기와 잘림 설정에 영향을 받는다. Root Host는 일반 화면 전환 중 전역 시트를 유지한다. 초기 버전은 별도 네이티브 Modal 위에 전역 시트를 표시하는 기능을 지원하지 않는다.
- 세 전환 모두 이전 시트의 React 상태를 보존해야 한다. 특히 morph에서 콘텐츠를 다시 마운트하지 않는지 확인한다.

## 스택 등록

`BottomSheetStack`은 하위 트리에 Stack Context를 제공한다. 각 `BottomSheet`는 React 트리에서 가장 가까운 Stack Context 하나에만 등록한다. 중첩된 스택 안의 시트는 바깥 스택에 중복 등록하지 않는다. Stack Context가 없으면 독립적으로 동작한다.

등록은 시트의 소속을 정한다. 실제로 열릴 때만 열린 시트 목록에 추가한다. 조건부 렌더링으로 `BottomSheet` 자체가 제거되면 등록도 해제한다. `lazy` 정책으로 내부 콘텐츠만 언마운트될 때는 시트의 소속을 유지한다.

## 합의한 개발 환경

| 항목 | 선택 |
| --- | --- |
| 프로젝트 | 단일 라이브러리와 Expo 예제 앱 |
| 지원 환경 | React Native New Architecture 전용 |
| 언어 | TypeScript |
| 패키지 관리 | pnpm, pnpm workspace |
| 빌드 | react-native-builder-bob |
| 코드 검사·포맷 | ESLint, Prettier |
| 테스트 | Jest, React Native Testing Library |
| 애니메이션 | react-native-reanimated |
| 제스처 | react-native-gesture-handler |
| Safe Area | react-native-safe-area-context |
| 키보드 | 우선 React Native Keyboard API 사용 |
| 상태 관리 | 자체 Store + useSyncExternalStore |

개발용 패키지 `@ryuwoong/react-native-bottomsheet`는 비공개로 설정한다. Keyboard Controller는 기본 의존성에 포함하지 않는다.

### 초기 검증 조합

| 패키지 | 설치 버전 |
| --- | --- |
| Expo (예제 앱) | 58.1.5 |
| React / React Native | 19.3.0 / 0.88.2 |
| Reanimated / Worklets | 4.7.1 / 0.13.3 |
| Gesture Handler / Safe Area Context | 3.3.0 / 5.11.1 |

라이브러리의 React와 네이티브 모듈은 앱에서 제공하는 peer dependency로 선언한다. 루트에서는 개발용으로, 예제 앱에서는 실행 의존성으로 설치한다. Expo는 예제 앱에만 둔다. 호환 범위는 [package.json](../package.json), 실제 설치 버전은 [잠금 파일](../pnpm-lock.yaml)을 기준으로 한다.
