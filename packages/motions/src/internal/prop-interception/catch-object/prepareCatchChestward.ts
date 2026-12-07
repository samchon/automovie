import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LEFT } from "../../reference-frames/LEFT";
import { ZERO } from "../../reference-frames/ZERO";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";

/**
 * Where the ball is carried to, at the sternum's height: where the holding
 * forearms lie level ahead of upper arms hanging beside the trunk. Its palms
 * are then the forearm and half a hand ahead of the shoulder joints, which sit
 * at the chest's mid-depth. Two palms hold the ball's sides there, before the
 * sternum. One palm holds it from behind, so the ball is a radius farther out,
 * and it lies before that hand's shoulder, so the upper arm hangs rather than
 * crossing the trunk.
 */
export function prepareCatchChestward(
  body: IAutoMovieMotionHumanBody,
  sides: readonly AutoMovieHumanSide[],
  radius: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const region = prepareHumanTrunkRegion({ body, region: "sternum" });
  const palms: number = m.forearm + m.hand / 2 - m.chestDepth / 2;
  const one: boolean = sides.length === 1;
  const out: number = one ? palms + radius : palms;
  const aside: number = one
    ? (sides[0] === "left" ? 1 : -1) * m.shoulderHalfWidth
    : 0;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const sternum: ReturnType<typeof region> = region(posture);
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        sternum.point,
        AutoMovieEngineVector3.scale(sternum.normal, out),
      ),
      AutoMovieEngineVector3.scale(
        prepareHumanFramePoint({ origin: ZERO, yaw: posture.yaw })(LEFT),
        aside,
      ),
    );
  };
}
