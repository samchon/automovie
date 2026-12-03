import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HUMAN_ARM_TRAJECTORY_ACCELERATION } from "./HUMAN_ARM_TRAJECTORY_ACCELERATION";
import type { IHumanArmTrajectorySmoothTerm } from "./IHumanArmTrajectorySmoothTerm";
import type { IHumanArmTrajectorySmooth } from "./IHumanArmTrajectorySmooth";

/*
 * A context's quadratic terms and their curvature.
 * Parameter c: The context.
 * Returns: The record, owned by the caller.
 */
export function prepareHumanArmTrajectorySmooth(
  c: HumanArmTrajectoryModel.IContext,
): IHumanArmTrajectorySmooth {
  const n: number = c.n;
  const vars: number = (c.open ? n - 1 : n - 2) * c.width;
  const band: number = 3 * c.width - 1;
  const p: Float64Array[] = Array.from(
    { length: vars },
    (): Float64Array => new Float64Array(band + 1),
  );
  const terms: IHumanArmTrajectorySmoothTerm[] = [];
  const inner: (k: number) => boolean = HumanArmTrajectoryModel.prepareInner(c);
  function variable(a: number, k: number, f: number): number {
    return (k - 1) * c.width + c.offset[a]! + f;
  }
  c.free.forEach((free: number[], a: number): void => {
    // Accelerations; a still configuration's among its own waypoints.
    for (let k: number = c.still ? 2 : 0; k < (c.still ? n - 2 : n); ++k)
      free.forEach((d: number, f: number): void => {
        // An end's neighbour beyond it is the trajectory beyond a stretch
        // (`HumanArmTrajectoryModel.IContext.beyond`), a constant, or the end itself.
        const before: readonly number[] | undefined =
          k === 0 ? c.beyond?.before?.[a] : undefined;
        const after: readonly number[] | undefined =
          k === n - 1 ? c.beyond?.after?.[a] : undefined;
        const from: [number, number][] = [];
        if (after === undefined) from.push([Math.min(n - 1, k + 1), 1]);
        from.push([k, -2]);
        if (before === undefined) from.push([Math.max(0, k - 1), 1]);
        const offset: number = (before?.[d] ?? 0) + (after?.[d] ?? 0);
        const index: number[] = [];
        const coef: number[] = [];
        // Where an end stands in for its neighbour, the two lie side by side.
        for (const [j, w] of from) {
          if (!inner(j)) continue;
          const last: number = index.length - 1;
          const v: number = variable(a, j, f);
          if (index[last] === v) coef[last] = coef[last]! + w;
          else {
            index.push(v);
            coef.push(w);
          }
        }
        if (index.length > 0)
          terms.push({
            weight: HUMAN_ARM_TRAJECTORY_ACCELERATION,
            index,
            coef,
            arm: a,
            coordinate: d,
            from,
            offset,
          });
      });

    // A still configuration drawn to its anchor.
    const anchor: readonly number[] | undefined = c.anchor?.[a];
    if (anchor !== undefined)
      for (let k: number = 1; k + 1 < n; ++k)
        free.forEach((d: number, f: number): void => {
          terms.push({
            weight: HUMAN_ARM_TRAJECTORY_ACCELERATION,
            index: [variable(a, k, f)],
            coef: [1],
            arm: a,
            coordinate: d,
            from: [[k, 1]],
            offset: -anchor[d]!,
          });
        });
  });
  for (const term of terms)
    for (let i: number = 0; i < term.index.length; ++i)
      for (let j: number = 0; j < term.index.length; ++j)
        if (term.index[j]! >= term.index[i]!) {
          const row: Float64Array = p[term.index[i]!]!;
          const at: number = term.index[j]! - term.index[i]!;
          row[at] = row[at]! + 2 * term.weight * term.coef[i]! * term.coef[j]!;
        }
  return { vars, band, p, terms };
}

/*
 * Prepare a convex model's linear term with the terms' gradient at an iterate
 * added to it: `2 w c r` per term, with `r` its residual at the iterate.
 * Parameter smooth: The context's terms.
 * Returns: The reader of the linear term, at each arm's coordinates at each
 * waypoint and the linear term without the gradient.
 */
export function prepareHumanArmSmoothGradient(
  smooth: IHumanArmTrajectorySmooth,
): (
  x: readonly (readonly (readonly number[])[])[],
  q: Float64Array,
) => Float64Array {
  return (
    x: readonly (readonly (readonly number[])[])[],
    q: Float64Array,
  ): Float64Array => {
    const out: Float64Array = Float64Array.from(q);
    for (const term of smooth.terms) {
      let r: number = term.offset;
      for (const [k, w] of term.from)
        r += w * x[term.arm]![k]![term.coordinate]!;
      for (let i: number = 0; i < term.index.length; ++i)
        out[term.index[i]!] =
          out[term.index[i]!]! + 2 * term.weight * term.coef[i]! * r;
    }
    return out;
  };
}
