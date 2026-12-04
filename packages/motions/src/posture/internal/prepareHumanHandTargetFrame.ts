import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "./HumanHand";
import type {
  IHumanHandTargetPosture as IPosture,
} from "../../internal/hand-kinematics/IHumanHandTargetPosture";
import { prepareHumanHandAlignment } from "../../internal/hand-kinematics/prepareHumanHandAlignment";
import { prepareHumanHandSurface } from "../../internal/hand-kinematics/prepareHumanHandSurface";
import {
  prepareOrientedHumanHandTarget as prepareOriented,
} from "../../internal/hand-kinematics/prepareOrientedHumanHandTarget";
import { preparePlaceHumanHandSurface } from "../../internal/hand-placement/preparePlaceHumanHandSurface";

/*
 * Prepare only the existing hand orientation and lazy wrist placement. Body
 * geometry, side, normal and options stay unchanged; a frame reads its
 * current heading when forward is absent and returns fresh rotation data plus
 * a placer of actual world-metre surface points. No bend is requested, so
 * callers that supply their own actual elbow search do not compute a
 * discarded default solve. Full prepare consumes this same geometry and
 * retains its original bend/preset. Fixed explicit-forward alignment and its
 * rotated local offset are calculated before returning the frame reader;
 * changing-heading frames align anew. Only constant geometry and body
 * metadata are retained, with no pose/point/result/time history.
 */
export function prepareHumanHandTargetFrame(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  placeNormal: IAutoMovieVector3,
  options: Pick<
    IAutoMovieMotionHumanTarget.IHand,
    HumanHandTargetPrepareFrameOptions
  > = {},
): (posture: IPosture) => IHumanHandTargetPrepareFrameResult {
  const fixed: typeof options = structuredClone(options);
  const inputNormal: IAutoMovieVector3 = { ...placeNormal };
  const surface: IAutoMovieMotionHumanHand.Surface = fixed.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = fixed.shape ?? "relaxed";
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.normalize(inputNormal),
    -1,
  );
  const local: IAutoMovieMotionHumanHand.IFrame = structuredClone(
    HumanHand.prepareOffset(body, side, surface, shape)(),
  );
  const align: ReturnType<typeof prepareHumanHandAlignment> =
    prepareHumanHandAlignment(local);
  if (fixed.forward !== undefined) {
    const aligned: IAutoMovieQuaternion = align({
      normal,
      forward: fixed.forward,
    });
    const place: ReturnType<typeof prepareHumanHandSurface> =
      prepareHumanHandSurface(local.point, aligned);
    return (): IHumanHandTargetPrepareFrameResult => ({
      surface,
      shape,
      rotation: { ...aligned },
      place,
    });
  }
  const orient: ReturnType<typeof prepareOriented> = prepareOriented(align);
  const place: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(local.point);
  return (posture: IPosture): IHumanHandTargetPrepareFrameResult => {
    const aligned: IAutoMovieQuaternion = orient(
      posture,
      normal,
      fixed.forward,
    );
    const current: IAutoMovieQuaternion = { ...aligned };
    return {
      surface,
      shape,
      rotation: current,
      place: (point: IAutoMovieVector3): IAutoMovieMotionHumanHand.IWrist =>
        place(point, { ...aligned }),
    };
  };
}

/*
 * The record of `IHumanHandTargetPrepareFrameResult`'s site.
 */
type IHumanHandTargetPrepareFrameResult = {
  surface: IAutoMovieMotionHumanHand.Surface;
  shape: IAutoMovieMotionHumanHand.Shape;
  rotation: IAutoMovieQuaternion;
  place: (point: IAutoMovieVector3) => IAutoMovieMotionHumanHand.IWrist;
};

/*
 * The alternatives of `HumanHandTargetPrepareFrameOptions`'s site.
 */
type HumanHandTargetPrepareFrameOptions = "surface" | "shape" | "forward";
