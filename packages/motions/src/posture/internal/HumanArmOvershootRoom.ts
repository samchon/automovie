import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { HumanShapeFraming } from "./HumanShapeFraming";
import type { IHumanArmOvershootRoomShape } from "./IHumanArmOvershootRoomShape";
import type { IHumanArmOvershootRoom } from "./IHumanArmOvershootRoom";

/*
 * The room of a reading's colliders, built by the sweep's preparation once per
 * trunk list, others' list, rests' list and side (`HumanArmOvershoot.prepare`)
 * and read by every candidate: the chest, its outward axis, whether the other
 * arm is present and every shape framed (`HumanShapeFraming.of`).
 * Parameter shapes: The trunk's colliders.
 * Parameter others: Another body's colliders the wrist has no goal on.
 * Parameter rests: Another body's colliders the goal lays the hand on.
 * Parameter side: The arm.
 * Returns: The room.
 */
export function HumanArmOvershootRoom(
  shapes: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  others: readonly IAutoMovieMotionHumanColliders.IFramed[],
  rests: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  side: AutoMovieHumanSide,
): IHumanArmOvershootRoom {
  const chest: IAutoMovieMotionHumanColliders.IPlaced | undefined =
    shapes.find(
      (s: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        s.bone === "upperChest",
    ) ??
    shapes.find(
      (s: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        s.bone === "chest",
    );
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return {
    chest,
    out:
      chest === undefined
        ? { x: 0, y: 0, z: 0 }
        : AutoMovieEngineQuaternion.rotateVector(chest.pose.rotation, {
            x: side === "left" ? 1 : -1,
            y: 0,
            z: 0,
          }),
    present: shapes.some(
      (s: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        s.bone === `${other}UpperArm` || s.bone === `${other}LowerArm`,
    ),
    shapes: [
      ...shapes.map(
        (
          s: IAutoMovieMotionHumanColliders.IPlaced,
        ): readonly [
          IAutoMovieMotionHumanColliders.IPlaced,
          boolean,
          boolean,
        ] => [s, false, false],
      ),
      ...others.map(
        (
          s: IAutoMovieMotionHumanColliders.IFramed,
        ): readonly [
          IAutoMovieMotionHumanColliders.IFramed,
          boolean,
          boolean,
        ] => [s, true, false],
      ),
      ...rests.map(
        (
          s: IAutoMovieMotionHumanColliders.IPlaced,
        ): readonly [
          IAutoMovieMotionHumanColliders.IPlaced,
          boolean,
          boolean,
        ] => [s, true, true],
      ),
    ].flatMap(
      ([segment, free, rest]: readonly [
        IAutoMovieMotionHumanColliders.IFramed,
        boolean,
        boolean,
      ]): IHumanArmOvershootRoomShape[] =>
        segment.shapes.map(
          (
            shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
          ): IHumanArmOvershootRoomShape => ({
            pose: segment.pose,
            shape,
            free,
            rest,
            framed: HumanShapeFraming(segment.pose, shape),
          }),
        ),
    ),
  };
}

