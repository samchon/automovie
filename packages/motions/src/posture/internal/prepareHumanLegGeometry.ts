import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHingedArmSwivel,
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
): (
  pelvis: IAutoMovieQuaternion,
  hip: IAutoMovieVector3,
  target: IAutoMovieVector3,
) => IAutoMovieHingedChainGeometry {
  // A leg's chain at rest, from the body's prepared chain constants
  // (`IAutoMovieMotionHumanBody.chains`): the hip bone's rest frame under the
  // hips, the knee and ankle's rest places and turns, and the knee's hinge.
  const rest: IAutoMovieMotionHumanBody["chains"]["leftLeg"] =
    body.chains[side === "left" ? "leftLeg" : "rightLeg"];
  if (rest === undefined)
    return (): IAutoMovieHingedChainGeometry => {
      throw new Error(`The rig has no ${side} leg chain`);
    };
  return (
    pelvis: IAutoMovieQuaternion,
    hip: IAutoMovieVector3,
    target: IAutoMovieVector3,
  ): IAutoMovieHingedChainGeometry => ({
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
    target,
  });
}

/*
 * The swivel readers of the leg's hinged chain, prepared once from its fixed
 * rest data: the reader of a root frame's targets and the reader of a posed
 * root's swivel.
 */
export function prepareHumanLegSwivel(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): {
  prepared: (
    upper: IAutoMovieHingedChainGeometry["upper"],
  ) => IAutoMovieHingedArmSwivel.IPrepared;
  read: (
    root: IAutoMovieHingedChainGeometry["upper"],
    target: IAutoMovieVector3,
    upper: IAutoMovieQuaternion,
    theta: number,
  ) => number;
} {
  const rest: IAutoMovieMotionHumanBody["chains"]["leftLeg"] =
    body.chains[side === "left" ? "leftLeg" : "rightLeg"];
  if (rest === undefined)
    return {
      prepared: (): never => {
        throw new Error(`The rig has no ${side} leg chain`);
      },
      read: (): never => {
        throw new Error(`The rig has no ${side} leg chain`);
      },
    };
  const chain: AutoMovieEngineHingedArmSwivel.IChain = {
    midOffset: rest.lowerOffset,
    midRest: rest.lowerRotation,
    endOffset: rest.effectorOffset,
    hinge: rest.hinge,
  };
  return {
    prepared: AutoMovieEngineHingedArmSwivel.prepare(chain),
    read: AutoMovieEngineHingedArmSwivel.prepareRead(chain),
  };
}
