import { useState } from 'react';
import {
  FlatList,
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BottomSheet,
  type BottomSheetController,
  useBottomSheetContext,
  useBottomSheetState,
} from '@ryuwoong/react-native-bottomsheet';

const points = [360, '60%', 'content'] as const;
const modes = ['ScrollView', 'FlatList'] as const;
const rows = Array.from({ length: 32 }, (_, i) =>
  String(i + 1).padStart(2, '0'),
);

export function ScrollDemo({
  sheet,
  onNavigate,
}: {
  sheet: BottomSheetController;
  onNavigate?: () => void;
}) {
  return (
    <BottomSheet
      controller={sheet}
      snapPoints={points}
      contentSizing="viewport"
      maxHeight={600}
    >
      <ScrollContent onNavigate={onNavigate} />
    </BottomSheet>
  );
}

function Row({ item }: { item: string }) {
  return (
    <View style={styles.row}>
      <View
        style={[
          styles.dot,
          { backgroundColor: `hsl(${Number(item) * 11}, 65%, 66%)` },
        ]}
      />
      <Text style={styles.text}>색상 {item}</Text>
      {item === rows.at(-1) && <Text style={styles.end}>마지막 항목</Text>}
    </View>
  );
}

function ScrollContent({ onNavigate }: { onNavigate?: () => void }) {
  const sheet = useBottomSheetContext();
  const { height, currentIndex } = useBottomSheetState(sheet);
  const [mode, setMode] = useState<(typeof modes)[number]>('ScrollView');
  const [viewport, setViewport] = useState(0);
  const props = {
    style: styles.list,
    onLayout: ({ nativeEvent }: LayoutChangeEvent) =>
      setViewport(Math.round(nativeEvent.layout.height)),
    contentInsetAdjustmentBehavior: 'never' as const,
  };
  return (
    <>
      <View style={styles.header}>
        <View style={styles.tabs}>
          {modes.map((name) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === name }}
              onPress={() => setMode(name)}
              style={styles.mode}
            >
              <Text style={[styles.modeText, mode === name && styles.active]}>
                {name}
              </Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => sheet.close()}
          >
            <Text style={styles.text}>닫기</Text>
          </Pressable>
        </View>
        <View style={styles.tabs}>
          {['360pt', '60%', '콘텐츠'].map((label, i) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: currentIndex === i }}
              onPress={() => sheet.snapTo(i)}
              style={[styles.tab, currentIndex === i && styles.selected]}
            >
              <Text style={[styles.text, currentIndex === i && styles.white]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.tabs}>
          <Text style={styles.info}>
            시트 {Math.round(height)}pt · 목록 {viewport}pt · 총 {rows.length}개
          </Text>
          {onNavigate && (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={onNavigate}
            >
              <Text style={[styles.info, styles.active]}>다음 화면</Text>
            </Pressable>
          )}
        </View>
      </View>
      {mode === 'ScrollView' ? (
        <ScrollView {...props}>
          {rows.map((item) => (
            <Row key={item} item={item} />
          ))}
        </ScrollView>
      ) : (
        <FlatList
          {...props}
          data={rows}
          keyExtractor={(item) => item}
          renderItem={({ item }) => <Row item={item} />}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 22, gap: 10, paddingBottom: 12 },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mode: { flex: 1, justifyContent: 'center', minHeight: 44 },
  modeText: { fontWeight: '700', fontSize: 19, color: '#727D96' },
  active: { color: '#3F57C5' },
  tab: {
    flex: 1,
    backgroundColor: '#EEF2FB',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
  },
  selected: { backgroundColor: '#18233B' },
  text: { fontSize: 16, fontWeight: '600', color: '#18233B' },
  white: { color: 'white' },
  info: { fontVariant: ['tabular-nums'], color: '#545E74', fontSize: 14 },
  list: { flexGrow: 0, flexShrink: 1 },
  row: {
    height: 52,
    marginHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopColor: '#E7EBF4',
    borderTopWidth: 1,
  },
  dot: { height: 26, width: 26, borderRadius: 9 },
  end: { marginLeft: 'auto', color: '#3F57C5', fontWeight: '600' },
});
