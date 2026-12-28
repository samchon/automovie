import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseMark } from "./ILooseMark";
import type { ILooseState } from "./ILooseState";

/**
 * Carry what points and pieces keep of solids over to the points and pieces of another mesh.
 *
 * A point that was born between others touches a solid only where all of these touched it. It then
 * holds at the mean of their places. A part of a piece keeps what the whole had.
 */
export function traceMarks(
  { masses, solids: { length: solids } }: Pick<ILooseCase, "masses" | "solids">,
  { marks }: Pick<ILooseState, "marks">,
  { points, weights, pieces }: ILooseGrowth,
): Pick<ILooseState, "marks"> {
  const out: Map<number, ILooseMark> = new Map();
  if (marks.size === 0) return { marks: out };
  const count: number = points.length / 3;
  const byOrigin = new Map<number, number[]>();
  for (const key of marks.keys()) {
    const origin = Math.floor(key / solids);
    const row = byOrigin.get(origin);
    if (row) row.push(key % solids);
    else byOrigin.set(origin, [key % solids]);
  }
  for (const row of byOrigin.values()) row.sort((a, b) => a - b);
  for (let point: number = 0; point < count; ++point) {
    const own: readonly number[] = [3 * point, 3 * point + 1, 3 * point + 2].filter(
      (at) => weights[at]! > 0,
    );
    // A partial overlap contributes depth even when the mark itself is lost.
    const candidates = new Set(own.flatMap((at) => byOrigin.get(points[at]!) ?? []));
    for (const solid of [...candidates].sort((a, b) => a - b)) {
      const found: readonly (ILooseMark | undefined)[] = own.map((at) =>
        marks.get(points[at]! * solids + solid),
      );
      if (found.every((one) => !one)) continue;
      const kinds: readonly number[] = found.map((one) => one?.mark ?? 0);
      const mark: number = kinds.every((kind) => kind === kinds[0])
        ? kinds[0]!
        : kinds.every((kind) => kind % 2 > 0)
          ? 1
          : 0;
      const anchor: [number, number, number] = [0, 0, 0];
      let sunk: number = 0;
      for (const [index, one] of found.entries()) {
        if (!one) continue;
        const weight: number = weights[own[index]!]!;
        sunk += weight * one.sunk;
        if (mark % 2 > 0)
          for (let axis: number = 0; axis < 3; ++axis)
          anchor[axis]! += weight * one.anchor[axis]!;
      }
      if (mark !== 0 || sunk > 0)
        out.set(point * solids + solid, { mark, anchor, sunk });
    }
  }
  for (const [piece, from] of pieces.entries())
    for (const solid of byOrigin.get(masses.length + from) ?? []) {
      const one: ILooseMark | undefined = marks.get(
        (masses.length + from) * solids + solid,
      );
      if (one) out.set((count + piece) * solids + solid, one);
    }
  return { marks: out };
}
