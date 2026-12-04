import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareAlignHumanHandSurface } from "../../posture/internal/prepareAlignHumanHandSurface";

/**
 * Aim the fist's knuckle axis and palm normal along nonparallel world
 * directions.
 */
export function prepareStrikingFistRotation(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  knuckles: IAutoMovieVector3,
  palm: IAutoMovieVector3,
) => IAutoMovieQuaternion {
  const left: boolean = side === "left";
  const fingers: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    body.rest[
      left
        ? AutoMovieEngineBoneIndex.leftMiddleProximal
        : AutoMovieEngineBoneIndex.rightMiddleProximal
    ]!,
    body.rest[
      left
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand
    ]!,
  );
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface({
      normal: fingers,
      forward: { x: 0, y: -1, z: 0 },
    });
  return (
    knuckles: IAutoMovieVector3,
    palm: IAutoMovieVector3,
  ): IAutoMovieQuaternion => align({ normal: knuckles, forward: palm });
}
