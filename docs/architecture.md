# 아키텍처와 개발 환경

[요구사항](requirements.md) · [공개 API](api.md) · [동작 정책](behavior.md) · [로드맵](roadmap.md)

## 설계 원칙

기능별로 코드를 모으고, 상태 전이와 Promise 처리처럼 React 없이 검증할 수 있는 핵심 로직을 분리한다. 처음부터 기능마다 별도의 추상 계층을 만들지 않는다. 아래 표는 책임을 설명하며 실제 파일 수와 디렉터리 이름은 구현하면서 정한다.

| 영역 | 책임 |
| --- | --- |
| 개별 시트 | Controller 명령, 마운트 상태, 활성 호출의 Promise, 콘텐츠 렌더링 |
| 스택 | 시트 순서, 최상위 시트, 전환 선택, 중간 시트 제거 |
| 전역 | Provider의 공통 설정, Hook과 컴포넌트 외부 호출 연결, 전역 시트 표시 |
| 레이아웃 | 가용 높이와 콘텐츠 측정, Snap Point 해석, 선언 인덱스와 높이 순서 대응 |
| 입력·애니메이션 | Handle 제스처, 시트 위치와 높이 변화, 키보드 대응 |
| 공통 | 실제로 공유하는 Store 구독 로직과 타입 |

## 상태 흐름

자체 Store와 `useSyncExternalStore`를 사용한다. 전역과 화면 내 시트는 동작 규칙을 공유하며 서로의 스택과 결과 대기를 분리한다.

1. **명령** — Controller가 열기·닫기 요청을 받는다. 이미 열린 시트에 대한 중복 호출은 기존 Promise를 반환한다.
2. **렌더링** — React가 콘텐츠와 Context를 연결한다. 선택 상품 변경 직후 열었다면 변경된 콘텐츠를 기준으로 초기 높이를 측정해야 한다.
3. **프레임 처리** — Reanimated SharedValue로 위치와 진행률을 갱신한다. 드래그 매 프레임마다 React 상태를 갱신하지 않는다.
4. **상태 구독** — 확정된 상태 변경을 별도 Hook에서 구독한다. 제어만 하는 컴포넌트는 상태 구독을 요구하지 않는다.
5. **종료** — 닫힘 완료 또는 강제 제거 시 대기 중인 호출을 한 번만 완료한다. [종료 규칙](behavior.md)을 따른다.

## 렌더링 배치 제안

화면 내 시트는 화면 루트의 콘텐츠와 형제로 두고 전역 시트는 Provider 내부의 별도 표시 영역에 둔다. 아래 구조는 검증할 후보이며 Portal이나 네이티브 Modal의 채택 여부를 확정하지 않는다.

```text
BottomSheetProvider (전역 기능 또는 공통 설정 사용 시)
├── Navigation
│   ├── 상품 화면
│   │   ├── FlatList
│   │   └── BottomSheetStack
│   │       ├── 옵션 시트
│   │       └── 쿠폰 시트
│   └── 사이즈 가이드 화면
└── 전역 시트 표시 영역
```

- 화면 내 시트는 `BottomSheetProvider` 없이도 동작해야 한다. 기반 라이브러리의 앱 초기 설정은 별도다.
- 화면 루트에 절대 위치로 배치하는 경우 부모의 크기와 잘림 설정에 영향을 받는다. 일반 화면 전환과 네이티브 모달 표시는 따로 검증한다.
- 별도 컴포넌트로 분리한 시트를 스택에 등록하는 방법은 미정이다. Context 등록이 후보에 있다.
- 세 전환 모두 이전 시트의 React 상태를 보존해야 한다. 특히 morph에서 콘텐츠를 다시 마운트하지 않는지 확인한다.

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

버전 범위와 패키지별 의존성 선언 방식은 초기화 전에 호환성을 확인하고 결정한다. Keyboard Controller는 기본 의존성에 포함하지 않는다.
