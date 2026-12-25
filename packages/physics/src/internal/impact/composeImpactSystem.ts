import type { IImpactShare } from "./IImpactShare";
import type { IImpactSystem } from "./IImpactSystem";

/**
 * Compose the speeds along all rows and what a push along each does to all others.
 *
 * A push moves only the sides that answer it, and every row reads all of its sides. So
 * the matrix is symmetric when each body answers all of its rows, and need not be
 * otherwise.
 */
export function composeImpactSystem(
  rows: readonly (readonly IImpactShare[])[],
): IImpactSystem {
  const size: number = rows.length;
  const inverse: Float64Array = new Float64Array(size * size);
  for (const [l, reading] of rows.entries())
    for (const [k, pushed] of rows.entries())
      for (const { body, read } of reading)
        for (const { body: other, moved } of pushed)
          if (other === body && moved)
            for (let at: number = 0; at < read.length; ++at)
              inverse[l * size +
              k] += read[at] * moved[at];
  return {
    rows,
    inverse,
    speeds: Float64Array.from(rows, (sides) =>
      sides.reduce((sum, { speed }) => sum + speed, 0),
    ),
    scales: Float64Array.from(rows, (sides) =>
      Math.max(0, ...sides.map(({ speed }) => Math.abs(speed))),
    ),
  };
}
