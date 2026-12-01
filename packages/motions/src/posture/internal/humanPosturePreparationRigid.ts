import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import { humanPosturePreparationTryRigid } from "./humanPosturePreparationTryRigid";

/*
 * Construct a fresh rigid placement of a prepared joint-only shape.
 */
export function humanPosturePreparationRigid(
  prepared: IHumanPosturePreparationPrepared,
  root: IAutoMovieVector3,
  yaw: number,
  pitch: number,
  roll: number,
): IHumanPosturePreparationPlaced {
  const placed: IHumanPosturePreparationPlaced | undefined = humanPosturePreparationTryRigid(
    prepared,
    root,
    yaw,
    pitch,
    roll,
  );
  if (placed === undefined)
    throw new Error(
      "Rigid posture placement requires a placeable joint-only source",
    );
  return placed;
}
