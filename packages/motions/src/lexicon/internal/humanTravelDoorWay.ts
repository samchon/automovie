import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanTravelDoor,
  IAutoMovieMotionObstacleAperture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * The way through a door: the named obstacle's named opening (its only one when
 * none is named), and the level direction through it at right angles to its
 * width, away from where the walker stands.
 * Parameter obstacles: The performance's obstacles.
 * Parameter params: The obstacle and opening to pass through.
 * Returns: The obstacle, its opening, the way out and points along it, by where
 * the walker stands, world metres.
 * When the performance has no such obstacle, the
 * obstacle has no such opening, or several openings and none is named.
 */
export function prepareHumanTravelDoorWay(
  obstacles: readonly IAutoMovieMotionHumanObstacle[],
  params: Pick<IAutoMovieMotionHumanTravelDoor.IParams, "through" | "aperture">,
): (here: IAutoMovieVector3) => humanTravelDoorWay.IWay {
  const obstacle: IAutoMovieMotionHumanObstacle | undefined = obstacles.find(
    (o: IAutoMovieMotionHumanObstacle): boolean => o.subject === params.through,
  );
  const openings: readonly IAutoMovieMotionObstacleAperture[] =
    obstacle?.apertures ?? [];
  const opening: IAutoMovieMotionObstacleAperture | undefined =
    params.aperture === undefined
      ? openings.length === 1
        ? openings[0]
        : undefined
      : openings.find(
          (a: IAutoMovieMotionObstacleAperture): boolean =>
            a.id === params.aperture,
        );
  if (obstacle === undefined || opening === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: obstacle === undefined ? "through" : "aperture",
      value:
        obstacle === undefined ? params.through : (params.aperture ?? null),
      feasible: {
        kind: "alternatives",
        values:
          obstacle === undefined
            ? obstacles.map(
                (o: IAutoMovieMotionHumanObstacle): string => o.subject,
              )
            : openings.map(
                (a: IAutoMovieMotionObstacleAperture): string => a.id,
              ),
      },
      reason:
        obstacle === undefined
          ? `the performance has no obstacle ${params.through}`
          : params.aperture === undefined
            ? `${params.through} has ${openings.length} openings, and none was named`
            : `${params.through} has no opening ${params.aperture}`,
      fix: "name an obstacle of the performance and one of its openings",
    });
  const { at, across }: IAutoMovieMotionObstacleAperture = opening;
  return (here) => {
    const side: number =
      (at.x - here.x) * -across.z + (at.z - here.z) * across.x >= 0 ? 1 : -1;
    const out: IAutoMovieVector3 = {
      x: -across.z * side,
      y: 0,
      z: across.x * side,
    };
    return {
      obstacle,
      opening,
      out,
      along: (metres: number): IAutoMovieVector3 => ({
        x: at.x + out.x * metres,
        y: 0,
        z: at.z + out.z * metres,
      }),
    };
  };
}

/*
 * The way through a door.
 */
export namespace humanTravelDoorWay {
  /*
   * The way through an opening.
   */
  export interface IWay {
    /*
     * The obstacle passed through.
     */
    obstacle: IAutoMovieMotionHumanObstacle;

    /*
     * Its opening.
     */
    opening: IAutoMovieMotionObstacleAperture;

    /*
     * The level way through, unit, away from the walker.
     */
    out: IAutoMovieVector3;

    /*
     * A floor point on the way, from the opening's middle.
     * Parameter metres: Distance along the way; negative before the sill.
     * Returns: The floor point, world metres.
     */
    along(metres: number): IAutoMovieVector3;
  }
}
