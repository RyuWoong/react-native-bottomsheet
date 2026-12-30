export const timing = {
  open: { duration: 300 },
  close: { duration: 250 },
  snap: { duration: 250 },
  resize: { duration: 200 },
} as const;

export function dragSpring(velocityY: number) {
  return {
    mass: 1,
    stiffness: 625,
    damping: 50,
    overshootClamping: true,
    // Downward pointer velocity decreases the visible sheet height.
    velocity: -velocityY,
  };
}

export type SheetAnimation =
  { duration: number } | ReturnType<typeof dragSpring>;
