import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { prepareAlignHumanHandSurface } from "../../../posture/internal/prepareAlignHumanHandSurface";
import type { IHumanPoloHandHand } from "./IHumanPoloHandHand";
import type { IHumanPoloHandPlane } from "./IHumanPoloHandPlane";
import type { IHumanPoloHandStation } from "./IHumanPoloHandStation";

/*
 * Place the arm and the held tool as one in a swing's plane: the wrist a
 * distance out from the shoulder along the arm's angle, the fingers turned
 * from the arm's line by the deviation and the tool behind them, the whole
 * set off the plane by the working point's own offset across the hand so the
 * working point turns in the plane through the shoulder.
 * Parameter hand: The held tool in the hand's frame.
 * Parameter plane: The swing's plane.
 * Parameter shoulder: The shoulder joint, metres.
 * Parameter wrist: The wrist's distance from the shoulder within the plane,
 * metres.
 * Parameter arm: The arm's angle in the plane from `u` toward `w`, radians.
 * Parameter deviation: The wrist's deviation, radians, positive ulnar.
 * Returns: The wrist, the hand's rotation and the working point.
 */
export function prepareHumanPoloHandPlace(
  hand: IHumanPoloHandHand,
  plane: IHumanPoloHandPlane,
): (
  shoulder: IAutoMovieVector3,
  wrist: number,
  arm: number,
  deviation: number,
) => IHumanPoloHandStation {
  const off: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    plane.normal,
    hand.across,
  );
  const back: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    plane.normal,
    -hand.across,
  );
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface({
      normal: hand.fingers,
      forward: hand.shaft,
    });
  return (
    shoulder: IAutoMovieVector3,
    wrist: number,
    arm: number,
    deviation: number,
  ): IHumanPoloHandStation => {
    const r: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(plane.u, Math.cos(arm)),
      AutoMovieEngineVector3.scale(plane.w, Math.sin(arm)),
    );
    const a: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(plane.u, -Math.sin(arm)),
      AutoMovieEngineVector3.scale(plane.w, Math.cos(arm)),
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(r, Math.cos(deviation)),
      AutoMovieEngineVector3.scale(a, Math.sin(deviation)),
    );
    const shaft: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(r, Math.sin(deviation)),
        AutoMovieEngineVector3.scale(a, Math.cos(deviation)),
      ),
      -1,
    );
    const joint: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(shoulder, off),
      AutoMovieEngineVector3.scale(r, wrist),
    );
    return {
      wrist: joint,
      rotation: align({ normal: toward, forward: shaft }),
      head: AutoMovieEngineVector3.add(
        joint,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(toward, hand.along),
            AutoMovieEngineVector3.scale(shaft, hand.out),
          ),
          back,
        ),
      ),
    };
  };
}
