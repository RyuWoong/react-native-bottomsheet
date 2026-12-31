import { useState } from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  BottomSheet,
  useBottomSheetState,
  type BottomSheetController,
  type KeyboardBehavior,
} from '@ryuwoong/react-native-bottomsheet';

export function KeyboardDemo({ sheet }: { sheet: BottomSheetController }) {
  const [mode, setMode] = useState<KeyboardBehavior>('interactive');
  const { currentIndex, height } = useBottomSheetState(sheet);
  return (
    <BottomSheet
      controller={sheet}
      snapPoints={['25%', '50%', '85%']}
      initialSnapIndex={1}
      keyboardBehavior={mode}
      styles={{ content: { flex: 1 } }}
    >
      <View style={styles.content}>
        <View style={styles.row}>
          {(['interactive', 'resize', 'none'] as const).map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === value }}
              style={[styles.tab, mode === value && styles.selected]}
              onPress={() => setMode(value)}
            >
              <Text style={[styles.label, mode === value && styles.white]}>
                {value}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>
            {[25, 50, 85][currentIndex]}% · {Math.round(height)}pt
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => Keyboard.dismiss()}
          >
            <Text style={styles.action}>키보드 닫기</Text>
          </Pressable>
        </View>
        <View style={{ flex: 1 }} />
        <TextInput
          style={styles.input}
          placeholder="메모 입력"
          accessibilityLabel="메모 입력"
          returnKeyType="done"
          autoCorrect={false}
        />
      </View>
    </BottomSheet>
  );
}
const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 20, paddingBottom: 6, gap: 4 },
  row: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  tab: {
    flex: 1,
    backgroundColor: '#EEF2FB',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 10,
  },
  selected: { backgroundColor: '#18233B' },
  label: { fontSize: 14, fontWeight: '600', color: '#273658' },
  white: { color: 'white' },
  action: { fontSize: 14, color: '#3F57C5', fontWeight: '600' },
  input: {
    height: 44,
    backgroundColor: '#F0F3FA',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: '#18233B',
  },
});
