# 공개 API

[요구사항](requirements.md) · [아키텍처](architecture.md) · [동작 정책](behavior.md) · [로드맵](roadmap.md)

구현 전 사용 계약을 기록한다. 패키지 이름이 정해지지 않아 import는 생략했다. 예시의 상품 타입과 콘텐츠 컴포넌트는 앱에서 제공한다.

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

### Controller

```ts
type BottomSheetTransition = 'push' | 'switch' | 'morph';
type SnapPoint = number | `${number}%` | 'content';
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
| `sheet.snapTo(index)` | 선언 인덱스로 이동 |
| `sheet.expand()` / `sheet.collapse()` | 실제 최대 / 최소 높이로 이동 |

```tsx
const selected = await coupon.open({ transition: 'switch', snapIndex: 0 });
```

이 호출에만 `switch`를 적용한다. 스택 Controller의 `pop()`, `popTo(sheet)`, `popToTop()`, `closeAll()`은 제안된 메서드이며 최종 목록은 미정이다.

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

두 진입점 모두 `BottomSheetProvider`가 필요하다. 화면 내 시트와 동일하게 `close(value)`로 결과를 반환한다. 전역 콘텐츠에서 자기 시트의 `close`를 얻는 방법은 `useBottomSheetContext<T>()`가 후보이며 미정이다.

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

| 속성 | 지원 범위 | 기본 동작 |
| --- | --- | --- |
| `snapPoints` | 숫자, 비율, `'content'` 혼합 배열 | `['content']` |
| `maxHeight` | 숫자 또는 비율 | Safe Area 제외 가용 높이 |
| `initialSnapIndex` | 선언 인덱스 | `0`, 호출 시 `snapIndex` 우선 |
| `transition` | `push`, `switch`, `morph` | 기본 프리셋 미정 |
| `mountBehavior` | `always`, `lazy`, `keepMounted` | `lazy` |
| `keyboardBehavior` | `interactive`, `resize`, `none` | `interactive` 제안 |
| `handle` | boolean 또는 커스텀 React 요소 | 기본 Handle 표시 |
| `styles` | 영역별 스타일 객체 | 공통 스타일 상속 |

- **전환 우선순위** — 호출 옵션 → 개별 시트 → 스택 → Provider → 라이브러리. 다른 옵션은 해당 설정을 지원하는 계층만 적용한다. `defaultOptions`의 전체 허용 키는 미정이다.
- **스타일 우선순위** — 개별 `styles` → Provider의 `defaultStyles` → 라이브러리. 같은 영역에서 지정하지 않은 스타일 속성은 유지한다. 영역은 `container`, `backdrop`, `handle`, `handleIndicator`, `content`다.
- **닫기 옵션 제안** — `backdrop`, `dismissOnBackdropPress`, `dismissOnSwipeDown`, `dismissOnBackPress`의 이름과 기본값, 배경 터치 전달 정책은 미정이다.

## 상태 관찰

라이프사이클 이벤트, 별도 구독 Hook, 실시간 SharedValue를 모두 제공한다. 아래 필드명과 세부 시점은 공개 계약 확정 전의 예시다.

| 수단 | 예시 | 목적 |
| --- | --- | --- |
| 시트 이벤트 | `onOpen`, `onOpened`, `onClose`, `onClosed`, `onSnapChange` | 열기·닫기 시작과 완료, 스냅 변경에 반응 |
| `useBottomSheetState(sheet)` | `isOpen`, `currentIndex`, `height` | React 렌더링에 필요한 상태 구독 |
| Controller의 SharedValue | `progress`, `position`, `animatedHeight`, `animatedIndex` | 실시간 애니메이션 연동 |

선언 순서와 실제 높이 순서가 다를 때의 `animatedIndex` 보간 규칙은 미정이다.
