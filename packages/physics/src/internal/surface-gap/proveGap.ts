import type { AutoMoviePhysicsSurfaceGap } from "../../services/AutoMoviePhysicsSurfaceGap";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { ICrossingSurface } from "../surface-crossing/ICrossingSurface";
import type { IGapProof } from "./IGapProof";
import type { IGapSide } from "./IGapSide";
import { boundBoxGap } from "./boundBoxGap";
import { boundGapRounding } from "./boundGapRounding";
import { doesPieceLieWithin } from "./doesPieceLieWithin";
import { invertGapFrame } from "./invertGapFrame";
import { joinGapFrames } from "./joinGapFrames";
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
  const unsure: number =
    one.error +
    other.error +
    boundGapRounding(one.extent, one.place) +
    boundGapRounding(other.extent, other.place);
  const boxes: number = boundBoxGap(one.extent, one.place, other.extent, other.place);
  if (boxes > least + unsure) return { gap: boxes - unsure, nested: false, a: one, b: other };
  const sideA: IGapSide = readGapSide(one);
  const sideB: IGapSide = readGapSide(other);
  const invA: Float64Array | null = invertGapFrame(sideA.frame, PROVE_INV);
  const betweenAB: Float64Array | null =
    invA === null ? null : joinGapFrames(invA, sideB.frame, PROVE_BETWEEN);
  const gap: number | null = measureSurfaceGap(
    sideA,
    sideB,
    least + unsure,
    least + unsure,
    invA,
    betweenAB ?? undefined,
  );
  return gap === null
    ? null
    : {
        gap: gap - unsure,
        nested:
          doesPieceLieWithin(one, sideA, other, sideB) ||
          doesPieceLieWithin(other, sideB, one, sideA, betweenAB),
        a: one,
        b: other,
      };
}

/** Synchronous call-local scratch frames (never retained by measureSurfaceGap or doesPieceLieWithin). */
const PROVE_INV: Float64Array = new Float64Array(12);
const PROVE_BETWEEN: Float64Array = new Float64Array(12);
