/**
 * The symmetric elliptic integral of the first kind, `½ ∫ dt / √((t+x)(t+y)(t+z))` from 0
 * to infinity.
 *
 * Doubling brings the three numbers together by a factor of 4 each time, and a series in
 * what is left of their differences ends it. Its error is that difference to the sixth
 * power, so `2^-8` leaves rounding alone.
 *
 * @param x None below 0, and at most one of the three 0.
 * @reference Carlson, Numerical Computation of Real or Complex Elliptic Integrals,
 *   Numerical Algorithms 10, 1995, equations 2.2 to 2.7.
 */
export function carlsonFirst(x: number, y: number, z: number): number {
  let [a, b, c]: [number, number, number] = [x, y, z];
  for (;;) {
    const mean: number = (a + b + c) / 3;
    const [p, q]: [number, number] = [1 - a / mean, 1 - b / mean];
    if (Math.max(Math.abs(p), Math.abs(q), Math.abs(p + q)) < 1 / 256) {
      const r: number = -p - q;
      const second: number = p * q - r * r;
      const third: number = p * q * r;
      return (1 - second / 10 + third / 14 + (second *
        second) / 24 -
        (3 *
        second *
        third) / 44) /
        Math.sqrt(mean);
    }
    const shift: number = Math.sqrt(a * b) +
      Math.sqrt(b * c) +
      Math.sqrt(c * a);
    a = (a + shift) / 4;
    b = (b + shift) / 4;
    c = (c + shift) / 4;
  }
}
