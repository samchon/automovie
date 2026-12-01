import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanResolveHumanPosture } from "@automovie/interface";
import { humanPostureHeading } from "./humanPostureHeading";
import { resolveHumanPosture } from "./resolveHumanPosture";
import type { IHumanPosturePreparationSource } from "./IHumanPosturePreparationSource";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";

/*
 * A posture placed from a source, and its solve: the source's solve with the
 * placed root, or the posture's own fit where the source's cannot be placed.
 */
export function humanPosturePreparationPlacedAt(
  source: IHumanPosturePreparationSource,
  posture: IAutoMovieMotionHumanPosture,
): IHumanPosturePreparationPlaced {
  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    source.solved;
  if (!source.placeable || solved.pose.root === null)
    return {
      posture,
      source,
      solved: resolveHumanPosture(source.body, posture),
    };
  return {
    posture,
    source,
    solved: {
      ...solved,
      pose: {
        ...solved.pose,
        root: {
          ...solved.pose.root,
          translation: { ...posture.root },
          rotation:
            Object.keys(source.raw.limbs).length === 0
              ? humanPostureHeading(posture)
              : solved.pose.root.rotation,
        },
      },
    },
  };
}
