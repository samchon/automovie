import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The foot that sets off, so its first footprint never lands across the foot
 * it leaves standing: the foot further behind leads, unless its footprint
 * would land past the other foot's line, which on a sharp turn toward the
 * standing foot's side is a crossover through the stance leg; then the other
 * foot leads, the step turn a turn is taken with, the turning foot moving
 * first (Hase and Stein 1999).
 *
 * @param lateral How far either side of the way a first footprint lies,
 * metres.
 * @returns The lead, by the foot further behind along the way, the lead a
 * straight walk takes; each foot's ankle before the walk, world metres; each
 * foot's facing before the walk, degrees; the way's point under the first
 * footprint, world metres; and the first footprint's facing, degrees.
 */
export function prepareWalkHeadingUncrossed(
  lateral: number,
): (
  behind: AutoMovieHumanSide,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  facings: Record<AutoMovieHumanSide, number>,
  way: IAutoMovieVector3,
  heading: number,
) => AutoMovieHumanSide {
  return (behind, ankles, facings, way, heading) => {
    // A footprint lies `lateral` to its side of the way, along the heading's `+X`.
    const turn: number = (heading * Math.PI) / 180;
    function crosses(side: AutoMovieHumanSide): boolean {
      const left: boolean = side === "left";
      const x: number = (left ? 1 : -1) * lateral;
      const stance: IAutoMovieVector3 = left ? ankles.right : ankles.left;
      const swinging: IAutoMovieVector3 = left ? ankles.left : ankles.right;
      const yaw: number =
        ((left ? facings.right : facings.left) * Math.PI) / 180;
      // The standing foot's right, `+X` turned by its facing's yaw.
      const right: IAutoMovieVector3 = {
        x: -Math.cos(yaw),
        y: 0,
        z: Math.sin(yaw),
      };
      function across(point: IAutoMovieVector3): number {
        return (
          (point.x - stance.x) * right.x + (point.z - stance.z) * right.z
        );
      }
      return (
        across(swinging) *
          across({
            x: way.x + x * Math.cos(turn),
            y: 0,
            z: way.z - x * Math.sin(turn),
          }) <
        0
      );
    }
    const other: AutoMovieHumanSide = behind === "left" ? "right" : "left";
    return crosses(behind) && !crosses(other) ? other : behind;
  };
}
