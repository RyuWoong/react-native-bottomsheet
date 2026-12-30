import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  useBottomSheet,
  useBottomSheetState,
  type BottomSheetController,
} from '@ryuwoong/react-native-bottomsheet';
import { name } from '@ryuwoong/react-native-bottomsheet/package.json';

function SheetStatus({ sheet }: { sheet: BottomSheetController }) {
  const { status, isOpen } = useBottomSheetState(sheet);
  return (
    <View style={styles.demo}>
      <Text style={styles.status} accessibilityLiveRegion="polite">
        {status}
      </Text>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={() => {
          if (isOpen) sheet.close();
          else void sheet.open();
        }}
      >
        <Text style={styles.buttonText}>{isOpen ? '닫기' : '열기'}</Text>
      </Pressable>
    </View>
  );
}

export function Welcome() {
  const sheet = useBottomSheet();
  return (
    <View style={styles.panel}>
      <Text style={styles.label}>EXPO 58 / NEW ARCHITECTURE</Text>
      <Text style={styles.title} accessibilityRole="header">
        Bottom Sheet
      </Text>
      <Text style={styles.packageName}>{name}</Text>
      <Text style={styles.caption}>Controller 상태 확인</Text>
      <SheetStatus sheet={sheet} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    margin: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    color: '#18233B',
    marginVertical: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4054B3',
    letterSpacing: 1,
  },
  packageName: { fontSize: 13, color: '#47546F' },
  caption: { marginTop: 32, fontSize: 14, color: '#47546F' },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  status: { fontSize: 20, fontWeight: '600', color: '#18233B' },
  button: {
    backgroundColor: '#4054B3',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  buttonText: { fontWeight: '600', color: '#FFFFFF' },
  pressed: { opacity: 0.75 },
});
