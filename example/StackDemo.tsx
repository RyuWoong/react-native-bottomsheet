import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BottomSheet,
  BottomSheetStack,
  useBottomSheet,
  useBottomSheetStack,
  useBottomSheetStackState,
  type BottomSheetController,
  type BottomSheetStackController,
  type BottomSheetTransition,
} from '@ryuwoong/react-native-bottomsheet';

function Action({
  label,
  onPress,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        primary && styles.primary,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.text, primary && styles.white]}>{label}</Text>
    </Pressable>
  );
}

function Title({
  stack,
  title,
}: {
  stack: BottomSheetStackController;
  title: string;
}) {
  const { size } = useBottomSheetStackState(stack);
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.counter}>스택 {size}</Text>
    </View>
  );
}

function Options({
  stack,
  coupon,
}: {
  stack: BottomSheetStackController;
  coupon: BottomSheetController<number>;
}) {
  const [quantity, setQuantity] = useState(1);
  const [discount, setDiscount] = useState(0);
  async function pick(transition?: BottomSheetTransition) {
    const value = await coupon.open({ transition });
    if (value !== undefined) setDiscount(value);
  }
  return (
    <View style={styles.body}>
      <Title stack={stack} title="주문 옵션" />
      <View style={styles.summary}>
        <Text style={styles.text}>
          수량 {quantity}개 · 할인 {discount}%
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setQuantity((n) => n + 1)}
          hitSlop={10}
        >
          <Text style={styles.counter}>수량 추가</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>쿠폰 목록을 열어 전환을 비교해 보세요.</Text>
      <Action label="Push · 뒤로 밀기" onPress={() => void pick()} primary />
      <Action label="Switch · 교체" onPress={() => void pick('switch')} />
      <Action label="Morph · 이어지기" onPress={() => void pick('morph')} />
      <Action label="닫기" onPress={() => stack.pop()} />
    </View>
  );
}

export function StackDemo({
  sheet,
  onNavigate,
}: {
  sheet: BottomSheetController;
  onNavigate?: () => void;
}) {
  const stack = useBottomSheetStack();
  const coupon = useBottomSheet<number>();
  const detail = useBottomSheet();
  return (
    <BottomSheetStack controller={stack}>
      <BottomSheet controller={sheet}>
        <Options stack={stack} coupon={coupon} />
      </BottomSheet>
      <BottomSheet
        controller={coupon}
        styles={{ backdrop: { backgroundColor: 'rgba(25, 36, 90, 0.56)' } }}
      >
        <View style={styles.body}>
          <Title stack={stack} title="쿠폰 선택" />
          <Action
            label="10% 할인 적용"
            onPress={() => coupon.close(10)}
            primary
          />
          <Action label="쿠폰 상세 보기" onPress={() => void detail.open()} />
          {onNavigate && <Action label="다음 화면 열기" onPress={onNavigate} />}
          <Action label="뒤로" onPress={() => stack.pop()} />
        </View>
      </BottomSheet>
      <BottomSheet controller={detail} transition="morph">
        <View style={styles.body}>
          <Title stack={stack} title="쿠폰 상세" />
          <Text style={styles.hint}>주문 금액의 10%를 할인합니다.</Text>
          <Action label="이전 시트" onPress={() => stack.pop()} />
          <Action label="중간 시트 제거" onPress={() => coupon.close()} />
          <Action label="처음으로" onPress={() => stack.popToTop()} />
          <Action label="모두 닫기" onPress={() => stack.closeAll()} primary />
        </View>
      </BottomSheet>
    </BottomSheetStack>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, paddingBottom: 16, gap: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: { color: '#18233B', fontSize: 24, fontWeight: '700' },
  counter: { color: '#405CC7', fontSize: 15, fontWeight: '700' },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    backgroundColor: '#EEF2FF',
    borderRadius: 16,
  },
  text: { color: '#18233B', fontSize: 16, fontWeight: '600' },
  hint: { color: '#545E74', fontSize: 15, marginVertical: 6 },
  action: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F4FA',
    minHeight: 52,
  },
  primary: { backgroundColor: '#233662' },
  white: { color: '#fff' },
  pressed: { opacity: 0.7 },
});
