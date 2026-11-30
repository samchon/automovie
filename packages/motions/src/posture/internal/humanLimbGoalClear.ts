import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The colliders a limb goal keeps the arm clear of, grown by the goal's
 * `clearance` (`IAutoMovieHumanLimbGoal.clearance`), so the planner's own gap
 * holds that much farther out without its gap logic changing.
 *
 * Each grown shape contains the shape's Minkowski sum with a ball of the
 * clearance's radius. A sphere's and a capsule's radius grow by the clearance,
 * which is that sum exactly. A box's half extents grow by it, which contains
 * the sum. A hull is scaled about its centre by one plus the clearance over
 * its inradius about that centre (the least distance to a face plane), since
 * a convex body holding that ball, so scaled, contains the sum; a hull of no
 * volume becomes its bounding sphere about its centre, grown. A goal with no
 * clearance returns its sets by identity, and a grown set is built once per
 * source set and clearance and kept, so every read of one goal's grown set is
 * the same array.
 */
export namespace humanLimbGoalClear {
  /*
   * A goal's other-body colliders, grown by its clearance.
   * Parameter goal: The goal.
   * Returns: Its `clear` set; empty when it has none.
   */
  export function clear(
    goal: IAutoMovieHumanLimbGoal,
  ): readonly IAutoMovieMotionHumanColliders.IPlaced[] {
    const set: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      goal.clear ?? NONE_PLACED;
    return grownSet(PLACED, set, goal.clearance ?? 0);
  }

  /*
   * A goal's non-human colliders, grown by its clearance.
   * Parameter goal: The goal.
   * Returns: Its `clearExternal` set; empty when it has none.
   */
  export function external(
    goal: IAutoMovieHumanLimbGoal,
  ): readonly IAutoMovieMotionHumanColliders.IExternal[] {
    const set: readonly IAutoMovieMotionHumanColliders.IExternal[] =
      goal.clearExternal ?? NONE_EXTERNAL;
    return grownSet(EXTERNAL, set, goal.clearance ?? 0);
  }
}

/*
 * The empty sets a goal without colliders reads.
 */
const NONE_PLACED: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [];
const NONE_EXTERNAL: readonly IAutoMovieMotionHumanColliders.IExternal[] = [];

/*
 * Grown sets kept per source set and clearance, so a goal's grown set is built
 * once and read by identity; a source set no goal holds any more is released.
 */
const PLACED: WeakMap<
  readonly IAutoMovieMotionHumanColliders.IPlaced[],
  Map<number, readonly IAutoMovieMotionHumanColliders.IPlaced[]>
> = new WeakMap();
const EXTERNAL: WeakMap<
  readonly IAutoMovieMotionHumanColliders.IExternal[],
  Map<number, readonly IAutoMovieMotionHumanColliders.IExternal[]>
> = new WeakMap();

/*
 * A set of framed colliders grown by a clearance, built once per set and
 * clearance; the set itself for no clearance.
 */
function grownSet<T extends IAutoMovieMotionHumanColliders.IFramed>(
  memo: WeakMap<readonly T[], Map<number, readonly T[]>>,
  set: readonly T[],
  by: number,
): readonly T[] {
  if (!(by > 0) || set.length === 0) return set;
  let byClearance: Map<number, readonly T[]> | undefined = memo.get(set);
  if (byClearance === undefined) {
    byClearance = new Map();
    memo.set(set, byClearance);
  }
  let grownOne: readonly T[] | undefined = byClearance.get(by);
  if (grownOne === undefined) {
    grownOne = set.map(
      (framed: T): T => ({
        ...framed,
        shapes: framed.shapes.map(
          (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape =>
            grown(shape, by),
        ),
      }),
    );
    byClearance.set(by, grownOne);
  }
  return grownOne;
}

/*
 * A shape grown by a distance, containing its Minkowski sum with a ball of that
 * radius.
 */
function grown(
  shape: IAutoMoviePhysicalShape,
  by: number,
): IAutoMoviePhysicalShape {
  switch (shape.kind) {
    case "sphere":
    case "capsule":
      return { ...shape, radius: shape.radius + by };
    case "box":
      return {
        ...shape,
        halfExtents: {
          x: shape.halfExtents.x + by,
          y: shape.halfExtents.y + by,
          z: shape.halfExtents.z + by,
        },
      };
    case "hull": {
      // A convex body holding a ball of radius rho about a centre, scaled
      // about that centre by 1 + by / rho, contains its sum with a ball of
      // radius by. Rho is the least distance from the centre to a face plane.
      const faces: IAutoMoviePhysicalHullFaces.IHull =
        AutoMovieEnginePhysics.physicalShapeHull(shape);
      const rho: number = Math.min(
        ...faces.faces.map(
          (face: IAutoMoviePhysicalHullFaces.IFace): number =>
            face.offset - AutoMovieEngineVector3.dot(face.normal, faces.centre),
        ),
      );
      // A hull with no volume (no faces, or its centre on a face) has no
      // inner ball to scale by; its bounding sphere about its centre, grown,
      // stands in.
      if (!(rho > 1e-9))
        return {
          id: shape.id,
          material: shape.material,
          transform: {
            position: AutoMovieEngineVector3.add(
              shape.transform.position,
              AutoMovieEngineQuaternion.rotateVector(
                shape.transform.rotation,
                faces.centre,
              ),
            ),
            rotation: shape.transform.rotation,
          },
          kind: "sphere",
          radius: faces.radius + by,
        };
      const scale: number = 1 + by / rho;
      const { hull: _faces, ...rest } = shape;
      const points: IAutoMovieVector3[] = shape.points.map(
        (p: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            faces.centre,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(p, faces.centre),
              scale,
            ),
          ),
      );
      return {
        ...rest,
        points,
        // Every posed query of this grown shape can share its local geometry.
        hull: AutoMovieEnginePhysicalHullFaces.build(points),
      };
    }
  }
}
