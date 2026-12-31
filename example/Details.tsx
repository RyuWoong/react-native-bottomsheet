import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BottomSheet,
  bottomSheet,
  useBottomSheet,
} from '@ryuwoong/react-native-bottomsheet';

import { GlobalDemo } from './GlobalDemo';

export function Details({ goBack }: { goBack: () => void }) {
  const sheet = useBottomSheet();
  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.meta}>REACT NATIVE / 02</Text>
        <Text accessibilityRole="header" style={styles.title}>
          화면 전환 실험
        </Text>
        <Text style={styles.body}>
          여기서 시트를 열어 보세요. Android 뒤로 가기를 한 번 누르면 이 시트만
          닫히고, 한 번 더 누르면 이전 화면으로 돌아갑니다.
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => void sheet.open()}
        >
          <Text style={styles.label}>이 화면의 시트 열기</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          style={styles.secondary}
          onPress={goBack}
        >
          <Text style={styles.link}>이전 화면으로</Text>
        </Pressable>
      </View>
      <BottomSheet controller={sheet}>
        <View style={styles.content}>
          <Text style={styles.title}>두 번째 화면의 시트</Text>
          <Pressable
            accessibilityRole="button"
            style={styles.secondary}
            onPress={() => void bottomSheet.open(<GlobalDemo />)}
          >
            <Text style={styles.link}>전역 시트 열기</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.button}
            onPress={() => sheet.close()}
          >
            <Text style={styles.label}>시트 닫기</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.secondary}
            onPress={goBack}
          >
            <Text style={styles.link}>시트를 연 채 돌아가기</Text>
          </Pressable>
        </View>
      </BottomSheet>
    </View>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F8FC', justifyContent: 'center' },
  card: {
    marginHorizontal: 24,
    padding: 24,
    borderRadius: 24,
    backgroundColor: 'white',
    gap: 16,
  },
  content: { padding: 24, gap: 18 },
  meta: {
    color: '#405CC7',
    letterSpacing: 1.6,
    fontWeight: '700',
    fontSize: 12,
  },
  title: { fontSize: 24, color: '#18233B', fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 25, color: '#545E74' },
  button: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#18233B',
    alignItems: 'center',
  },
  secondary: { padding: 12, alignItems: 'center' },
  label: { fontSize: 16, color: 'white', fontWeight: '600' },
  link: { fontSize: 16, fontWeight: '600', color: '#405CC7' },
});
