import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BottomSheet,
  useBottomSheet,
  useBottomSheetContext,
} from '@ryuwoong/react-native-bottomsheet';
import { name } from '@ryuwoong/react-native-bottomsheet/package.json';

import { StackDemo } from './StackDemo';
import { KeyboardDemo } from './KeyboardDemo';
import { ScrollDemo } from './ScrollDemo';
import { HeightDemo } from './HeightDemo';

const themes = [
  {
    label: '새벽 안개',
    title: 'Dawn',
    sky: '#B8CDF9',
    sun: '#FFF9D7',
    hill: '#708DE0',
    front: '#344AA3',
  },
  {
    label: '한낮의 숲',
    title: 'Forest',
    sky: '#BCE5CD',
    sun: '#FFF5AC',
    hill: '#5BB398',
    front: '#125F60',
  },
  {
    label: '저녁 노을',
    title: 'Sunset',
    sky: '#FFD2B4',
    sun: '#FFF7CC',
    hill: '#F58460',
    front: '#A33740',
  },
];

function ThemePicker({ selected }: { selected: number }) {
  const sheet = useBottomSheetContext<number>();
  return (
    <View style={styles.picker}>
      <Text style={styles.heading} accessibilityRole="header">
        테마 선택
      </Text>
      {themes.map((theme, i) => (
        <Pressable
          key={theme.title}
          accessibilityRole="radio"
          accessibilityState={{ checked: i === selected }}
          onPress={() => sheet.close(i)}
          style={({ pressed }) => [
            styles.option,
            i === selected && styles.selected,
            pressed && styles.pressed,
          ]}
        >
          <View style={[styles.swatch, { backgroundColor: theme.sky }]}>
            <View style={[styles.half, { backgroundColor: theme.front }]} />
          </View>
          <Text style={styles.label}>{theme.label}</Text>
          <View style={[styles.radio, i === selected && styles.checked]} />
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        style={styles.cancel}
        onPress={() => sheet.close()}
      >
        <Text style={styles.secondary}>취소</Text>
      </Pressable>
    </View>
  );
}

export function Welcome({
  onNavigate,
  onGlobal,
}: {
  onNavigate?: () => void;
  onGlobal?: () => void;
}) {
  const sheet = useBottomSheet<number>();
  const options = useBottomSheet();
  const keyboard = useBottomSheet();
  const scroll = useBottomSheet();
  const heights = useBottomSheet();
  const [selected, setSelected] = useState(0);
  const theme = themes[selected];
  async function chooseTheme() {
    const next = await sheet.open();
    if (next !== undefined) setSelected(next);
  }
  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.page}>
        <Text style={styles.meta}>REACT NATIVE / 01</Text>
        <Text style={styles.title} accessibilityRole="header">
          Bottom Sheet
        </Text>
        <View style={[styles.poster, { backgroundColor: theme.sky }]}>
          <View style={[styles.sun, { backgroundColor: theme.sun }]} />
          <View style={[styles.hill, { backgroundColor: theme.hill }]} />
          <View style={[styles.front, { backgroundColor: theme.front }]} />
          <Text style={styles.posterTitle}>{theme.title}</Text>
        </View>
        <View style={styles.row}>
          <View>
            <Text style={styles.secondary}>현재 테마</Text>
            <Text style={styles.current} accessibilityLiveRegion="polite">
              {theme.label}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
            onPress={() => {
              void chooseTheme();
            }}
          >
            <Text style={styles.buttonText}>테마 변경</Text>
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => void heights.open()}
          style={({ pressed }) => [styles.demo, pressed && styles.pressed]}
        >
          <Text style={styles.demoTitle}>시트 높이 실험</Text>
          <Text style={styles.secondary}>300pt · 콘텐츠 · 60% ›</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void scroll.open()}
          style={({ pressed }) => [styles.demo, pressed && styles.pressed]}
        >
          <Text style={styles.demoTitle}>스크롤 실험</Text>
          <Text style={styles.secondary}>ScrollView · FlatList ›</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void keyboard.open()}
          style={({ pressed }) => [styles.demo, pressed && styles.pressed]}
        >
          <Text style={styles.demoTitle}>키보드 실험</Text>
          <Text style={styles.secondary}>입력창 위치와 높이 ›</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void options.open()}
          style={({ pressed }) => [styles.demo, pressed && styles.pressed]}
        >
          <Text style={styles.demoTitle}>스택 실험</Text>
          <Text style={styles.secondary}>Push · Switch · Morph ›</Text>
        </Pressable>
        {onGlobal && (
          <Pressable
            accessibilityRole="button"
            onPress={onGlobal}
            style={({ pressed }) => [styles.demo, pressed && styles.pressed]}
          >
            <Text style={styles.demoTitle}>전역 실험</Text>
            <Text style={styles.secondary}>화면 전환 · 결과 반환 ›</Text>
          </Pressable>
        )}
        <Text style={styles.footer}>{name}</Text>
      </SafeAreaView>
      <BottomSheet controller={sheet}>
        <ThemePicker selected={selected} />
      </BottomSheet>
      <HeightDemo sheet={heights} />
      <ScrollDemo sheet={scroll} onNavigate={onNavigate} />
      <KeyboardDemo sheet={keyboard} />
      <StackDemo sheet={options} onNavigate={onNavigate} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F7F8FC' },
  page: { flex: 1, marginHorizontal: 24 },
  meta: {
    marginTop: 32,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.6,
    color: '#53618A',
  },
  title: {
    fontSize: 36,
    letterSpacing: -1.4,
    fontWeight: '700',
    color: '#18233B',
    marginTop: 8,
  },
  poster: { flex: 1, borderRadius: 28, overflow: 'hidden', marginVertical: 26 },
  sun: {
    position: 'absolute',
    width: '39%',
    aspectRatio: 1,
    borderRadius: 999,
    top: '12%',
    left: '15%',
  },
  hill: {
    position: 'absolute',
    width: '190%',
    height: '130%',
    top: '37%',
    left: '-27%',
    borderRadius: 999,
    transform: [{ rotate: '-28deg' }],
  },
  front: {
    position: 'absolute',
    width: '190%',
    height: '140%',
    top: '57%',
    right: '-30%',
    borderRadius: 999,
    transform: [{ rotate: '20deg' }],
  },
  posterTitle: {
    position: 'absolute',
    bottom: 22,
    left: 24,
    color: '#fff',
    fontSize: 48,
    fontWeight: '600',
    letterSpacing: -2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  current: { color: '#18233B', fontSize: 20, fontWeight: '700', marginTop: 5 },
  secondary: { color: '#545E74', fontSize: 15, fontWeight: '500' },
  button: {
    backgroundColor: '#18233B',
    paddingHorizontal: 24,
    paddingVertical: 17,
    borderRadius: 18,
  },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  demo: {
    marginTop: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#E9EEFC',
    borderRadius: 18,
  },
  demoTitle: { color: '#24345A', fontSize: 16, fontWeight: '600' },
  footer: {
    textAlign: 'center',
    fontSize: 12,
    color: '#616B81',
    marginVertical: 24,
  },
  picker: { paddingHorizontal: 24, paddingBottom: 8, gap: 10 },
  heading: {
    fontSize: 23,
    fontWeight: '700',
    color: '#18233B',
    marginBottom: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 18,
    padding: 15,
    backgroundColor: '#F5F6FA',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  selected: { borderColor: '#3F57C5', backgroundColor: '#F1F4FF' },
  swatch: { width: 36, height: 36, borderRadius: 12, overflow: 'hidden' },
  half: { height: 24, top: 16, transform: [{ skewY: '-20deg' }] },
  label: { flex: 1, color: '#18233B', fontSize: 17, fontWeight: '600' },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#B9C0D1',
  },
  checked: { borderWidth: 7, borderColor: '#3F57C5', backgroundColor: 'white' },
  cancel: { alignItems: 'center', paddingVertical: 15 },
  pressed: { opacity: 0.7 },
});
