import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { putDownTargetRigid } from "./putDownTargetRigid";

/**
 * Refuse malformed frames before rigid composition can normalize them.
 */
export function preparePutDownTargetRequireRigid(
  name: string,
): (frame: IAutoMovieRigidTransform, t: number) => void {
  return (frame: IAutoMovieRigidTransform, t: number): void => {
    if (!putDownTargetRigid(frame))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "onto",
        value: name,
        reason: `${name} has a non-rigid frame at ${t} s`,
        fix: "give the prop or socket a position and a unit rotation",
      });
  };
}
