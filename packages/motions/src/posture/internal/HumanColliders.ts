import { AutoMovieEnginePhysicalShapeRay } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "./HumanColliderPlacement";
import { prepareHumanColliderDistance } from "./prepareHumanColliderDistance";

/*
 * Query varying world segments and rays against one unchanged posed body
 * during a synchronous contact operation. Release the reader with that
 * operation; changed bones/profile geometry require a new reading.
 */
export function prepareHumanCollidersReading(
  body: IAutoMovieMotionHumanBody,
): (bones: IAutoMovieResolvedBones) => IReadingResult {
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  const distance: ReturnType<typeof prepareHumanColliderDistance> =
    prepareHumanColliderDistance(body.colliders.segments);
  return (bones: IAutoMovieResolvedBones): IReadingResult => {
  const placements: ReturnType<typeof place> = place(bones);
  const segment: IReadingResult["segment"] = distance(placements);
  return {
    segment,
    cast: (
      from: IAutoMovieVector3,
      direction: IAutoMovieVector3,
      reach: number,
    ): IAutoMovieMotionHumanColliders.IHit | undefined => {
      const hit = AutoMovieEnginePhysicalShapeRay.cast(
        (
          point: IAutoMovieVector3,
        ): IAutoMovieMotionHumanColliders.IDistance => segment(point, point),
        from,
        direction,
        reach,
      );
      return hit === undefined
        ? undefined
        : { point: hit.point, normal: hit.normal, bone: hit.sample.bone };
    },
  };
  };
}

interface IReadingResult {
  segment: (
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    taper?: readonly [number, number],
  ) => IAutoMovieMotionHumanColliders.IDistance;
  cast: (
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
  ) => IAutoMovieMotionHumanColliders.IHit | undefined;
}
