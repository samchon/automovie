import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSwingTwistBasis,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { UP } from "../../reference-frames/UP";

/**
 * The turn about the sole's normal (+Y) that brings a foot's own lateral axis
 * onto +X and its long axis onto +Z, read from the foot's colliders in its
 * bone's frame. A foot is narrowest square to its own long axis, across the
 * metatarsal heads, whatever toe-out its rest gives it, so its own lateral
 * axis is the direction of its narrowest horizontal strip. That strip lies
 * flush with an edge of the colliders' plan hull, so each edge normal is a
 * candidate, and each candidate's breadth is read from the colliders' exact
 * turned bounds, as the engine reads the foot's breadth
 * (`AutoMovieEngineKinematics` body measure). Each turn is taken within a
 * quarter turn of none, so the toes stay forward.
 * Parameter parts: The foot's and toes' placed colliders in the foot bone's frame.
 * Returns: The turn, or undefined when the bone's own axes are already the
 * narrowest.
 */
export function readMountFootTurn(
  parts: readonly {
    pose: IAutoMovieRigidTransform;
    shapes: readonly IAutoMoviePhysicalShape[];
  }[],
): IAutoMovieQuaternion | undefined {
  const colliders: readonly {
    pose: IAutoMovieRigidTransform;
    bounds: (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult;
  }[] = parts.flatMap(({ pose, shapes }) =>
    shapes.map((shape: IAutoMoviePhysicalShape) => ({
      pose,
      bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
    })),
  );
  const points: IAutoMovieVector3[] = parts.flatMap(({ pose, shapes }) =>
    shapes.flatMap((shape: IAutoMoviePhysicalShape): IAutoMovieVector3[] =>
      AutoMovieEnginePhysics.physicalShapeCore(shape).map(
        (local: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            pose.position,
            AutoMovieEngineQuaternion.rotateVector(
              pose.rotation,
              AutoMovieEngineVector3.add(
                shape.transform.position,
                AutoMovieEngineQuaternion.rotateVector(
                  shape.transform.rotation,
                  local,
                ),
              ),
            ),
          ),
      ),
    ),
  );
  const hull: IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D()(points);
  const turnUp: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  // The bone's own axes are the first candidate.
  let left: number = Infinity;
  let right: number = -Infinity;
  for (const { pose, bounds } of colliders) {
    const placed: IAutoMoviePhysicalShapeBounds.IResult = bounds(pose);
    left = Math.min(left, placed.min.x);
    right = Math.max(right, placed.max.x);
  }
  let least: number = right - left;
  let found: IAutoMovieQuaternion | undefined;
  hull.forEach((point: IAutoMovieVector3, index: number): void => {
    const next: IAutoMovieVector3 = hull[(index + 1) % hull.length]!;
    const along: number = next.x - point.x;
    const across: number = next.z - point.z;
    if (along === 0 && across === 0) return;
    // Turn the edge's normal onto +X about +Y, within a quarter turn of none.
    const normal: number = Math.atan2(-along, across) * AutoMovieEngineSwingTwistBasis.DEG;
    const angle: number =
      normal > 90 ? normal - 180 : normal <= -90 ? normal + 180 : normal;
    const turn: IAutoMovieQuaternion = turnUp(angle);
    let min: number = Infinity;
    let max: number = -Infinity;
    for (const { pose, bounds } of colliders) {
      const turned: IAutoMoviePhysicalShapeBounds.IResult = bounds({
        position: AutoMovieEngineQuaternion.rotateVector(turn, pose.position),
        rotation: AutoMovieEngineQuaternion.multiply(turn, pose.rotation),
      });
      min = Math.min(min, turned.min.x);
      max = Math.max(max, turned.max.x);
    }
    if (max - min >= least) return;
    least = max - min;
    found = turn;
  });
  return found;
}
