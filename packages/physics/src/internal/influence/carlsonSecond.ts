/**
 * The symmetric elliptic integral of the second kind,
 * `3/2 ∫ dt / ((t+z) √((t+x)(t+y)(t+z)))` from 0 to infinity.
 *
 * @param x None below 0, and at most one of `x` and `y` 0.
 * @param z Above 0.
 * @reference Carlson, Numerical Computation of Real or Complex Elliptic Integrals,
 *   Numerical Algorithms 10, 1995, equations 2.28 to 2.34.
 */
export function carlsonSecond(x: number, y: number, z: number): number {
  let [a, b, c]: [number, number, number] = [x, y, z];
  let sum: number = 0;
  let share: number = 1;
  for (;;) {
    const mean: number = (a + b + 3 * c) / 5;
    const [p, q]: [number, number] = [1 - a / mean, 1 - b / mean];
    const r: number = -(p + q) / 3;
    if (Math.max(Math.abs(p), Math.abs(q), Math.abs(r)) < 1 / 256) {
      const second: number = p * q - 6 * r * r;
      const third: number = (3 * p * q - 8 * r * r) * r;
      const fourth: number = 3 * (p * q - r * r) * r * r;
      const fifth: number = p * q * r * r * r;
      const series: number = 1 - (3 *
        second) / 14 + third / 6 + (9 *
        second *
        second) / 88 - (3 *
        fourth) / 22
        - (9 * second * third) / 52 + (3 * fifth) / 26;
      return 3 * sum + (share * series) / (mean * Math.sqrt(mean));
    }
    const shift: number = Math.sqrt(a * b) +
      Math.sqrt(b * c) +
      Math.sqrt(c * a);
    sum += share / (Math.sqrt(c) * (c + shift));
    share /= 4;
    a = (a + shift) / 4;
    b = (b + shift) / 4;
    c = (c + shift) / 4;
  }
}
