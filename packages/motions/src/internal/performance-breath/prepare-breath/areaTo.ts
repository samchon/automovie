import type { ICut } from "./ICut";

/** The signed area from zero to a second next to a cut, the envelope's value there. */
export function areaTo(cut: ICut, t: number, b: number): number {
  const a: number = cut.value;
  return (
    cut.area +
    ((t - cut.time) * (a ** 3 + a * a * b + a * b * b + b ** 3)) / 4
  );
}
