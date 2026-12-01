import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHingedChainGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The leg's hinged chain at a pelvis toward a target.
 */
export function prepareHumanLegGeometry(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pelvis: IAutoMovieQuaternion,
  hip: IAutoMovieVector3,
  target: IAutoMovieVector3,
): IAutoMovieHingedChainGeometry {
  return { ...sourceOf(body, side, pelvis, hip), target };
}

/*
 * Fixed source fields, independent of ankle targets and held bend choices.
 */
function sourceOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pelvis: IAutoMovieQuaternion,
  hip: IAutoMovieVector3,
): Omit<IAutoMovieHingedChainGeometry, "target" | "range"> {
  const rest: NonNullable<IAutoMovieMotionHumanBody["chains"]["leftLeg"]> =
    restOf(body, side);
  return {
    upper: {
      worldPosition: hip,
      worldRotation: AutoMovieEngineQuaternion.multiply(
        pelvis,
        rest.upperRotation,
      ),
    },
    midOffset: rest.lowerOffset,
    midRest: rest.lowerRotation,
    endOffset: rest.effectorOffset,
    hinge: rest.hinge,
  };
}

/*
 * A leg's chain at rest, from the body's prepared chain constants
 * (`IAutoMovieMotionHumanBody.chains`): the hip bone's rest frame under the
 * hips, the knee and ankle's rest places and turns, and the knee's hinge.
 */
function restOf(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): NonNullable<IAutoMovieMotionHumanBody["chains"]["leftLeg"]> {
  const constants: IAutoMovieMotionHumanBody["chains"]["leftLeg"] =
    body.chains[side === "left" ? "leftLeg" : "rightLeg"];
  if (constants === undefined)
    throw new Error(`The rig has no ${side} leg chain`);
  return constants;
}
