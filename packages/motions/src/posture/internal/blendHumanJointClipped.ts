/*
 * A pair's reader clipped to its endpoints, which are returned as given.
 */
export function prepareBlendHumanJointClipped(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  read: (ratio: number) => readonly [number, number, number],
): (ratio: number) => readonly [number, number, number] {
  return (ratio: number): readonly [number, number, number] => {
    const s: number = Math.min(1, Math.max(0, ratio));
    return s <= 0 ? from : s >= 1 ? to : read(s);
  };
}
