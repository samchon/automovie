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
  // Group shares by body so only rows sharing a body are paired, and symmetric pairs compute dot products once.
  const byBody: Map<number, { readonly row: number; readonly share: IImpactShare }[]> = new Map();
  for (let row: number = 0; row < size; ++row) {
    const reading: readonly IImpactShare[] = rows[row]!;
    for (let i: number = 0; i < reading.length; ++i) {
      const share: IImpactShare = reading[i]!;
      let list = byBody.get(share.body);
      if (!list) {
        list = [];
        byBody.set(share.body, list);
      }
      list.push({ row, share });
    }
  }
  for (const entries of byBody.values()) {
    const count: number = entries.length;
    for (let i: number = 0; i < count; ++i) {
      const a = entries[i]!;
      const readA: Float64Array = a.share.read;
      const movedA: Float64Array | null = a.share.moved;
      const halfA: Float64Array | null = a.share.half ?? null;
      const diagA: Float64Array | null = a.share.diag ?? null;
      const answersA: boolean = a.share.answers ?? movedA !== null;
      const len: number = readA.length;
      if (answersA) {
        let diag: number = 0;
        if (halfA) {
          if (diagA) {
            for (let at: number = 0; at < len; ++at) {
              const h: number = halfA[at]!;
              if (h !== 0) diag += (h * h) / diagA[at]!;
            }
          } else {
            for (let at: number = 0; at < len; ++at) {
              const h: number = halfA[at]!;
              diag += h * h;
            }
          }
        } else if (movedA) {
          for (let at: number = 0; at < len; ++at) diag += readA[at]! * movedA[at]!;
        }
        inverse[a.row * size + a.row] += diag;
      }
      for (let j: number = i + 1; j < count; ++j) {
        const b = entries[j]!;
        const movedB: Float64Array | null = b.share.moved;
        const halfB: Float64Array | null = b.share.half ?? null;
        const answersB: boolean = b.share.answers ?? movedB !== null;
        if (!answersA && !answersB) continue;
        if (halfA && halfB) {
          let dot: number = 0;
          if (diagA) {
            for (let at: number = 0; at < len; ++at) {
              const ha: number = halfA[at]!;
              const hb: number = halfB[at]!;
              if (ha !== 0 && hb !== 0) dot += (ha * hb) / diagA[at]!;
            }
          } else {
            for (let at: number = 0; at < len; ++at) dot += halfA[at]! * halfB[at]!;
          }
          if (answersA && answersB) {
            inverse[a.row * size + b.row] += dot;
            inverse[b.row * size + a.row] += dot;
          } else if (answersB) {
            inverse[a.row * size + b.row] += dot;
          } else {
            inverse[b.row * size + a.row] += dot;
          }
        } else if (movedA && movedB) {
          // Both rows answer on this body: `readA^T M^{-1} readB === readB^T M^{-1} readA`.
          let dot: number = 0;
          for (let at: number = 0; at < len; ++at) dot += readA[at]! * movedB[at]!;
          inverse[a.row * size + b.row] += dot;
          inverse[b.row * size + a.row] += dot;
        } else if (movedB) {
          let dot: number = 0;
          for (let at: number = 0; at < len; ++at) dot += readA[at]! * movedB[at]!;
          inverse[a.row * size + b.row] += dot;
        } else if (movedA) {
          const readB: Float64Array = b.share.read;
          let dot: number = 0;
          for (let at: number = 0; at < len; ++at) dot += readB[at]! * movedA[at]!;
          inverse[b.row * size + a.row] += dot;
        }
      }
    }
  }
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
