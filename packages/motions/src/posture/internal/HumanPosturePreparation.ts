
import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanResolveHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanPostureHeading } from "./humanPostureHeading";
import { resolveHumanPosture } from "./resolveHumanPosture";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { IHumanPosturePreparationSource } from "./IHumanPosturePreparationSource";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import { humanPostureRawTranslated } from "./humanPostureRawTranslated";

/*
 * Translate the raw root and world demands by one world-metre displacement.
 * Attached goals and external colliders keep their own frames.
 */
export function humanPosturePreparationTranslated(
  prepared: IHumanPosturePreparationPrepared,
  root: IAutoMovieVector3,
): IHumanPosturePreparationPlaced {
  return placedAt(prepared.source, humanPostureRawTranslated(prepared.source.raw, root));
}

/*
 * Construct the same rigid shape, declining a source that is not placeable or
 * has limb goals.
 */
export function humanPosturePreparationTryRigid(
  prepared: IHumanPosturePreparationPrepared,
  root: IAutoMovieVector3,
  yaw: number,
  pitch: number,
  roll: number,
): IHumanPosturePreparationPlaced | undefined {
  const source: IHumanPosturePreparationSource = prepared.source;
  if (!source.placeable || Object.keys(source.raw.limbs).length !== 0)
    return undefined;
  const raw: IAutoMovieMotionHumanPosture = humanPostureRawTranslated(source.raw, root);
  raw.yaw = yaw;
  raw.pitch = pitch;
  raw.roll = roll;
  return placedAt(source, raw);
}

/*
 * A posture placed from a source, and its solve: the source's solve with the
 * placed root, or the posture's own fit where the source's cannot be placed.
 */
function placedAt(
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
