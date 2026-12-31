import type { AutoMoviePhysicsSharedRoom } from "../../services/AutoMoviePhysicsSharedRoom";
import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingBudget } from "../surface-crossing/ICrossingBudget";
import type { ICrossingLaw } from "../surface-crossing/ICrossingLaw";
import type { ICrossingPart } from "../surface-crossing/ICrossingPart";
import type { ICrossingSlot } from "../surface-crossing/ICrossingSlot";
import type { ICrossingSurface } from "../surface-crossing/ICrossingSurface";
import { doCrossingBoxesMeet } from "../surface-crossing/doCrossingBoxesMeet";
import { isCrossingBoxOpen } from "../surface-crossing/isCrossingBoxOpen";
import { isTouchByBoxes } from "../surface-crossing/isTouchByBoxes";
import { poseCrossingPart } from "../surface-crossing/poseCrossingPart";
import { prepareCrossingLaw } from "../surface-crossing/prepareCrossingLaw";
import type { RoomAnswer } from "./RoomAnswer";
import { searchSharedRoom } from "./searchSharedRoom";

/**
 * Judge the common room of two placed surfaces. Boxes that do not meet, or that share no more along
 * an axis than every place admits, answer without a test.
 */
export function judgeSharedRoom({
  a,
  b,
  give = 0,
  allowances = [],
  tolerance,
  budget: stated,
}: AutoMoviePhysicsSharedRoom.IProps): AutoMoviePhysicsSharedRoom.IVerdict {
  const first: ICrossingSlot = (a.surface as ICrossingSurface).slot;
  const second: ICrossingSlot = (b.surface as ICrossingSurface).slot;
  if (!first.shape.stated.closed || !second.shape.stated.closed)
    return { type: "unsupported", tests: 0 };
  if (
    first.shape.stated.indices.length === 0 ||
    second.shape.stated.indices.length === 0 ||
    !doCrossingBoxesMeet(first.box, second.box) ||
    // No place admits less than the give.
    isTouchByBoxes(first, second, upperSum(give, tolerance))
  )
    return { type: "none", tests: 0 };
  if (isCrossingBoxOpen(first) || isCrossingBoxOpen(second)) return { type: "open", tests: 0 };
  const one: ICrossingPart = poseCrossingPart(first);
  const other: ICrossingPart = poseCrossingPart(second);
  // Welding can remove the last triangle of a nonempty index list.
  if (one.indices.length === 0 || other.indices.length === 0) return { type: "none", tests: 0 };

  const rounding: number = upperSum(one.rounding, other.rounding);
  const error: number = upperSum(upperSum(one.error, other.error), rounding);
  if (upperProduct(64, error) === Infinity) return { type: "open", tests: 0 };
  const law: ICrossingLaw = prepareCrossingLaw(give, allowances, a.only, b.only);
  // Of several allowances for the whole pair only the least one ever counts.
  const stages: readonly number[] = law.even
    ? [law.most, give]
    : allowances.map(({ depth }: AutoMoviePhysicsSurfaceCrossing.IJudgedAllowance): number => depth);
  // A budget without an end is counted from the greatest number that counts exactly.
  const whole: number = Math.min(Math.floor(stated), Number.MAX_SAFE_INTEGER);
  const budget: ICrossingBudget = { left: whole };
  const found: RoomAnswer = searchSharedRoom({
    parts: [one, other],
    labels: [a.labels ?? one.labels, b.labels ?? other.labels],
    law,
    depths: Array.from(new Set([...stages.filter((depth: number): boolean => depth > give), give])).sort(
      (low: number, high: number): number => high - low,
    ),
    tolerance,
    error,
    // A cut of a piece rounds a few sums and products of placed coordinates.
    grain: upperProduct(8, rounding),
    budget,
  });
  const tests: number = whole - budget.left;
  if (found.type !== "beyond" && found.type !== "admitted") return { type: found.type, tests };
  const { point, depth, allowed }: typeof found.place = found.place;
  return { type: "shared", tests, point, depth, allowed, permitted: found.type === "admitted" };
}
