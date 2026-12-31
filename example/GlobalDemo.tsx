import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  bottomSheet,
  useBottomSheetContext,
} from '@ryuwoong/react-native-bottomsheet';

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={styles.button}
      onPress={onPress}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

function Confirm() {
  const sheet = useBottomSheetContext<boolean>();
  return (
    <View style={styles.body}>
      <Text style={styles.title}>변경 사항을 저장할까요?</Text>
      <Action label="저장" onPress={() => sheet.close(true)} />
      <Action label="저장 안 함" onPress={() => sheet.close(false)} />
    </View>
  );
}

function confirmSave() {
  return bottomSheet.open<boolean>(<Confirm />, { transition: 'push' });
}

export function GlobalDemo({ onNavigate }: { onNavigate?: () => void }) {
  const sheet = useBottomSheetContext();
  const [result, setResult] = useState('화면이 바뀌어도 이 시트가 유지돼요.');
  async function save() {
    const saved = await confirmSave();
    setResult(
      saved === undefined
        ? '취소했어요.'
        : saved
          ? '저장했어요.'
          : '저장하지 않았어요.',
    );
  }
  return (
    <View style={styles.body}>
      <Text style={styles.title}>전역 시트</Text>
      <Text style={styles.detail} accessibilityLiveRegion="polite">
        {result}
      </Text>
      <Action label="저장 여부 확인" onPress={() => void save()} />
      {onNavigate && <Action label="다음 화면으로 이동" onPress={onNavigate} />}
      <Action label="전역 시트 닫기" onPress={() => sheet.close()} />
    </View>
  );
}
const styles = StyleSheet.create({
  body: { padding: 24, paddingBottom: 44, gap: 12 },
  title: { color: '#18233B', fontSize: 24, fontWeight: '700' },
  detail: { color: '#53618A', fontSize: 15, marginBottom: 6 },
  button: {
    backgroundColor: '#EBEFFF',
    padding: 15,
    borderRadius: 16,
    alignItems: 'center',
  },
  label: { color: '#344AA3', fontWeight: '700', fontSize: 16 },
});
