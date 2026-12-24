/** The share of a triangle that lies below a plane, from the heights of its corners. */
export function shareTriangle(a: number, b: number, c: number): number {
  const count: number = Number(a <= 0) + Number(b <= 0) + Number(c <= 0);
  if (count === 0) return 0;
  if (count === 3) return 1;
  const below: boolean = count === 1;
  // One corner stands alone on its side and cuts off a triangle like the whole one.
  const [one, p, q]: [number, number, number] = a <= 0 === below ? [a, b, c] : b <= 0 === below ? [b, c, a] : [c, a, b];
  const part: number = (one * one) / ((one - p) * (one - q));
  return below ? part : 1 - part;
}
