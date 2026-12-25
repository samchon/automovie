import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseState } from "./ILooseState";

/**
 * Carry what points and pieces keep of solids over to the points and pieces of another mesh.
 *
 * A point that was born between others touches a solid only where all of these touched it. It then
 * holds at the mean of their places. A part of a piece keeps what the whole had.
 */
export function traceMarks(
  { masses, solids: { length: solids } }: Pick<ILooseCase, "masses" | "solids">,
  { marks, anchors, sunk }: Pick<ILooseState, "marks" | "anchors" | "sunk">,
  { points, weights, pieces }: ILooseGrowth,
): Pick<ILooseState, "marks" | "anchors" | "sunk"> {
  const count: number = points.length / 3;
  const slots: number = (count + pieces.length) * solids;
  const out = {
    marks: new Uint8Array(slots),
    anchors: new Float64Array(3 * slots),
    sunk: new Float64Array(slots),
  };
  for (let point: number = 0; point < count; ++point) {
    const own: readonly number[] = [3 * point, 3 * point + 1, 3 * point + 2].filter(
      (at) => weights[at] > 0,
    );
    for (let solid: number = 0; solid < solids; ++solid) {
      const slot: number = point * solids + solid;
      const found: readonly number[] = own.map(
        (at) => marks[points[at] * solids + solid],
      );
      const alike: boolean = found.every((mark) => mark === found[0]);
      out.marks[slot] =
        alike ? found[0] : found.every((mark) => mark % 2 > 0) ? 1 : 0;
      for (const at of own) {
        const from: number = points[at] * solids + solid;
        out.sunk[slot] += weights[at] * sunk[from];
        if (out.marks[slot] % 2 > 0)
          for (
          let axis: number = 0;
          axis < 3;
          ++axis
        )
          out.anchors[3 * slot +
          axis] += weights[at] * anchors[3 * from +
          axis];
      }
    }
  }
  for (const [piece, from] of pieces.entries()) {
    const [to, own]: [number, number] = [
      (count + piece) * solids,
      (masses.length + from) * solids,
    ];
    out.marks.set(marks.subarray(own, own + solids), to);
    out.anchors.set(anchors.subarray(3 * own, 3 * (own + solids)), 3 * to);
    out.sunk.set(sunk.subarray(own, own + solids), to);
  }
  return out;
}
