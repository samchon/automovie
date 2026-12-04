import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanArmTrajectorySweep } from "./HumanArmTrajectorySweep";
import type {
  IHumanArmSweepPlacement as Placement,
} from "../../internal/arm-trajectory/kinematics/IHumanArmSweepPlacement";
import { prepareHumanArmSweepGradient } from "../../internal/arm-trajectory/kinematics/prepareHumanArmSweepGradient";

/*
 * Distribute the closest chord point's gradient by its two affine weights
 * (Schulman et al. 2014, §4.2 equations 17–20), then carry each covector
 * from the obstacle's encounter frame back to the endpoint's frame.
 * Parameter shape: The placed obstacle in its encounter frame.
 * Returns: The reader of the covectors in the start and end frames, in that
 * order, at the probe chord and nearest signed-distance witness.
 * ://doi.org/10.1177/0278364914528132
 * @see https://doi.org/10.1177/0278364914528132
 */
export function prepareHumanArmSweepEnds(
  shape: Placement,
): (sweep: Witness) => [IAutoMovieVector3, IAutoMovieVector3] {
  const gradient: ReturnType<typeof prepareHumanArmSweepGradient> =
    prepareHumanArmSweepGradient(shape);
  return (sweep: Witness): [IAutoMovieVector3, IAutoMovieVector3] => {
    const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      sweep.to,
      sweep.start,
    );
    const squared: number = AutoMovieEngineVector3.dot(span, span);
    const u: number =
      squared > 0
        ? Math.min(
            1,
            Math.max(
              0,
              AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(sweep.near.at, sweep.start), span) /
                squared,
            ),
          )
        : 0;
    const g: IAutoMovieVector3 = gradient(sweep.near, span, u);
    return [
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(sweep.first),
        AutoMovieEngineVector3.scale(g, 1 - u),
      ),
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(sweep.turn),
        AutoMovieEngineVector3.scale(g, u),
      ),
    ];
  };
}

/*
 * The chord, its nearest witness and the endpoint frames.
 */
type Witness = Pick<
  HumanArmTrajectorySweep.ISwept,
  "start" | "to" | "near" | "first" | "turn"
>;
