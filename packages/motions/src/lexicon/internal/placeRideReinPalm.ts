import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { prepareAlignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

/*
 * Seat a wrist-relative palm frame on a line's skin. The hand faces against the
 * line's outward normal, with its fingers across the line as the rider held
 * them when taking the rein, turned about the normal by the hold's crossing
 * angle when it has one. World positions and radius are in metres; the crossing
 * is in degrees.
 */
export function preparePlaceRideReinPalm(
  palm: IAutoMovieMotionHumanHand.IFrame,
): IPreparedRideReinPalm {
  const place: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(palm.point);
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface(palm);
  return { frame: palm, wrist };

  function wrist(
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    fingers: IAutoMovieVector3,
    cross?: number,
  ): IAutoMovieMotionHumanHand.IWrist {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      grip.point,
      grip.normal,
      grip.radius ?? 0,
    );
    const square: IAutoMovieQuaternion = align({
      normal: AutoMovieEngineVector3.scale(grip.normal, -1),
      forward: fingers,
    });
    const rotation: IAutoMovieQuaternion =
      cross === undefined
        ? square
        : AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.prepareAxisAngle(grip.normal)(cross),
              square,
            ),
          );
    return place(point, rotation);
  }
}

/* The hand's fixed palm frame and its placement on a live grip. */
export interface IPreparedRideReinPalm {
  readonly frame: IAutoMovieMotionHumanHand.IFrame;
  wrist(
    grip: IAutoMovieMotionHumanMountRider.IHoldGrip,
    fingers: IAutoMovieVector3,
    cross?: number,
  ): IAutoMovieMotionHumanHand.IWrist;
}
