# React Native Bottom Sheet

React Native New Architecture 전용 바텀시트 라이브러리다. 개발용 패키지 이름은 `@ryuwoong/react-native-bottomsheet`이며 npm 배포는 비활성화했다.

Expo [예제 화면](example/Welcome.tsx)에서 **테마 변경**을 누르면 화면 안에 선언한 시트가 열린다. 테마를 고르면 시트가 닫힌 뒤 선택한 테마가 적용된다. 취소하거나 배경을 누르거나 핸들을 아래로 끌면 기존 테마를 유지한다.

## 전역 시트와 공통 설정

[앱 루트](example/App.tsx)에서 내비게이터를 `BottomSheetProvider`로 감싸면 `useGlobalBottomSheet().open`과 컴포넌트 외부의 `bottomSheet.open`이 하나의 전역 스택을 사용한다. `defaultOptions`와 `defaultStyles`로 화면 내 시트와 전역 시트의 기본값을 지정할 수 있다. [호출 예제와 옵션](docs/api.md#전역-호출)

**전역 실험**에서 **저장 여부 확인**을 누르면 확인 시트가 열린다. **저장 안 함**을 선택하고 **다음 화면으로 이동**을 누르면 첫 전역 시트에 결과가 남아 있다. 전역 시트를 닫은 뒤 **이 화면의 시트 열기** → **전역 시트 열기**를 누르면 Android 뒤로 가기로 전역 시트, 화면 내 시트, 현재 화면 순서로 돌아갈 수 있다.

## 예제에서 높이 확인하기

**시트 높이 실험**을 열면 [높이 예제](example/HeightDemo.tsx)가 `snapPoints={[300, 'content', '60%']}`의 두 번째 지점에서 시작한다. 헤더에는 전환이 끝난 높이를 반올림해 표시한다.

- **콘텐츠**에서 ＋ 또는 −를 누르면 색상 한 줄당 64pt씩 높이가 바뀐다. 최대 높이는 600pt이며 화면의 가용 높이를 넘지 않는다.
- **300pt** 또는 **60%**를 선택하면 색상 수를 바꿔도 선택한 높이를 유지한다. 짧은 시트에서는 색상 띠의 일부만 보인다. **콘텐츠**로 돌아가면 변경된 높이가 적용된다.
- **300pt**에서 색상을 늘리고 **최대**를 누르면 `expand()`가 최신 측정값을 기준으로 가장 높은 지점을 선택한다.
- 핸들을 끌어 지점 사이를 이동할 수 있다. 콘텐츠가 커지면 **콘텐츠** 지점이 **60%**보다 높아질 수 있다.

## 콘텐츠 높이 측정 방식

`'content'`가 포함되면 기본값은 `contentSizing="natural"`이다. 고정 높이나 비율 지점에 머물러도 가용 높이와 `maxHeight` 범위에서 콘텐츠가 얼마나 커졌는지 계속 측정한다. `'content'`가 없으면 자동으로 `viewport`를 적용한다.

## ScrollView와 FlatList 사용하기

목록에 `'content'`와 다른 지점을 함께 쓰면 **`contentSizing="viewport"`를 지정한다.** 작은 지점에서도 목록이 현재 시트 안에서 스크롤되므로 마지막 항목까지 볼 수 있다. 예를 들면 다음과 같다.

```tsx
<BottomSheet
  controller={sheet}
  snapPoints={[360, '60%', 'content']}
  contentSizing="viewport"
  maxHeight={600}
>
  <FlatList
    style={{ flexGrow: 0, flexShrink: 1 }}
    data={items}
    renderItem={renderItem}
  />
</BottomSheet>
```

이 모드에서는 작은 지점에 가려진 콘텐츠가 얼마나 더 커졌는지 알 수 없다. `'content'`로 이동하면 상한까지 다시 측정한다.

**긴 목록에 `snapPoints={['content']}`를 사용하면 시트가 화면의 가용 높이를 가득 채울 수 있다.** `snapPoints`를 생략해도 기본값은 `['content']`다.

- 짧은 목록은 내용에 맞추고 긴 목록만 스크롤하려면 `maxHeight`로 시트 전체 높이를 제한한다. 아래 예제는 가용 높이의 80%까지만 커진다.
- 항목 수와 관계없이 일정한 높이로 열려면 `snapPoints={['60%']}` 또는 `snapPoints={[360]}`처럼 지정한다.

```tsx
<BottomSheet controller={sheet} snapPoints={['content']} maxHeight="80%">
  <FlatList
    style={{ flexGrow: 0, flexShrink: 1 }}
    data={items}
    renderItem={renderItem}
  />
</BottomSheet>
```

`'content'`는 시트 안에 배치된 뷰의 높이를 기준으로 한다. 이때 목록에 `flex: 1`을 주면 높이가 0으로 계산돼 항목이 보이지 않을 수 있다. 위 예제처럼 `ScrollView`와 `FlatList`의 `style`에 `flexGrow: 0`과 `flexShrink: 1`을 지정한다.

### 예제에서 스크롤 확인하기

**스크롤 실험**에서 [ScrollView와 FlatList](example/ScrollDemo.tsx)를 번갈아 선택할 수 있다. 시트는 `snapPoints={[360, '60%', 'content']}`와 `maxHeight={600}`을 사용한다.

- 목록 위의 숫자는 전환 완료 후의 시트 높이와 목록의 `onLayout`에서 측정한 높이다. 핸들, 고정 헤더, 하단 안전 영역은 목록 높이에 포함되지 않는다.
- 각 지점에서 목록을 위로 밀어 **색상 32**와 **마지막 항목**을 확인한다. 핸들을 끌면 시트 높이가 바뀌고, 목록 안에서 끌면 목록 자체가 스크롤된다.

## 키보드 동작 선택하기

[키보드 실험](example/KeyboardDemo.tsx)은 50% 지점에서 열린다. **메모 입력**을 누르고 모드를 바꿔 입력창 위치와 시트 높이를 비교할 수 있다.

| `keyboardBehavior` | 동작 |
| --- | --- |
| `interactive` (기본) | 시트 높이를 유지하며 키보드 위로 올린다. 상단 안전 영역을 넘으면 남은 공간에 맞춘다. |
| `resize` | 키보드를 제외한 가용 높이를 기준으로 비율 지점과 비율 상한을 다시 계산한다. |
| `none` | 시트의 키보드 보정을 끈다. 운영체제나 상위 뷰의 레이아웃 변화는 그대로 적용된다. |

키보드만 닫으면 같은 스냅 지점으로 돌아간다. 핸들을 끌면 키보드를 닫으면서 시트를 움직일 수 있고 손을 놓은 결과가 유지된다. Android에서 Back은 키보드를 먼저 닫는다.

React Native의 기본 `Keyboard` 이벤트를 사용한다. Android에서는 키보드 표시·숨김 완료 시점에 맞춰 보정하므로 키보드와 시트가 동시에 움직이지 않을 수 있다. 입력 폼이 남은 공간보다 길면 앱에서 스크롤 영역을 제공한다.

## 내비게이션 화면에 연결하기

이전 화면을 마운트한 채 다음 화면을 여는 앱에서는 화면마다 `BottomSheetScreen`에 포커스를 전달한다. [Expo 예제](example/App.tsx)는 React Navigation의 `useIsFocused()`를 사용한다. 라이브러리 자체에는 내비게이션 패키지 의존성이 없다.

```tsx
import { useIsFocused } from '@react-navigation/native';
import { BottomSheetScreen } from '@ryuwoong/react-native-bottomsheet';

function OrderScreen() {
  const focused = useIsFocused();
  return (
    <BottomSheetScreen focused={focused}>
      <OrderContent />
    </BottomSheetScreen>
  );
}
```

`OrderContent` 아래에 선언한 단독 시트와 스택에 모두 적용된다. 화면이 가려지면 입력 처리를 중단하고 시트 상태와 `open()`의 Promise를 유지한다. 포커스가 바뀔 때 시트를 조건부로 제거하면 언마운트로 처리되므로 마운트를 유지한다. 화면 전환이 없는 곳에서는 래퍼를 생략할 수 있다.

- **스택 실험**에서 수량을 바꾸고 쿠폰 선택 → 다음 화면 열기를 누른다. Android에서 새 화면의 시트를 연 뒤 Back을 누르면 새 시트가 닫힌다. 한 번 더 누르면 이전 화면의 쿠폰 선택으로 돌아간다.
- **스크롤 실험**에서 지점을 바꾸고 목록을 움직인 뒤 다음 화면을 열었다가 돌아오면 스냅 지점과 스크롤 위치를 확인할 수 있다.

## 화면 안에서 시트 쌓기

[스택 실험](example/StackDemo.tsx)에서 주문 수량을 바꾸고 쿠폰 목록을 연다. 쿠폰을 선택하면 주문 옵션의 수량은 유지되고 할인율만 바뀐다. 상세 화면에서는 중간 시트만 닫거나 첫 시트로 돌아갈 수 있다.

```tsx
import { Button } from 'react-native';
import {
  BottomSheet,
  BottomSheetStack,
  useBottomSheet,
  useBottomSheetStack,
} from '@ryuwoong/react-native-bottomsheet';

function OrderSheets() {
  const stack = useBottomSheetStack();
  const options = useBottomSheet();
  const coupon = useBottomSheet<number>();

  return (
    <>
      <Button title="주문 옵션" onPress={() => void options.open()} />
      <BottomSheetStack controller={stack} transition="push">
        <BottomSheet controller={options}>
          <Button title="쿠폰 선택" onPress={() => void coupon.open()} />
        </BottomSheet>
        <BottomSheet controller={coupon} transition="morph">
          <Button title="10% 적용" onPress={() => coupon.close(10)} />
          <Button title="모두 닫기" onPress={() => stack.closeAll()} />
        </BottomSheet>
      </BottomSheetStack>
    </>
  );
}
```

- 시트는 가장 가까운 스택에 속한다. 스택 명령이나 상태가 필요 없으면 `controller`를 생략할 수 있다. 스택 밖에 선언한 시트는 독립적으로 동작한다.
- 기본 전환은 `push`다. `coupon.open({ transition: 'switch' })`처럼 호출하면 그때만 시트와 스택의 설정을 덮어쓴다. 닫을 때는 열 때 사용한 전환을 역재생한다.
- `useBottomSheetStackState(stack)`으로 `size`, `top`, `isEmpty`, `canGoBack`을 구독한다. [스택 제어](docs/api.md#스택-제어와-상태-구독)에서 여러 장을 닫는 명령을 확인할 수 있다.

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
