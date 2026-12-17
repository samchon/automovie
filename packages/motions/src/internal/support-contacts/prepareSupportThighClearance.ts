import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareWithin } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareWithin";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import { SUPPORT_KEY_BRACED } from "../locomotion/SUPPORT_KEY_BRACED";

/**
 * Fit a single-support swing again only when the thighs cross. The cheap
 * capsule merit omits the thighs, whose neutral surfaces may already touch.
 * Preserve the audit's per-probe and convex reference depths for this pair.
 */
export function prepareSupportThighClearance(body: IAutoMovieMotionHumanBody) {
  const thighs = ["leftUpperLeg", "rightUpperLeg"] as const;
  const model = body.tangle;
  const indices = model.parts.flatMap(({ bone }, i) =>
    bone === thighs[0] || bone === thighs[1] ? [i] : [],
  );
  const audit = prepareWithin(
    {
      parts: indices.map((i) => model.parts[i]!),
      rest: indices.map((i) => model.rest[i]!),
      stance: indices.map((i) => model.stance[i]!),
      related: indices.map((i) => indices.map((j) => model.related[i]![j]!)),
      arms: {
        left: indices.map((i) => model.arms.left[i]!),
        right: indices.map((i) => model.arms.right[i]!),
      },
      baseline: indices.flatMap((i) =>
        indices.map((j) => model.baseline[i * model.parts.length + j]!),
      ),
    },
    [],
  );
  const place = prepareHumanCollidersPlaced(body, thighs);
  const bones = preparePoseBones(body, thighs);
  const resolve = prepareResolveHumanPosture(body, thighs);
  const clear = (posture: IAutoMovieMotionHumanPosture): boolean =>
    audit(place(bones(resolve(posture).pose)), []).every(
      ({ depth }) => depth <= AutoMovieCoreFilmTolerance.SELF,
    );
  let lockRoll: ReturnType<typeof prepareHumanBodyFitFit> | undefined;
  return (
    original: IAutoMovieMotionHumanBodyFitTypes.IResult,
    goals: Parameters<ReturnType<typeof prepareHumanBodyFitFit>>[0],
  ): IAutoMovieMotionHumanBodyFitTypes.IResult => {
    const { posture } = original;
    if (posture.roll === 0 || clear(posture)) return original;
    const fit = lockRoll ??= prepareHumanBodyFitFit(
      { body, variables: SUPPORT_KEY_BRACED }, undefined, "support",
    );
    // Refine towards level in clinical angular resolution. Stop at the
    // first admissible roll. The active limits can change, so do not
    // assume monotonic clearance or interpolate between solved postures.
    const extent = Math.abs(posture.roll);
    const step = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE;
    for (let correction = step;; correction += step) {
      const roll = Math.sign(posture.roll) * Math.max(0, extent - correction);
      const trial = fit({
        ...goals,
        posture: { ...goals.posture, roll },
        start: { ...posture, roll },
      });
      if (trial.feasible && clear(trial.posture)) return trial;
      if (roll === 0) return original;
    }
  };
}
