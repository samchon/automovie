import type { AutoMovieBodySide, IAutoMovieStagingNumber } from "@automovie/interface";

import type { IShown } from "../expression/IShown";
import { SIDES } from "./SIDES";

/**
 * Degrees by which the limbs of one side or of both are bent, as values of their joints. 0 is the
 * straight joint of a body that stands. A hip bends as the thigh comes up ahead, and an ankle as the
 * toes do.
 */
export function limbsBent<Angle extends IAutoMovieStagingNumber = number>(
  degrees: limbsBent.IDegrees<Angle>,
  sides: readonly AutoMovieBodySide[] = SIDES,
): IShown<Angle> {
  return Object.fromEntries(
    sides.flatMap((side) =>
      (Object.keys(JOINTS) as limbsBent.Joint[]).flatMap((joint) => {
        const value: Angle | undefined = degrees[joint];
        return value === undefined
          ? []
          : [[`${side}${JOINTS[joint]}.flexion`, value] as const];
      }),
    ),
  );
}
export namespace limbsBent {
  export type Joint = keyof typeof JOINTS;
  export type IDegrees<Angle extends IAutoMovieStagingNumber = number> = Readonly<Partial<Record<Joint, Angle>>>;
}

const JOINTS = {
  hip: "UpperLeg",
  knee: "LowerLeg",
  ankle: "Foot",
  elbow: "LowerArm",
} as const;
