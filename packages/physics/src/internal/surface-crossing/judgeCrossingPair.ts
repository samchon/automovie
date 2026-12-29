import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingAnswer } from "./ICrossingAnswer";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingPart } from "./ICrossingPart";
import type { ICrossingSlot } from "./ICrossingSlot";
import type { ICrossingSurface } from "./ICrossingSurface";
import { doCrossingBoxesMeet } from "./doCrossingBoxesMeet";
import { isTouchByBoxes } from "./isTouchByBoxes";
import { poseCrossingPart } from "./poseCrossingPart";
import { prepareCrossingLaw } from "./prepareCrossingLaw";
import { readCrossingPair } from "./readCrossingPair";

/**
 * Judge one pair of placed surfaces. Boxes that do not meet, and those of bodies that share no
 * more than the tolerance, answer without a test.
 */
export function judgeCrossingPair({
  a,
  b,
  give = 0,
  allowances,
  tolerance,
  budget: stated,
}: AutoMoviePhysicsSurfaceCrossing.IJudgeProps): AutoMoviePhysicsSurfaceCrossing.IVerdict {
  const first: ICrossingSlot = (a.surface as ICrossingSurface).slot;
  const second: ICrossingSlot = (b.surface as ICrossingSurface).slot;
  if (
    first.shape.stated.indices.length === 0 ||
    second.shape.stated.indices.length === 0 ||
    !doCrossingBoxesMeet(first.box, second.box) ||
    isTouchByBoxes(first, second, tolerance)
  )
    return { type: "clear", tests: 0 };
  // A budget without an end is counted from the greatest number that counts exactly.
  const whole: number = Math.min(stated, Number.MAX_SAFE_INTEGER);
  const budget: ICrossingBudget = { left: whole };
  const answer: ICrossingAnswer | null = readCrossingPair(
    label(poseCrossingPart(first), a),
    label(poseCrossingPart(second), b),
    prepareCrossingLaw(
      give,
      allowances === undefined || allowances.length === 0
        ? EMPTY_JUDGED_ALLOWANCES
        : allowances.map((one) => ({ one: one.a, other: one.b, depth: one.depth })),
      a.only,
      b.only,
    ),
    tolerance,
    budget,
  );
  const tests: number = whole - Math.max(0, budget.left);
  if (answer === null) return { type: "budget", tests };
  if (answer.type === "clear" || answer.type === "open") return { type: answer.type, tests };
  const { point, labelA, labelB, depth, allowed }: typeof answer = answer;
  return {
    type: answer.type,
    tests,
    point,
    labelA,
    labelB,
    depth,
    allowed,
    cut: answer.type === "beyond" ? answer.line : null,
  };
}

const EMPTY_JUDGED_ALLOWANCES: readonly {
  readonly one: readonly number[] | undefined;
  readonly other: readonly number[] | undefined;
  readonly depth: number;
}[] = [];

/** Give a surface the labels that this pair asks by. */
function label(
  part: ICrossingPart,
  { labels }: AutoMoviePhysicsSurfaceCrossing.IJudgedSide,
): ICrossingPart {
  return labels === undefined ? part : { ...part, labels };
}
