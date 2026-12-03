import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

type RefuseValue = string | number;

/*
 * A tether refusal.
 */
function refuse(
  axis: string,
  value: RefuseValue,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix: "declare the line between existing props' points with line out",
  });
}

export { refuse as refuseHumanTether };
