import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanColliderDistanceShape,
  prepareHumanPlacedColliderDistance,
} from "./HumanColliderDistance";
import { prepareHumanColliderPlacementPlace } from "./prepareHumanColliderPlacementPlace";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";

type IShapes = readonly ReturnType<typeof prepareHumanColliderDistanceShape>[];

type IDistance = (
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  taper?: readonly [number, number],
  widest?: number,
) => IAutoMovieMotionHumanColliders.IDistance;

/*
 * Keep each body's segment geometry with its placement, even when missing
 * bones leave some segments out.
 */
export function prepareHumanColliderDistanceBody(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IDistance {
  const place = prepareHumanColliderPlacementPlace(
    body.colliders.segments,
    ({ shapes }): IShapes => shapes.map(prepareHumanColliderDistanceShape),
  );
  return (bones: IAutoMovieResolvedBones): IDistance =>
    prepareDistance(place(bones));
}

/*
 * Distance queries on a placement whose shapes are first given with its pose.
 */
export function prepareHumanColliderDistance(
  placements: readonly IAutoMovieMotionHumanColliders.IPlaced[],
): IDistance {
  return prepareDistance(
    placements.map((placement): IHumanColliderPlacementPlaced<IShapes> => ({
      ...placement,
      prepared: placement.shapes.map(prepareHumanColliderDistanceShape),
    })),
  );
}

function prepareDistance(
  placements: readonly IHumanColliderPlacementPlaced<IShapes>[],
): IDistance {
  const distance = prepareHumanPlacedColliderDistance(
    placements,
    (metres, bone): IAutoMovieMotionHumanColliders.IDistance => ({
      distance: metres,
      bone,
    }),
  );
  return (
    a,
    b,
    taper,
    widest = taper === undefined ? 0 : Math.max(taper[0], taper[1]),
  ) => distance(a, b, taper, widest);
}
