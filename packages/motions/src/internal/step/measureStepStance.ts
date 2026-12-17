import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import type { IReachDisc } from "../reach-placement/prepare-human-reach-leg-shift/IReachDisc";
import { nearestInDisc } from "../reach-placement/prepare-human-reach-leg-shift/nearestInDisc";
import { nearestInDiscs } from "../reach-placement/prepare-human-reach-leg-shift/nearestInDiscs";
import { reachDisc } from "../reach-placement/prepare-human-reach-leg-shift/reachDisc";
import { UP } from "../reference-frames/UP";
import type { INeed } from "./INeed";

/** Translate the measured limb roots together, without an implicit trunk lean. */
export function measureStepStance(
  context: IAutoMovieMotionHumanActionContext,
  needs: readonly INeed[],
  candidates: IAutoMovieMotionHumanStep.IStanceProps["candidates"],
): IAutoMovieResult<IAutoMovieMotionHumanStep.IStance, IAutoMovieMotionError, null> {
  const { root, yaw } = context.entry.posture;
  const longest: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.length",
  }).value;
  function covers(position: IAutoMovieVector3): boolean {
    const move: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      position,
      root,
    );
    return AutoMovieCoreVector3.length(move) <= longest && needs.every((
      need: INeed,
    ): boolean => {
      const joint = need.carried ? need.root : AutoMovieCoreVector3.add(need.root, move);
      const delta = AutoMovieCoreVector3.subtract(joint, need.target);
      const squared = AutoMovieCoreVector3.dot(delta, delta);
      // A sphere at tangency can round onto its radius after sqrt even
      // when its squared distance exceeds the square of that radius.
      return squared <= need.reach ** 2 && Math.hypot(delta.x, delta.y, delta.z) <= need.reach;
    });
  }
  function nearest(): IAutoMovieVector3 | undefined {
    const discs: IReachDisc[] = [];
    for (const need of needs) {
      if (need.carried) {
        if (AutoMovieCoreVector3.distance(need.root, need.target) > need.reach)
          return undefined;
        continue;
      }
      const disc = reachDisc(need.root, need.target, need.reach);
      if (disc === undefined) return undefined;
      discs.push(disc);
    }
    if (discs.length === 0) return root;
    discs.sort((a: IReachDisc, b: IReachDisc): number =>
      a.center.x - b.center.x || a.center.z - b.center.z || a.radius - b.radius,
    );
    // A boundary point can round outwards when added to the world root.
    // Retry just inside by a coordinate rounding allowance, verifying the
    // actual returned displacement against every original sphere both times.
    const scale: number = Math.max(Math.abs(root.x), Math.abs(root.z), longest,
      ...needs.map((need: INeed): number =>
        Math.max(Math.abs(need.root.x), Math.abs(need.root.z), need.reach)));
    for (const inset of [0, 4 * Number.EPSILON * scale]) {
      const adjusted = inset === 0
        ? discs
        : discs.map(
            (disc: IReachDisc): IReachDisc => ({
              center: disc.center,
              radius: Math.max(0, disc.radius - inset),
            }),
          );
      const shift: IAutoMovieVector3 | undefined = adjusted.length === 1
        ? nearestInDisc(adjusted[0]!)
        : nearestInDiscs(adjusted[0]!, adjusted[1]!, ...adjusted.slice(2));
      if (shift === undefined) return undefined;
      const placed: IAutoMovieVector3 = AutoMovieCoreVector3.add(root, shift);
      if (covers(placed)) return placed;
    }
    return undefined;
  }
  const position: IAutoMovieVector3 | undefined = covers(root)
    ? root
    : candidates.includes("step")
      ? nearest()
      : undefined;
  if (position !== undefined)
    for (const candidate of candidates) {
      if (candidate === "stay" && position !== root) continue;
      const rotation = AutoMovieCoreQuaternion.prepareAxisAngle(UP)(yaw);
      return {
        success: true,
        value: { candidate, root: { position, rotation } },
      };
    }
  return humanValidationFailure(context, [{
    kind: "reach",
    axis: "goals",
    value: needs.length,
    reason: `no candidate of ${candidates.join(", ")} brings every goal within reach`,
    fix: "add a candidate, move the goals nearer, or plan a travel first",
  }], 0, root);
}
