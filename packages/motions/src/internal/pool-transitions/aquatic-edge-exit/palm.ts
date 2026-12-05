import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieVector3, IAutoMovieHumanLimbGoal, IAutoMovieQuaternion } from "@automovie/interface";
import { prepareAlignHumanHandSurface } from "../../hand-kinematics/prepareAlignHumanHandSurface";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { LIFT } from "./LIFT";

/**
 * A palm flat on the deck with the fingers away from the water, lowered onto
 * it over the first share.
 */
export function palm(
  body: AquaticPostureContext["body"],
  side: AutoMovieHumanSide,
  point: IAutoMovieVector3,
  out: IAutoMovieVector3,
): (reach: number) => IAutoMovieHumanLimbGoal {
  const frame = humanHandPrepareOffset(body, side, "palm")();
  const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface(frame)({
    normal: { x: 0, y: -1, z: 0 },
    forward: AutoMovieEngineVector3.scale(out, -1),
  });
  const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    point,
    AutoMovieEngineQuaternion.rotateVector(rotation, frame.point),
  );

  // The elbow bends back toward the water, behind the pressing hand.
  const lateral = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.cross(out, { x: 0, y: 1, z: 0 }),
    (side === "left" ? 1 : -1) * body.measure.shoulderHalfWidth * 0.8,
  );
  const bend: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    wrist,
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(AutoMovieEngineVector3.scale(out, 0.25), {
        x: 0,
        y: 0.05,
        z: 0,
      }),
      lateral,
    ),
  );
  function pad(region: "thumbPad" | "indexPad" | "littlePad") {
    return {
      contact: humanHandPrepareOffset(body, side, region, "flat")().point,
      bound: 0.01,
    };
  }
  const limits = [pad("thumbPad"), pad("indexPad"), pad("littlePad")];
  return (reach: number): IAutoMovieHumanLimbGoal => {
    const lift: number = LIFT * (1 - reach);
    return {
      point: { ...wrist, y: wrist.y + lift },
      rotation: { ...rotation },
      contact: { ...frame.point },
      ...(reach < 1 ? {} : { limits }),
      bend: { ...bend, y: bend.y + lift },
    };
  };
}
