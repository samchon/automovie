import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator } from "../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { prepareEncodeHumanArm } from "../../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmSetup } from "../../arm-trajectory/kinematics/prepareHumanArmSetup";
import { readHumanArmFrameGrid } from "../../arm-trajectory/readHumanArmFrameGrid";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import { prepareWithin } from "../../collider-audit/auto-movie-motion-human-audit-tangle-margin/prepareWithin";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { orderHumanTracks } from "../../part-composition/orderHumanTracks";
import { preparePickUpExcursion } from "../../pickup/preparePickUpExcursion";
import { preparePickUpRates } from "../../pickup/preparePickUpRates";

/**
 * Clear a free approach or return without changing the grasp or its clock.
 * A straight wrist path can pull the elbow through the trunk between two
 * clear keys. Bend only that interval along the actor's shoulder line.
 * The excursion has zero offset, velocity and acceleration at both joins.
 */
export function repairPinchTransport(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  base: IAutoMovieMotionHumanPosture,
  display: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose,
  part: IAutoMovieMotionHumanPreparedPart,
  track: IAutoMovieMotionHumanPreparedLimb,
  capture: number,
  release: number,
): IAutoMovieMotionHumanPreparedPart {
  const place = prepareHumanColliderPlacement(body);
  const count = body.tangle.parts.length;
  const moving = body.tangle.arms[side];
  const within = prepareWithin(body.tangle, [], (index) =>
    moving[Math.floor(index / count)] === true || moving[index % count] === true,
  );
  let encode: ReturnType<typeof prepareEncodeHumanArm> | undefined;
  function trial(arm: IAutoMovieMotionHumanPreparedLimb) {
    const next = arm === track ? part : {
      ...part,
      tracks: part.tracks.map((row) => row === track ? arm : row),
    };
    const sample = AutoMovieMotionHumanEvaluator.prepareRead(body, {
      ...next, tracks: orderHumanTracks(next.tracks, next.inputs), end: track.end, interrupts: {},
    });
    function bones(time: number) {
      return body.poseResolution.resolveMap(display(sample(time, [], undefined, base)));
    }
    function depth(time: number): number {
      let worst = 0;
      for (const pair of within(place(bones(time)), []))
        worst = Math.max(worst, pair.depth);
      return worst;
    }
    function coordinates(time: number): number[] {
      const { joints } = sample(time, [], undefined, base);
      encode ??= prepareEncodeHumanArm(prepareHumanArmSetup(body, side));
      return encode({
        upper: joints[`${side}UpperArm`] ?? [0, 0, 0],
        lower: joints[`${side}LowerArm`] ?? [0, 0, 0],
        hand: joints[`${side}Hand`] ?? [0, 0, 0],
      });
    }
    return { arm, next, bones, depth, coordinates };
  }
  let current = trial(track);
  for (const [from, to] of [[track.start, capture], [release, track.end]] as const) {
    if (from >= to) continue;
    const grid = readHumanArmFrameGrid(from, (from + to) / 2, to);
    let peak = from;
    let worst = AutoMovieCoreFilmTolerance.SELF;
    for (const t of grid.slice(1, -1)) {
      const depth = current.depth(t);
      if (depth > worst) {
        peak = t;
        worst = depth;
      }
    }
    if (peak === from) continue;
    const bones = current.bones(peak);
    const lateral = AutoMovieCoreVector3.normalize(AutoMovieCoreVector3.subtract(
      bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
      bones[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
    ));
    const excursion = preparePickUpExcursion(from, peak, to);
    const source = current.arm.position;
    const change = excursion.prepare("position", source);
    const rates = preparePickUpRates(from, peak, to, current.coordinates, current.arm);
    // One swivel step sweeps this arc length at the wrist. The free
    // transfer and its speed limit bound the search in either direction.
    const step = body.measure.forearm * excursion.step;
    const limit = excursion.travel("position", source);
    if (!(step > 0) || !Number.isFinite(limit)) continue;
    const checks = grid.slice(1).flatMap((t, i) => [(t + grid[i]!) / 2, t]);
    search: for (let distance = step; distance <= limit; distance += step)
      for (const sign of [-1, 1]) {
        const { x, y, z } = AutoMovieCoreVector3.scale(lateral, sign * distance);
        const position = change([x, y, z]);
        if (position === undefined) continue;
        const candidate = trial({ ...current.arm, position });
        if (candidate.depth(peak) > HUMAN_ARM_TRAJECTORY_DEPTH ||
            checks.some((t) => t !== peak && candidate.depth(t) > HUMAN_ARM_TRAJECTORY_DEPTH) ||
            !rates(candidate.coordinates))
          continue;
        current = candidate;
        break search;
      }
  }
  return current.next;
}
