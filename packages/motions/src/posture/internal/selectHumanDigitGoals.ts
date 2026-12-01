import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { readHumanDigitBones } from "./readHumanDigitBones";
import { HUMAN_POSTURE_DIGITS } from "./HUMAN_POSTURE_DIGITS";

/*
 * Select independent world digit goals that can change requested bone frames.
 * Attached, contact or unsupported goals keep the complete original request;
 * an attached goal can depend on another fitted digit and keeps the order.
 * The body is the unchanged canonical producer's rig/surface snapshot.
 */
export function selectHumanDigitGoals(
  body: IAutoMovieMotionHumanBody,
  digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]>,
  requested: readonly AutoMovieHumanoidBone[],
): NonNullable<IAutoMovieMotionHumanPosture["digits"]> {
  try {
    // The requested bones and every ancestor of one, each once.
    const ancestors: AutoMovieHumanoidBone[] = [];
    for (const bone of requested) {
      let current: AutoMovieHumanoidBone | null | undefined = bone;
      while (
        current !== undefined &&
        current !== null &&
        !ancestors.includes(current)
      ) {
        ancestors.push(current);
        current = readHumanBone(body, current)?.parent;
      }
    }
    const selected: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    let omitted: boolean = false;
    for (const digit of HUMAN_POSTURE_DIGITS) {
      const goal: IAutoMovieHumanDigitGoal | undefined = digits[digit];
      if (goal === undefined) continue;
      if (
        goal.on !== undefined ||
        goal.contact !== undefined ||
        (goal.normal !== undefined &&
          Math.hypot(goal.normal.x, goal.normal.y, goal.normal.z) === 0)
      )
        return digits;
      const side: AutoMovieHumanSide = digit.startsWith("left")
        ? "left"
        : "right";
      const name: string = digit.slice(side.length);
      const chain: readonly AutoMovieHumanoidBone[] = readHumanDigitBones(
        side,
        name,
      );
      if (
        chain.some(
          (bone: AutoMovieHumanoidBone): boolean =>
            !body.topology.reachableBones.includes(bone),
        )
      )
        return digits;

      // The same closed digit/surface/side product the digit fit
      // (`fitHumanDigits`) uses names its canonical region.
      const key: AutoMovieHumanoidRegion =
        `${name.toLowerCase()}${goal.surface === "tip" ? "Tip" : "Pad"}${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion;
      const region: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
        body.surfaces.regions[key];
      if (
        region === undefined ||
        !body.topology.reachableBones.includes(region.bone)
      )
        return digits;
      if (
        chain.some((bone: AutoMovieHumanoidBone): boolean =>
          ancestors.includes(bone),
        )
      )
        selected[digit] = goal;
      else omitted = true;
    }
    return omitted ? selected : digits;
  } catch {
    return digits;
  }
}
