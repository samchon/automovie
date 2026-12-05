import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { ISeatedAnkleCrossShape } from "./ISeatedAnkleCrossShape";
import type { ISeatedAnkleCrossShapeReader } from "./ISeatedAnkleCrossShapeReader";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";

/**
 * Bind each requested collider before reading its world bounds.
 *
 * Assign slots in binding order so the same pair readers serve every pose.
 */
export function prepareSeatedAnkleCrossShapes(
  body: IAutoMovieMotionHumanBody,
  bones: readonly AutoMovieHumanoidBone[],
): ISeatedAnkleCrossShapeReader {
  const shapes: IAutoMoviePhysicalShape[] = [];
  const place: ReturnType<typeof prepareHumanCollidersPlaced<ISlot[]>> =
    prepareHumanCollidersPlaced(body, bones, (segment): ISlot[] =>
      segment.shapes.map(
        (shape: IAutoMoviePhysicalShape): ISlot => ({
          slot: shapes.push(shape) - 1,
          bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
        }),
      ),
    );
  return {
    read: (frames: IAutoMovieResolvedBones): ISeatedAnkleCrossShape[] =>
      place(frames).flatMap(({ bone, pose, shapes: placed, prepared }) =>
        placed.map(
          (shape: IAutoMoviePhysicalShape, i: number): ISeatedAnkleCrossShape => ({
            bone,
            pose,
            shape,
            bounds: prepared[i]!.bounds(pose),
            slot: prepared[i]!.slot,
          }),
        ),
      ),
    shapes,
  };
}

/** The stable slot and prepared bounds reader of one collider. */
interface ISlot {
  slot: number;
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
}
