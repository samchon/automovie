import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareDirectPostureBones } from "../body-kinematics/prepareDirectPostureBones";
import { prepareEnteringParts } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringParts";
import { prepareEnteringReadings } from "../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareEnteringReadings";
import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";

const torso: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
];

/**
 * A pull can spend only the space between the two torsos. Keep the angle,
 * direction and clock, and fit one free pelvis distance for the whole give.
 * The observed bases already include the planted feet. Read the partner
 * once per change key, outside the search over our own displacement.
 */
export function fitPullTravel(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  keys: IHumanChangeKey[],
  requested: number,
  trials: ReadonlyMap<number, (shift: number) => IAutoMovieMotionHumanPosture>,
): void {
  if (subject === context.subject || !Number.isFinite(requested)) return;
  const partner = context.performer(subject);
  const own = profile(context.body);
  const other = profile(partner.body);
  if (!own.model.parts.length || !other.model.parts.length) return;
  const read = partner.prepareBones(torso);
  const bones = prepareDirectPostureBones(context.body, torso);
  const forward = prepareEnteringReadings(own.model, other.model);
  const reverse = prepareEnteringReadings(other.model, own.model);
  const samples = Array.from(trials, ([i, project]) => ({
    key: keys[i]!,
    project,
    frame: other.at(read(context.offset + keys[i]!.time)),
  }));
  const { SELF, REFINEMENT } = AutoMovieCoreFilmTolerance;
  function attempt(
    distance?: number,
  ): IAutoMovieMotionHumanPosture[] | undefined {
    const limit = distance === undefined ? SELF : SELF - REFINEMENT;
    const trial: IAutoMovieMotionHumanPosture[] = [];
    for (const { key, frame, project } of samples) {
      const changed = distance === undefined ? key.changed : project(distance);
      const placed = own.at(bones(changed));
      if (forward(placed, frame).some(({ depth }) => depth > limit) ||
          reverse(frame, placed).some(({ depth }) => depth > limit)) return undefined;
      trial.push(changed);
    }
    return trial;
  }
  if (attempt() !== undefined) return;
  // Leave one interpolation resolution between a repaired key and the
  // film limit. If even a stationary pelvis is blocked, keep the original
  // action for the partner audit rather than silently losing the lean.
  let best = attempt(0);
  if (best === undefined) return;
  let low = 0;
  let high = requested;
  while (high - low > REFINEMENT) {
    const middle = (low + high) / 2;
    const trial = attempt(middle);
    if (trial !== undefined) {
      low = middle;
      best = trial;
    } else high = middle;
  }
  for (const [i, { key }] of samples.entries()) key.changed = best[i]!;
}

function profile(body: IAutoMovieMotionHumanBody) {
  const parts = body.tangle.parts.filter(({ bone }) => torso.includes(bone));
  const frame = prepareEnteringParts(parts);
  const place = prepareHumanCollidersPlaced(body, torso);
  return {
    model: { ...body.tangle, parts },
    at: (bones: IAutoMovieResolvedBones) => frame(place(bones)),
  };
}
