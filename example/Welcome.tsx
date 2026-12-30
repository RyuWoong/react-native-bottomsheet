import { StyleSheet, Text, View } from 'react-native';
import type { BottomSheetTransition } from '@ryuwoong/react-native-bottomsheet';
import { name } from '@ryuwoong/react-native-bottomsheet/package.json';

const transitions: BottomSheetTransition[] = ['push', 'switch', 'morph'];

export function Welcome() {
  return (
    <View style={styles.panel}>
      <Text style={styles.label}>EXPO 58 / NEW ARCHITECTURE</Text>
      <Text style={styles.title} accessibilityRole="header">
        Bottom Sheet
      </Text>
      <Text style={styles.packageName}>{name}</Text>
      <Text style={styles.caption}>전환 예제 준비 중</Text>
      <Text style={styles.transitions}>{transitions.join('  ·  ')}</Text>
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
  transitions: {
    marginTop: 6,
    fontSize: 18,
    color: '#18233B',
    fontWeight: '600',
  },
});
