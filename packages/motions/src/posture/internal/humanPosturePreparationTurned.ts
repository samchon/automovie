import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import type { IAutoMovieHumanPostureRotation, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanTurnHumanPosture } from "@automovie/interface";
import { resolveHumanPosture } from "./resolveHumanPosture";
import { turnHumanPosture } from "./turnHumanPosture";

/*
 * Carry a placed solve through a numeric rigid turn: the posture takes the
 * rotation, and its solve the turned root.
 */
export function humanPosturePreparationTurned(
  placed: IHumanPosturePreparationPlaced,
  rotation: IAutoMovieHumanPostureRotation,
): IHumanPosturePreparationPlaced {
  const posture: IAutoMovieMotionHumanPosture = {
    ...placed.posture,
    rotation,
  };
  const { source, solved }: IHumanPosturePreparationPlaced = placed;
  if (!source.placeable || solved.pose.root === null)
    return {
      posture,
      source,
      solved: resolveHumanPosture(source.body, posture),
    };
  const turn: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
    turnHumanPosture(posture);
  return {
    posture,
    source,
    solved: {
      ...solved,
      pose: {
        ...solved.pose,
        root: {
          ...solved.pose.root,
          translation: turn.position,
          rotation: turn.rotation,
        },
      },
    },
  };
}
