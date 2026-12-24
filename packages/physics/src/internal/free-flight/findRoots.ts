import { valuePolynomial } from "./valuePolynomial";

/** Greatest share of the terms by which a value beside a double root misses 0 through rounding. */
const ROUNDING: number = 1 / 1_099_511_627_776;

/**
 * Find every root of a polynomial in a range, in rising order.
 *
 * Between two neighbouring turns a polynomial rises or falls all the way, so it has at
 * most one root there and a change of sign shows it. The turns are the roots of the
 * derivative, found in the same way. So no root is passed over, however close two lie. A
 * turn that touches 0 within rounding is a root too.
 *
 * @param coefficients Lowest order first.
 * @param to Infinity searches up to the bound of Cauchy, beyond which no root lies.
 */
export function findRoots(
  coefficients: readonly number[],
  from: number,
  to: number,
): number[] {
  let degree: number = coefficients.length - 1;
  while (degree > 0 && coefficients[degree] === 0) --degree;
  if (degree <= 0) return [];
  const own: readonly number[] = coefficients.slice(0, degree + 1);
  let end: number = to;
  if (to === Infinity) {
    end = 1;
    for (const one of own.slice(0, degree))
      end =
      Math.max(end, 1 + Math.abs(one / own[degree]));
    if (end <= from) return [];
  }
  const marks: readonly number[] = [
    from,
    ...findRoots(own.slice(1).map((one, order) => (order + 1) * one), from, end),
    end,
  ];
  const flat = (at: number): boolean => {
    let size: number = 0;
    for (let order: number = degree; order >= 0; --order)
      size = size * Math.abs(at) + Math.abs(own[order]);
    return Math.abs(valuePolynomial(own, at)) <= ROUNDING * size;
  };
  const roots: number[] = [];
  const put = (root: number): void => {
    if (roots.length === 0 || root > roots[roots.length - 1]) roots.push(root);
  };
  for (const [index, high] of marks.entries()) {
    if (index > 0) {
      let [below, above]: [number, number] = [marks[index - 1], high];
      const rises: boolean = valuePolynomial(own, high) > 0;
      if (
        !flat(below) &&
        !flat(above) &&
        valuePolynomial(own, below) > 0 !== rises
      ) {
        for (;;) {
          const middle: number = (below + above) / 2;
          if (middle <= below || middle >= above) break;
          if (valuePolynomial(own, middle) > 0 === rises) above = middle;
          else below = middle;
        }
        put(above);
      }
    }
    if (flat(high)) put(high);
  }
  return roots;
}
