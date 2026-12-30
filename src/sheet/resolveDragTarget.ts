const FLICK_VELOCITY_PT_PER_SECOND = 1200;
const FLICK_DISTANCE_PT = 24;
const PROJECTION_SECONDS = 0.15;

export type DragEnd = {
  height: number;
  translationY: number;
  velocityY: number;
  canceled: boolean;
};

export function resolveDragTarget(
  heights: readonly number[],
  currentIndex: number,
  dismissOnSwipeDown: boolean,
  { height, translationY, velocityY, canceled }: DragEnd,
): number | 'close' {
  if (canceled) return currentIndex;

  const projected = height - velocityY * PROJECTION_SECONDS;
  const fastFlick =
    velocityY >= FLICK_VELOCITY_PT_PER_SECOND &&
    translationY >= FLICK_DISTANCE_PT;
  if (dismissOnSwipeDown && (fastFlick || projected < Math.min(...heights) / 2))
    return 'close';

  let nearest = currentIndex;
  for (let i = 0; i < heights.length; i++) {
    if (
      Math.abs(heights[i] - projected) < Math.abs(heights[nearest] - projected)
    )
      nearest = i;
  }
  return nearest;
}
