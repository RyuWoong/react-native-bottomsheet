# 공개 API

[요구사항](requirements.md) · [아키텍처](architecture.md) · [동작 정책](behavior.md) · [로드맵](roadmap.md)

개발용 패키지는 `@ryuwoong/react-native-bottomsheet`이며 예시에서는 import를 생략했다. 예시의 상품 타입과 콘텐츠 컴포넌트는 앱에서 제공한다.

## 화면 포커스

`<BottomSheetScreen focused={isFocused}>`로 해당 화면의 시트와 스택을 감싼다. `focused`는 내비게이터가 제공하는 현재 화면의 포커스 여부다. 이 컴포넌트는 별도 View를 만들지 않는다. 생략하면 포커스가 있다고 간주하고, 여러 번 감싸면 모든 상위 화면에 포커스가 있을 때만 입력을 받는다. [React Navigation 연결 예제](../README.md#내비게이션-화면에-연결하기)

## 화면 내 시트와 스택

```tsx
function ProductScreen() {
  const [product, setProduct] = useState<Product>();
  const option = useBottomSheet<ProductOption>();
  const coupon = useBottomSheet<Coupon>();
  const stack = useBottomSheetStack();

  async function selectProduct(item: Product) {
    setProduct(item);
    const result = await option.open();
    if (result !== undefined) {
      await addToCart(item, result);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <ProductList onPress={selectProduct} />

      <BottomSheetStack controller={stack} transition="push">
        <BottomSheet
          controller={option}
          snapPoints={['content', '90%']}
          maxHeight="95%"
        >
          {product && (
            <OptionContent
              product={product}
              onSelectCoupon={() => coupon.open()}
              onComplete={(value: ProductOption) => option.close(value)}
              onCancel={() => option.close()}
            />
          )}
        </BottomSheet>

        <BottomSheet controller={coupon} transition="morph">
          <CouponList onSelect={(value: Coupon) => coupon.close(value)} />
        </BottomSheet>
      </BottomSheetStack>
    </View>
  );
}
```

단독 사용 시 `BottomSheetStack`을 생략한다. 스택 전체를 명령형으로 제어할 필요가 없으면 `useBottomSheetStack()`과 스택의 `controller` prop도 생략한다. 데이터는 React 상태와 props로 넘긴다. 초기 API에 `open({ data })`를 추가하지 않는다.

별도 컴포넌트나 Fragment 안에 선언한 `BottomSheet`도 가장 가까운 `BottomSheetStack`에 자동으로 등록된다. 스택 밖에 선언한 시트는 독립적으로 동작한다. 앱에서 별도로 등록 함수를 호출할 필요는 없다.

### 콘텐츠 측정

화면 내 시트의 `contentSizing` prop과 전역 `open`의 두 번째 인자에 같은 옵션을 사용할 수 있다.

| 설정 | 측정 방식 |
| --- | --- |
| `natural` (기본값) | 선택한 지점과 무관하게 가용 높이와 `maxHeight` 범위에서 자연 높이를 측정한다. |
| `viewport` | 고정·비율 지점에서는 해당 높이 안에 콘텐츠를 배치한다. 혼합 지점에 ScrollView나 FlatList를 넣을 때 사용한다. |

`snapPoints`에 `'content'`가 없으면 설정과 관계없이 `viewport`를 사용한다. `snapPoints`를 생략하면 기본값이 `['content']`이므로 `natural`이 적용된다. [목록 예제](../README.md#scrollview와-flatlist-사용하기)

### Controller

```ts
type BottomSheetTransition = 'push' | 'switch' | 'morph';
type SnapPoint = number | `${number}%` | 'content';
type ContentSizing = 'natural' | 'viewport';
type MountBehavior = 'always' | 'lazy' | 'keepMounted';
type KeyboardBehavior = 'interactive' | 'resize' | 'none';

type OpenOptions = {
  transition?: BottomSheetTransition;
  snapIndex?: number;
};
```

| 호출 | 의미 |
| --- | --- |
| `useBottomSheet<T>()` | 결과 타입 T를 갖는 시트 Controller 생성 |
| `sheet.open(options?)` | 결과를 기다리는 Promise 반환. 결과 타입은 T 또는 undefined |
| `sheet.close(value)` | 결과를 전달하며 닫기 |
| `sheet.close()` | 결과 없이 닫기 |
| `sheet.snapTo(index)` | 선언 인덱스로 이동. 실제 높이가 같아도 지정한 인덱스를 유지하고, 잘못된 인덱스는 무시 |
| `sheet.expand()` / `sheet.collapse()` | 실제 최대 / 최소 높이로 이동 |

닫힘 애니메이션 중 같은 시트에 `open()`을 여러 번 호출하면 첫 요청의 `snapIndex`와 `transition`만 적용해 한 번 다시 연다. 모든 재호출은 다음 열기에 대한 동일한 Promise를 반환한다.

```tsx
const selected = await coupon.open({ transition: 'switch', snapIndex: 0 });
```

이 호출로 진입할 때는 `switch`를 적용하고 이전 시트로 복귀할 때도 `switch`를 역재생한다. 다음 호출의 기본값은 바뀌지 않는다.

### 스택 제어와 상태 구독

`useBottomSheetStack()`으로 만든 Controller를 `<BottomSheetStack controller={stack}>`에 연결한다. 새 시트는 개별 Controller의 `open()`으로 연다.

아래 예시는 각각 [A, B, C, D]에서 시작한다. A가 첫 시트이고 D가 최상위다. `b`는 B의 시트 Controller다.

| 호출 | 동작 | 남은 스택 |
| --- | --- | --- |
| `stack.pop()` | 최상위 시트 하나 닫기 | [A, B, C] |
| `stack.pop(2)` | 위에서부터 최대 2개 닫기 | [A, B] |
| `stack.popTo(b)` | B 위의 시트만 닫기 | [A, B] |
| `stack.popToTop()` | 처음 열린 시트만 남기기 | [A] |
| `stack.closeAll()` | 모든 시트 닫기 | [] |

`stack.pop(n)`은 위에서부터 최대 n개를 닫는다. n이 스택 크기를 초과하면 `closeAll()`과 동일하게 동작한다. 여러 시트를 닫아도 최상위 시트만 한 번 전환한다. 닫을 대상 중 나머지 시트는 즉시 제거한다. [동작 정책](behavior.md)에 예외 처리와 Promise 완료 시점을 정리했다.

스택 상태는 `useBottomSheetStackState(stack)`으로 별도 구독한다. 제어만 필요하면 구독 Hook은 생략한다.

## 전역 호출

```tsx
function DeleteButton() {
  const globalSheet = useGlobalBottomSheet();

  async function confirmDelete() {
    const confirmed = await globalSheet.open<boolean>(
      <ConfirmSheet message="상품을 삭제할까요?" />
    );
    if (confirmed === true) await deleteProduct();
  }

  return <Button title="삭제" onPress={confirmDelete} />;
}

// 컴포넌트 외부
function showNotice() {
  return bottomSheet.open(<NoticeSheet />, { transition: 'push' });
}
```

앱 루트에서 `BottomSheetProvider`로 내비게이터를 감싼다. Hook은 가장 가까운 Provider를 사용하고, 외부 호출은 마지막으로 마운트된 Provider를 사용한다. Provider가 없으면 Hook은 오류를 던지고 외부 호출은 거부된 Promise를 반환한다.

- 두 진입점은 같은 Provider의 전역 스택을 공유한다. 같은 JSX를 여러 번 전달해도 호출마다 별도 시트가 쌓인다. 각 시트는 `close(value)`로 자신의 결과만 반환한다.
- 두 번째 인자는 `snapIndex`와 개별 시트 설정을 받는다. `controller`, `children`, `mountBehavior`는 전역 호출 옵션에서 제외한다. 가려진 시트는 유지하고 닫힘이 끝나면 제거한다. Provider가 제거되면 대기 중인 호출은 `undefined`로 완료된다.
- 전역 콘텐츠는 내비게이터와 형제인 Root Host에서 렌더링된다. 화면의 Context가 필요하면 [예제](../example/App.tsx)처럼 호출한 화면에서 값이나 콜백을 전달한다.

## 시트 내부에서 Controller 접근

화면 내 시트와 전역 시트 모두 `useBottomSheetContext<T>()`를 기본 제공한다. 콘텐츠와 그 하위 컴포넌트는 자신이 속한 시트의 기존 Controller에 접근한다. 화면 내 시트에서는 앱 루트에 `BottomSheetProvider`를 설치하지 않아도 된다.

```tsx
function ConfirmSheet({ message }: { message: string }) {
  const { close } = useBottomSheetContext<boolean>();

  return (
    <View>
      <Text>{message}</Text>
      <Button title="확인" onPress={() => close(true)} />
      <Button title="취소" onPress={() => close(false)} />
    </View>
  );
}
```

위 예시에서 확인은 `true`, 명시적인 취소는 `false`를 반환한다. 결과 없이 닫으려면 `close()`를 호출한다. 앱에서 Controller를 직접 관리하는 경우 일반 React props로 하위 컴포넌트에 전달해도 된다.

## 공통 설정과 스타일

아래 값은 앱이 지정한 예시다. 라이브러리 기본값은 다음 표에 구분했다.

```tsx
<BottomSheetProvider
  defaultOptions={{
    transition: 'push',
    maxHeight: '95%',
    keyboardBehavior: 'interactive',
    mountBehavior: 'lazy',
  }}
  defaultStyles={{
    container: { backgroundColor: '#fff', borderTopLeftRadius: 24 },
    backdrop: { backgroundColor: 'rgba(0,0,0,0.5)' },
    handle: { paddingVertical: 12 },
    handleIndicator: { width: 40, height: 4 },
    content: { paddingHorizontal: 20 },
  }}
>
  <Navigation />
</BottomSheetProvider>
```

### Provider 공통 옵션

`defaultOptions`는 아래 11개 옵션을 선택적으로 받는다. `controller`, `children`, 라이프사이클 이벤트는 공통 옵션에서 제외한다. 공통 스타일은 `defaultStyles`, 개별 시트 스타일은 `styles`로 지정한다.

| 속성 | 공통 설정에서 허용하는 값 | 기본 동작 |
| --- | --- | --- |
| `snapPoints` | 숫자, 비율, `'content'` 혼합 배열 | `['content']` |
| `maxHeight` | 숫자 또는 비율 | Safe Area 제외 가용 높이 |
| `initialSnapIndex` | 선언 인덱스 | 유효한 `open({ snapIndex })` → 유효한 `initialSnapIndex` → `0` 순으로 선택 |
| `transition` | `push`, `switch`, `morph` | `push` |
| `mountBehavior` | `always`, `lazy`, `keepMounted` | 화면 내 시트에만 적용하며 기본값은 `lazy` |
| `keyboardBehavior` | `interactive`, `resize`, `none` | `interactive` |
| `handle` | boolean | `true`이면 기본 Handle 표시, `false`이면 Handle과 시트 드래그 비활성화 |
| `backdrop` | boolean | `true`. `false`이면 전환 완료 후 Backdrop을 제거하고 시트 밖의 배경 터치를 허용 |
| `dismissOnBackdropPress` | boolean | `true`. Backdrop이 있을 때 누르면 최상위 시트만 닫힘 |
| `dismissOnBackPress` | boolean | `true`. Android 뒤로 가기로 대상 시트만 닫음. `false`면 다른 시트를 건너뛰고 앱에 직접 위임 |
| `dismissOnSwipeDown` | boolean | `true`. 아래로 드래그해 닫을 수 있음. `false`면 실제 최소 Snap Point까지만 이동 |

- **개별 Handle** — 개별 시트는 `handle={true}`, `handle={false}`, `handle={<CustomHandle />}`로 공통 설정을 재정의할 수 있다. `defaultStyles.handle`은 Handle 영역의 스타일이다.
- **전환 우선순위** — 호출 옵션 → 개별 시트 → 스택 → Provider → 라이브러리. 다른 옵션은 해당 설정을 지원하는 계층만 적용한다.
- **스타일 우선순위** — 개별 `styles` → Provider의 `defaultStyles` → 라이브러리. 같은 영역에서 지정하지 않은 스타일 속성은 유지한다. 영역은 `container`, `backdrop`, `handle`, `handleIndicator`, `content`다.
- **공유 Backdrop** — 최상위 시트의 `backdrop`과 `styles.backdrop`을 적용한다. 생략한 스타일 속성은 공통 스타일 우선순위에 따라 결정한다. 최상위 시트가 바뀌면 전환 진행률에 맞춰 표시 여부와 스타일이 바뀐다.
- **전환 중 배경 터치** — 이전 시트와 다음 시트 모두 `backdrop={false}`일 때만 허용한다. 나머지 경우에는 Backdrop의 불투명도와 관계없이 전환이 끝날 때까지 차단한다.
- **Backdrop 터치** — `backdrop={false}`이면 `dismissOnBackdropPress`는 적용되지 않는다. 배경을 어둡게 하지 않고 터치만 차단하려면 Backdrop을 유지하고 `styles.backdrop.backgroundColor`를 `'transparent'`로, `dismissOnBackdropPress`를 `false`로 지정한다.
- **Android Back** — 키보드 → 전역 최상위 시트 → 현재 화면 최상위 시트 → 앱 순으로 처리한다. 대상 시트가 열리거나 닫히는 동안에는 추가 입력을 소비한다.
- **드래그** — 이동 거리와 속도에 따라 한 번에 여러 Snap Point를 건너뛸 수 있다. `dismissOnSwipeDown={false}`는 드래그로 닫는 동작만 제한한다.
- **인덱스 경고** — 잘못된 Snap Index를 전달하면 개발 환경에서만 `console.warn`으로 알린다. 프로덕션에서도 같은 대체 규칙을 적용한다.

## 상태 관찰

### 개별 시트 상태

```ts
type BottomSheetStatus = 'closed' | 'opening' | 'opened' | 'closing';

const { status, isOpen, isActive, currentIndex, height } = useBottomSheetState(sheet);
```

| 필드 | 의미 |
| --- | --- |
| `status` | 닫힘, 열리는 중, 열림, 닫히는 중을 나타내는 생명주기 상태 |
| `isOpen` | 열리기 시작할 때부터 닫힘이 완료될 때까지 true. 다른 시트에 가려져도 유지한다. |
| `isActive` | 단독 시트에서는 `isOpen`과 같다. 스택에서는 열리거나 닫히는 중에도 최상위 시트만 true다. |
| `currentIndex` | 현재 Snap Point의 선언 인덱스 |
| `height` | 마지막으로 확정된 시트 높이. 드래그 중 매 프레임의 높이는 SharedValue로 관찰한다. |

### 스택 상태

```ts
const { size, top, isEmpty, canGoBack } = useBottomSheetStackState(stack);
```

| 필드 | 의미 |
| --- | --- |
| `size` | 열린 시트 수 |
| `top` | 최상위 시트의 Controller |
| `isEmpty` | 스택이 비어 있는지 여부 (`size === 0`) |
| `canGoBack` | 스택에 돌아갈 이전 시트가 있는지 여부 (`size > 1`) |

### 닫힌 시트와 빈 스택의 기본값

```ts
const closedSheet = {
  status: 'closed',
  isOpen: false,
  isActive: false,
  currentIndex: -1,
  height: 0,
};

const emptyStack = {
  size: 0,
  top: undefined,
  isEmpty: true,
  canGoBack: false,
};
```

닫힌 상태를 표시하는 `currentIndex: -1`은 `snapTo()`에 전달할 수 있는 인덱스가 아니다.

### 라이프사이클 이벤트

| 콜백 | 호출 시점 |
| --- | --- |
| `onOpen()` | 열림 시작 |
| `onOpened()` | 열림 완료 |
| `onClose(reason)` | 닫힘 시작 |
| `onClosed(reason)` | 닫힘 완료 |
| `onSnapChange(index, previousIndex)` | 열린 상태에서 Snap Point 변경을 완료한 경우에만 새 선언 인덱스와 이전 선언 인덱스를 순서대로 전달 |

두 닫힘 콜백은 같은 종료 사유를 받는다. `onClosed(reason)` 호출 후 `open()`이 반환한 Promise를 `close(value)`의 결과값으로 완료한다. [상태 변경과 콜백 순서](behavior.md)는 중간 시트를 즉시 제거하는 경우도 포함한다.

```ts
type BottomSheetCloseReason =
  | 'programmatic' // Controller의 close() 또는 close(value)
  | 'gesture'      // 드래그로 닫기
  | 'backdrop'     // Backdrop 터치
  | 'backPress'    // Android 뒤로 가기
  | 'stack'        // pop(), popTo(), popToTop(), closeAll()
  | 'unmount';     // 소속 화면 제거 등으로 열린 시트 종료
```

드래그 도착 높이에 여러 선언 인덱스가 대응하면 현재 인덱스를 우선 유지하고, 후보에 없으면 가장 먼저 선언된 인덱스를 선택한다. 예를 들어 실제 높이가 `[300, 300, 720]`이고 인덱스 2에서 300으로 이동하면 `onSnapChange(0, 2)`를 호출한다. 인덱스 1에서 드래그 후 다시 300에 정착하면 1을 유지하고 이벤트를 보내지 않는다.

### 실시간 애니메이션

개별 시트 Controller는 다음 세 가지 SharedValue만 읽기 전용으로 공개한다. 앱은 애니메이션에서 값을 읽고, 시트의 위치나 높이를 바꿀 때는 Controller 메서드를 호출한다.

| SharedValue | 의미 | 범위 또는 단위 |
| --- | --- | --- |
| `sheet.progress` | 시트 열림 진행률 | 0(닫힘) ~ 1(열림) |
| `sheet.position` | 부모 영역 상단을 기준으로 한 시트 상단의 Y 좌표 | RN 레이아웃 단위 |
| `sheet.animatedHeight` | 드래그와 애니메이션 중의 실시간 시트 높이 | RN 레이아웃 단위 |

```tsx
const sheet = useBottomSheet();
const { progress } = sheet;
const buttonStyle = useAnimatedStyle(() => ({
  opacity: 1 - progress.value,
}));
```

확정된 Snap Point 인덱스는 `useBottomSheetState(sheet).currentIndex`로 구독한다.
