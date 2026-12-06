import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { LEFT } from "../../reference-frames/LEFT";

/**
 * The leather travel that hangs a tread at the rider's ankle bone with the
 * leg hanging out of the iron, the length riders set before mounting. A
 * slider carries its children along its frame's +X (`AutoMovieEngineEntity`
 * prismatic joint), here the leather's free run from where it leaves the
 * barrel down to the iron's eye, so each metre of travel moves the tread by
 * that run's world direction. The travel whose height change brings the
 * tread from its height at zero travel to the ankle bone's is their
 * difference over the run's world vertical component, clamped to the
 * leather's range, `[-reverse, travel]`.
 * Parameter leather: The leather slider, observed with its iron hanging at
 * rest.
 * Parameter frame: The mount's world pose at that observation.
 * Parameter tread: The tread's world height at zero leather travel, metres.
 * Parameter ankle: The hanging ankle bone's world height, metres.
 * Returns: The leather's travel, metres.
 */
export function prepareMountLeatherTravel(
  leather: IAutoMovieAffordance,
  frame: IAutoMovieRigidTransform,
  tread: number,
  ankle: number,
): number {
  const rise: number = AutoMovieEngineQuaternion.rotateVectorY(
    frame.rotation,
    AutoMovieEngineQuaternion.rotateVector(leather.frame.rotation, LEFT),
  );
  return Math.min(
    leather.travel ?? 0,
    Math.max(-(leather.reverse ?? 0), (ankle - tread) / rise),
  );
}
