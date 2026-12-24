/** How far two matrices may differ and still state one motion, of their size or of one. */
const TOLERANCE: number = 1 / 1_048_576;

/** Whether the elements of two matrices state the same motion of one welded body. */
export function isSameRigidMotion(
  a: readonly number[],
  b: readonly number[],
): boolean {
  return a.every(
    (value: number, i: number): boolean =>
      Math.abs(value - b[i]!) <=
      TOLERANCE * Math.max(1, Math.abs(value), Math.abs(b[i]!)),
  );
}
