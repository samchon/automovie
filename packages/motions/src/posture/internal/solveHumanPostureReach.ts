import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { AutoMovieMotionHumanAuditLimits } from "../../audit/internal/AutoMovieMotionHumanAuditLimits";
import type { IHumanPostureReach } from "./IHumanPostureReach";

/*
 * The leg's reach at `knee` degrees, with the soft band a hip moving `step`
 * metres a frame asks.
 *
 * The cosine law gives squared reach a_a+b_b+2_a_b*cos(knee).
 *
 * The band keeps a knee near full extension within the audit's jump bound
 * (`AutoMovieMotionHumanAuditLimits.jump`, 5 mm a frame) while the hip moves
 * `step` metres a frame: soft IK (Nicholas 2009, "Soft IK", the hip-to-ankle
 * reach eased over a last width before full extension).
 *
 * Near a straight knee a two-segment leg of lengths `a` and `b` holds its knee
 * `h = sqrt(2 c G)` off the hip-ankle line, `c = ab / (a + b)` and `G` the gap
 * of the reach to the straight leg, so the knee moves `c / h` per unit of
 * reach: without bound as the leg straightens. Eased over a band of width `w`
 * ending at the least-flexion reach, the reach moves by `g / w` of the hip's
 * motion, `g` its gap to that reach, so the knee moves at most `sqrt(c / (2 (w
 * + g0))) step` a frame, `g0` the straight leg's gap to the least-flexion
 * reach, greatest at the band's entry. Held to the bound `J`, `w >= c step^2 /
 * (2 J^2) - g0`; a slow enough hip needs no band.
 * Parameter body: The performer's body.
 * Returns: The reader of the reach from the least knee flexion, degrees, and the
 * hip's largest vertical step a frame, metres; absent, the reach is hard.
 */
export function prepareSolveHumanPostureReach(
  body: IAutoMovieMotionHumanBody,
): (knee: number, step?: number) => IHumanPostureReach {
  const a: number = body.measure.thigh;
  const b: number = body.measure.shank;
  const squares: number = a * a + b * b;
  const product: number = 2 * a * b;
  const straight: number = a + b;
  const c: number = (a * b) / straight;
  const jump: number = AutoMovieMotionHumanAuditLimits.jump;
  const bound: number = 2 * jump * jump;
  return (knee: number, step?: number): IHumanPostureReach => {
    const limit: number = Math.sqrt(
      squares + product * Math.cos((knee * Math.PI) / 180),
    );
    if (step === undefined)
      return { limit, limitSquared: limit * limit, width: 0 };
    return {
      limit,
      limitSquared: limit * limit,
      width: Math.max(0, (c * step * step) / bound - (straight - limit)),
    };
  };
}
