import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BottomSheet,
  type BottomSheetController,
  useBottomSheetContext,
  useBottomSheetState,
} from '@ryuwoong/react-native-bottomsheet';

const points = [300, 'content', '60%'] as const;
const labels = ['300pt', '콘텐츠', '60%'];
const colors = [
  '#C5D7FF',
  '#93AFF3',
  '#6987E1',
  '#4866C8',
  '#384DA2',
  '#293977',
  '#192650',
];

export function HeightDemo({ sheet }: { sheet: BottomSheetController }) {
  return (
    <BottomSheet
      controller={sheet}
      snapPoints={points}
      initialSnapIndex={1}
      maxHeight={600}
    >
      <HeightControls />
    </BottomSheet>
  );
}

function HeightControls() {
  const sheet = useBottomSheetContext();
  const { currentIndex, height } = useBottomSheetState(sheet);
  const [count, setCount] = useState(2);
  return (
    <View style={styles.body}>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={styles.title}>
          시트 높이
        </Text>
        <Text style={styles.value} accessibilityLiveRegion="polite">
          {Math.round(height)} pt
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => sheet.expand()}
          hitSlop={{ top: 10, bottom: 10 }}
        >
          <Text style={styles.link}>최대</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => sheet.close()}
          hitSlop={10}
        >
          <Text style={styles.link}>닫기</Text>
        </Pressable>
      </View>
      <View style={styles.track}>
        {labels.map((label, index) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityState={{ selected: currentIndex === index }}
            onPress={() => sheet.snapTo(index)}
            style={[styles.tab, currentIndex === index && styles.selected]}
          >
            <Text
              style={[styles.label, currentIndex === index && styles.white]}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <Text style={[styles.label, { flex: 1 }]}>
          색상 {count}개 · 최대 600pt
        </Text>
        {[-1, 1].map((delta) => {
          const next = count + delta;
          const disabled = next < 1 || next > colors.length;
          return (
            <Pressable
              key={delta}
              accessibilityRole="button"
              accessibilityLabel={delta > 0 ? '색상 추가' : '색상 삭제'}
              disabled={disabled}
              onPress={() => setCount(next)}
              style={[styles.step, disabled && styles.disabled]}
            >
              <Text style={styles.sign}>{delta > 0 ? '+' : '−'}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.palette}>
        {colors.slice(0, count).map((color) => (
          <View key={color} style={{ height: 64, backgroundColor: color }} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flexShrink: 1, paddingHorizontal: 24, paddingBottom: 12, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { color: '#18233B', fontWeight: '700', fontSize: 23 },
  value: {
    flex: 1,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    fontSize: 21,
    color: '#435ECD',
  },
  link: { fontSize: 16, color: '#545E74', fontWeight: '600' },
  track: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 17,
    backgroundColor: '#F0F3FA',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 14,
  },
  selected: { backgroundColor: '#18233B' },
  label: { color: '#24324F', fontSize: 15, fontWeight: '600', flexShrink: 1 },
  white: { color: 'white' },
  step: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
  },
  sign: { color: '#394FAF', fontSize: 24, fontWeight: '600' },
  disabled: { opacity: 0.35 },
  palette: { borderRadius: 18, overflow: 'hidden', flexShrink: 1 },
});
