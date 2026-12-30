import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { ICrossingSurface } from "../surface-crossing/ICrossingSurface";
import type { IGapProof } from "./IGapProof";
import type { IGapSide } from "./IGapSide";
import { boundBoxGap } from "./boundBoxGap";
import { boundGapRounding } from "./boundGapRounding";
import { doesPieceLieWithin } from "./doesPieceLieWithin";
import { measureSurfaceGap } from "./measureSurfaceGap";
import { readGapSide } from "./readGapSide";

/** Prove that two surfaces keep more than `least`, by their boxes or else by their triangles. */
export function proveGap({
  a,
  b,
  least = 0,
}: AutoMoviePhysicsSurfaceGap.IProps): IGapProof | null {
  const one: ICrossingSlot = (a as ICrossingSurface).slot;
  const other: ICrossingSlot = (b as ICrossingSurface).slot;
  if (one.shape.stated.indices.length === 0 || other.shape.stated.indices.length === 0)
    return { gap: Infinity, nested: false, a: one, b: other };
  const unsure: number = upperSum(
    upperSum(one.error, other.error),
    upperSum(boundGapRounding(one.extent, one.place), boundGapRounding(other.extent, other.place)),
  );
  const limit: number = upperSum(least, unsure);
  if (limit === Infinity) return null;
  const boxes: number = lowerSum(boundBoxGap(one, other), -unsure);
  if (boxes > least) return { gap: boxes, nested: false, a: one, b: other };
  const sideA: IGapSide = readGapSide(one);
  if (sideA.tree.order.length === 0)
    return { gap: Infinity, nested: false, a: one, b: other };
  const sideB: IGapSide = readGapSide(other);
  if (sideB.tree.order.length === 0)
    return { gap: Infinity, nested: false, a: one, b: other };
  const measured = measureSurfaceGap(sideA, sideB, limit, limit);
  if (measured === null) return null;
  const gap: number = lowerSum(measured, -unsure);
  if (!(gap > least)) return null;
  const nested = doesPieceLieWithin(one, sideA, other, sideB, gap);
  if (nested === null) return null;
  const within = nested || doesPieceLieWithin(other, sideB, one, sideA, gap);
  if (within === null) return null;
  return {
    gap,
    nested: within,
    a: one,
    b: other,
  };
}
