/**
 * Incomplete elliptic integral of the first kind, `F(phi | m)`, for any real
 * amplitude in radians and `0 <= m < 1`.
 *
 * Descending Landen steps on the arithmetic-geometric mean, as Cephes `ellik`
 * takes them (SciPy e29dcb6 `scipy/special/xsf/cephes/ellik.h:160-248`, tables
 * in `scipy/special/tests/data/local/ellip.txt`). Each step adds
 * `atan((b / a) tan phi)`. Subtracting the difference of the two angles instead
 * keeps the amplitude continuous through every quarter turn without counting
 * turns.
 */
export function incompleteFirstKind(phi: number, m: number): number {
  let a: number = 1;
  let b: number = Math.sqrt(1 - m);
  let amplitude: number = phi;
  let scale: number = 1;
  while (a - b > Number.EPSILON * a) {
    const sine: number = Math.sin(amplitude);
    const cosine: number = Math.cos(amplitude);
    amplitude =
      2 * amplitude -
      Math.atan2((a - b) * sine * cosine, a * cosine * cosine + b * sine * sine);
    const mean: number = (a + b) / 2;
    b = Math.sqrt(a * b);
    a = mean;
    scale *= 2;
  }
  return amplitude / (scale * a);
}
