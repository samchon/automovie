import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanWeaponGirthArmRadii } from "../../compose/internal/humanWeaponGirthArmRadii";
import { prepareHumanWeaponGirth } from "../../compose/internal/prepareHumanWeaponGirth";
import { prepareHumanWeaponPosed } from "../../compose/internal/prepareHumanWeaponPosed";
import { prepareHumanCollidersReading } from "../collider-distance/prepareHumanCollidersReading";
import type { IStrikingClearanceProps } from "./IStrikingClearanceProps";
import type { IStrikingClearanceSample } from "./IStrikingClearanceSample";
import { readStrikingClearance } from "./readStrikingClearance";

/** Read the available distance on the staged line from sampled bodies. */
export function prepareStrikingClearanceAlong(
  props: Omit<IStrikingClearanceProps, "bones" | "others">,
): (
  bones: IAutoMovieResolvedBones,
  others: IAutoMovieResolvedBones,
) => number {
  const radii: ReturnType<typeof humanWeaponGirthArmRadii> =
    humanWeaponGirthArmRadii(props.body);
  const reading: ReturnType<typeof prepareHumanCollidersReading> =
    prepareHumanCollidersReading(props.other);
  const posed: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanWeaponPosed>
  > = {
    left: prepareHumanWeaponPosed(props.body, "left"),
    right: prepareHumanWeaponPosed(props.body, "right"),
  };
  // Each arm capsule's girth along its axis.
  const girths: ReturnType<typeof prepareHumanWeaponGirth>[] = radii.map(
    (radius): ReturnType<typeof prepareHumanWeaponGirth> =>
      prepareHumanWeaponGirth(radius),
  );
  return (
    bones: IAutoMovieResolvedBones,
    others: IAutoMovieResolvedBones,
  ): number => {
    const geometry: ReturnType<typeof reading> = reading(others);
    // Read both arm axes before distance queries so missing frames still fail first.
    const axes: readonly [IAutoMovieVector3[], IAutoMovieVector3[]] = [
      posed.left(bones),
      posed.right(bones),
    ];
    function gap(
      point: IAutoMovieVector3,
      radius: number,
      distance: number,
    ): number {
      return (
        geometry.segment(
          point,
          AutoMovieEngineVector3.add(
            point,
            AutoMovieEngineVector3.scale(props.line, distance),
          ),
        ).distance - radius
      );
    }
    const samples: IStrikingClearanceSample[] = [];
    for (const ends of axes)
      for (let segment: number = 0; segment < radii.length; segment++)
        for (const ratio of SHARES)
          samples.push({
            point: AutoMovieEngineVector3.prepareLerp(
              ends[segment]!,
              ends[segment + 1]!,
            )(ratio),
            radius: girths[segment]!(ratio),
          });
    return readStrikingClearance(samples, gap, props.limit);
  };
}

const SHARES: readonly number[] = [0, 0.5, 1];
