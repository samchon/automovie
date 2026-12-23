import { AutoMovieMotionEquineGait } from "../../../primitives/legged/quadruped/AutoMovieMotionEquineGait";
import { AutoMovieMotionQuadrupedGait } from "../../../primitives/legged/quadruped/AutoMovieMotionQuadrupedGait";

/**
 * Test placements with an explicitly staged lateral walk. Only the clock
 * comes from the study. The symmetric lateral lag of each fore foot behind the
 * hind foot of its side, in rounded shares of the stride, joint excursions,
 * reference heights and foot clearances are independent test inputs.
 */
export function walkingTable(
  kind: keyof typeof AutoMovieMotionQuadrupedGait.WALK | "horse",
): AutoMovieMotionQuadrupedGait.ITable {
  const reference = { horse: 1.6, dog: 0.55, cat: 0.25, camel: 1.85, ox: 1.2 };
  const lag = { horse: 0.25, dog: 0.15, cat: 0.2, camel: 0.15, ox: 0.2 };
  return AutoMovieMotionQuadrupedGait.walk({
    reference: reference[kind],
    scaling: "absolute",
    rows: kind === "horse" ? AutoMovieMotionEquineGait.WALK : AutoMovieMotionQuadrupedGait.WALK[kind],
    phases: {
      leftFore: 0, rightFore: 0.5,
      leftHind: 1 - lag[kind], rightHind: 0.5 - lag[kind],
    },
    bob: 0,
    nod: { range: 0, timing: "support" },
    lift: { fore: 0.04, hind: 0.04 },
    fold: { fore: 45, hind: 30 },
    follow: { fore: 0.3, hind: 0.3 },
  });
}
