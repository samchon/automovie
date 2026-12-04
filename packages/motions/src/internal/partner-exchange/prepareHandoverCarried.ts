import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import { prepareResolveHumanTrunk } from "../../compose/internal/prepareResolveHumanTrunk";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/*
 * Bind the shoulder of a fixed carry posture before trying forearm pitches.
 * Parameter body: The body.
 * Parameter posture: The posture the shoulder is read on.
 * Parameter side: The hand.
 * Returns: The wrist's world place by forearm pitch in degrees, level when
 * no pitch is supplied.
 */
export function prepareHandoverCarried(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): (pitch?: number) => IAutoMovieVector3 {
  const shoulder: IAutoMovieVector3 = prepareResolveHumanTrunk(body, [
    `${side}UpperArm`,
  ])(posture)[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
  const yaw: number = posture.yaw;
  const origin: IAutoMovieVector3 = {
    x: shoulder.x,
    y: shoulder.y - body.measure.upperArm,
    z: shoulder.z,
  };
  const forearm: number = body.measure.forearm;
  const point: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint({ origin, yaw });
  return (pitch: number = 0): IAutoMovieVector3 => {
    const raised: number = (pitch * Math.PI) / 180;
    return point({
      x: 0,
      y: forearm * Math.sin(raised),
      z: forearm * Math.cos(raised),
    });
  };
}
