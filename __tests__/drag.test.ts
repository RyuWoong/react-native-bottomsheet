import { resolveDragTarget } from '../src/sheet/resolveDragTarget';

const heights = [200, 400, 720];
const flick = {
  height: 696,
  translationY: 24,
  velocityY: 1200,
  canceled: false,
};

test('두 임계값에 도달하면 높은 지점에서도 바로 닫는다', () => {
  expect(resolveDragTarget(heights, 2, true, flick)).toBe('close');
});

test.each([{ translationY: 23, height: 697 }, { velocityY: 1199 }])(
  '임계값 하나만 충족하면 예상 위치로 이동한다 %o',
  (change) => {
    expect(resolveDragTarget(heights, 2, true, { ...flick, ...change })).toBe(
      1,
    );
  },
);

test('닫기 비활성화 시 빠르게 내려도 최저 지점을 넘지 않는다', () => {
  expect(resolveDragTarget(heights, 2, false, flick)).toBe(1);
  expect(
    resolveDragTarget(heights, 2, false, { ...flick, velocityY: 5000 }),
  ).toBe(0);
});

test('천천히 내려도 최저 높이의 절반 미만이면 닫는다', () => {
  const slow = { ...flick, velocityY: 0, translationY: 101, height: 99 };
  expect(resolveDragTarget(heights, 0, true, slow)).toBe('close');
  expect(resolveDragTarget(heights, 0, true, { ...slow, height: 100 })).toBe(0);
});

test('취소된 플릭은 원래 인덱스로 돌아간다', () => {
  expect(
    resolveDragTarget(heights, 2, true, { ...flick, canceled: true }),
  ).toBe(2);
});
