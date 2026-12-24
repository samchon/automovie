import { AutoMovieMotionEquineGait } from "../../../primitives/legged/quadruped/AutoMovieMotionEquineGait";
import { AutoMovieMotionQuadrupedGait } from "../../../primitives/legged/quadruped/AutoMovieMotionQuadrupedGait";

/**
 * Test placements with an explicitly staged lateral walk. The clock and the
 * touchdowns are the package's. The joint excursions, reference heights and
 * foot clearances are independent test inputs.
 */
export function walkingTable(
  kind: keyof typeof AutoMovieMotionQuadrupedGait.WALK | "horse",
): AutoMovieMotionQuadrupedGait.ITable {
  const reference = { horse: 1.6, dog: 0.55, cat: 0.25, camel: 1.85, ox: 1.2 };
  const phases = {
    ...AutoMovieMotionQuadrupedGait.PHASES,
    horse: AutoMovieMotionEquineGait.PHASES.walk,
  };
  return AutoMovieMotionQuadrupedGait.walk({
    reference: reference[kind],
    scaling: "absolute",
    rows: kind === "horse" ? AutoMovieMotionEquineGait.WALK : AutoMovieMotionQuadrupedGait.WALK[kind],
    phases: phases[kind],
    bob: 0,
    nod: { range: 0, timing: "support" },
    lift: { fore: 0.04, hind: 0.04 },
    fold: { fore: 45, hind: 30 },
    follow: { fore: 0.3, hind: 0.3 },
  });
}
