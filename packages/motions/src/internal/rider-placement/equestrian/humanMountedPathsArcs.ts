import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMountedSeatsContext } from "./HumanMountedSeats";
import { humanMountedPathsRested } from "./humanMountedPathsRested";
import { HUMAN_MOUNTED_PATHS_RISE } from "./HUMAN_MOUNTED_PATHS_RISE";

/**
 * The feet that swing over the carrier into each figure: a foot whose
 * straight way to its next place would pass through the carrier's colliders
 * passes instead through a point above the higher end, `RISE` thighs up,
 * midway along; a foot kept on the same stirrup, or planted on its ball at
 * the same place at both ends (`rested`), stays on it.
 * Parameter seats: The seats' context, for the body and the colliders.
 * Parameter entry: The entered posture in the carrier frame.
 * Parameter keys: Each figure's key posture.
 * Parameter figures: The figures.
 * Parameter planted: Whether each entry foot stands on something.
 * Returns: For each figure, the waypoint of each foot that swings.
 */
export function humanMountedPathsArcs(
  seats: IHumanMountedSeatsContext,
  entry: IAutoMovieMotionHumanPosture,
  keys: readonly IAutoMovieMotionHumanPosture[],
  figures: readonly IAutoMovieMotionHumanMounted.IFigure[],
  planted: Readonly<Record<AutoMovieHumanSide, boolean>>,
): Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>[] {
  const m: IAutoMovieMotionHumanBody["measure"] = seats.body.measure;
  return keys.map(
    (
      key: IAutoMovieMotionHumanPosture,
      i: number,
    ): Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> => {
      const out: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
      for (const side of ["left", "right"] as const) {
        const left: boolean = side === "left";
        const earlier: IAutoMovieMotionHumanPosture =
          i === 0 ? entry : keys[i - 1]!;
        const a: IAutoMovieVector3 | undefined = (
          left ? earlier.limbs.leftLeg : earlier.limbs.rightLeg
        )?.point;
        const b: IAutoMovieVector3 | undefined = (
          left ? key.limbs.leftLeg : key.limbs.rightLeg
        )?.point;
        const was: string | undefined =
          i === 0
            ? planted[side]
              ? left
                ? figures[0]!.supports?.leftFoot
                : figures[0]!.supports?.rightFoot
              : undefined
            : left
              ? figures[i - 1]!.supports?.leftFoot
              : figures[i - 1]!.supports?.rightFoot;
        if (
          a === undefined ||
          b === undefined ||
          AutoMovieEngineVector3.distance(a, b) < 1e-6 ||
          (was !== undefined &&
            was ===
              (left
                ? figures[i]!.supports?.leftFoot
                : figures[i]!.supports?.rightFoot)) ||
          humanMountedPathsRested(i === 0 ? entry : keys[i - 1]!, key, side) !== undefined
        )
          continue;
        const chord: (ratio: number) => IAutoMovieVector3 =
          AutoMovieEngineVector3.prepareLerp(a, b);
        let clear: boolean = true;
        for (let k: number = 0; k < 4 && clear; ++k)
          clear =
            seats.clear(chord(k / 4), chord((k + 1) / 4)) >= m.shankRadius;
        if (!clear)
          out[side] = {
            x: b.x,
            y: Math.max(a.y, b.y) + HUMAN_MOUNTED_PATHS_RISE * m.thigh,
            z: (a.z + b.z) / 2,
          };
      }
      return out;
    },
  );
}
