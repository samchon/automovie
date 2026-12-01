import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import type { IAutoMovieHumanPostureRotation, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanTurnHumanPosture } from "@automovie/interface";
import { prepareResolveHumanPosture } from "./resolveHumanPosture";
import { turnHumanPosture } from "./turnHumanPosture";

/*
 * Carry a placed solve through a numeric rigid turn: the posture takes the
 * rotation, and its solve the turned root.
 */
export function prepareHumanPosturePreparationTurned(
  placed: IHumanPosturePreparationPlaced,
): (
  rotation: IAutoMovieHumanPostureRotation,
) => IHumanPosturePreparationPlaced {
  const { source, solved }: IHumanPosturePreparationPlaced = placed;
  const root: typeof solved.pose.root = solved.pose.root;
  if (!source.placeable || root === null) {
    const resolve = prepareResolveHumanPosture(source.body);
    return (
      rotation: IAutoMovieHumanPostureRotation,
    ): IHumanPosturePreparationPlaced => {
      const posture: IAutoMovieMotionHumanPosture = {
        ...placed.posture,
        rotation,
      };
      return { posture, source, solved: resolve(posture) };
    };
  }
  return (
    rotation: IAutoMovieHumanPostureRotation,
  ): IHumanPosturePreparationPlaced => {
    const posture: IAutoMovieMotionHumanPosture = {
      ...placed.posture,
      rotation,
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
            ...root,
            translation: turn.position,
            rotation: turn.rotation,
          },
        },
      },
    };
  };
}
