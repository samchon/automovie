import { AutoMovieCoreFilmTolerance } from "@automovie/core";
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
import { preparePickUpBend } from "../../pickup/preparePickUpBend";
import { preparePickUpExcursion } from "../../pickup/preparePickUpExcursion";
import { preparePickUpRates } from "../../pickup/preparePickUpRates";
import { projectPickUpContacts } from "../../pickup/projectPickUpContacts";
import { HUMAN_CLEARANCE_ROUNDS } from "../../pose-clearance/HUMAN_CLEARANCE_ROUNDS";

/**
 * Clear a free approach or return without changing the grasp or its clock.
 * A straight wrist path can pull the elbow through the trunk between two
 * clear keys. Fit the wrist offset and its two flank durations together.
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
    const next = arm === track
      ? part
      : {
          ...part,
          tracks: part.tracks.map((row) => row === track ? arm : row),
        };
    const sample = AutoMovieMotionHumanEvaluator.prepareRead(body, {
      ...next,
      tracks: orderHumanTracks(next.tracks, next.inputs),
      end: track.end,
      interrupts: {},
    });
    function bones(time: number) {
      return body.poseResolution.resolveMap(
        display(sample(time, [], undefined, base)),
      );
    }
    function depth(
      time: number,
      rows?: Map<number, number>,
      offset: number = 0,
    ): number {
      let worst = 0;
      for (const pair of within(place(bones(time)), [])) {
        if (pair.depth > 0)
          rows?.set(offset + pair.index, pair.depth - HUMAN_ARM_TRAJECTORY_DEPTH);
        worst = Math.max(worst, pair.depth);
      }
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
    return { arm, next, depth, coordinates };
  }
  let current = trial(track);
  for (
    const [from, to] of
    [
      [track.start, capture],
      [release, track.end],
    ] as const
  ) {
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
    // As in TrajOpt, accumulate violated time / pair rows, retaining a
    // previously active witness when a different pair becomes limiting.
    const checks = grid.slice(1).flatMap((t, i) => [(t + grid[i]!) / 2, t]);
    const witnesses = new Set<number>([peak]);
    const source = current.arm.position;
    const h = AutoMovieCoreFilmTolerance.REFINEMENT;
    const limit = preparePickUpExcursion(from, peak, to).travel(
      "position",
      source,
    );
    if (!(limit > 0 && Number.isFinite(limit))) continue;
    const cap = body.measure.forearmRadius / h;
    const step = Math.min(peak - from, to - peak) * Math.min(0.5, h / limit);
    // A time displacement in these units changes the pulse by at most the
    // scale of a spatial probe. The summit stays strictly inside the span.
    const parameters = [0, 0, 0, 0];
    let checkRates = false;
    function probe(values: readonly number[], inspect: boolean) {
      const summit = peak + values[3]! * step;
      if (!(summit > from && summit < to)) return undefined;
      const excursion = preparePickUpExcursion(from, summit, to);
      const bend = preparePickUpBend(source, from, summit, to, false);
      const change = excursion.prepare("position", source, bend);
      const displacement = values.slice(0, 3).map((value) => value * h);
      const rows = new Map<number, number>();
      const position = change(displacement, (excess) => {
        rows.set(-1, excess(bend(displacement)));
      });
      const candidate = trial({
        ...current.arm,
        position: position ?? bend(displacement),
      });
      let offset = 0;
      let clear = true;
      for (const time of witnesses) {
        if (candidate.depth(time, rows, offset) > HUMAN_ARM_TRAJECTORY_DEPTH)
          clear = false;
        offset += count * count;
      }
      if (inspect && clear && position !== undefined) {
        for (const time of checks) {
          if (witnesses.has(time)) continue;
          const contacts = new Map<number, number>();
          if (
            candidate.depth(time, contacts, offset) >
            HUMAN_ARM_TRAJECTORY_DEPTH
          ) {
            witnesses.add(time);
            for (const [index, value] of contacts) rows.set(index, value);
            offset += count * count;
            clear = false;
          }
        }
        if (clear) checkRates = true;
      }
      if (checkRates) {
        const rates = preparePickUpRates(
          from,
          peak,
          to,
          current.coordinates,
          current.arm,
          summit,
        );
        if (
          !rates(candidate.coordinates, (excess) => rows.set(-2, excess(candidate.coordinates)))
        )
          clear = false;
      }
      return {
        rows,
        accepted: inspect && clear && position !== undefined
          ? candidate
          : undefined,
      };
    }
    for (let pass = 0; pass <= HUMAN_CLEARANCE_ROUNDS; ++pass) {
      const centre = probe(parameters, true);
      if (centre === undefined) break;
      if (centre.accepted !== undefined) {
        current = centre.accepted;
        break;
      }
      if (pass === HUMAN_CLEARANCE_ROUNDS) break;
      const samples: Map<number, number>[] = [];
      for (let axis = 0; axis < parameters.length; ++axis)
        for (const sign of [-1, 1]) {
          const point = parameters.slice();
          point[axis] = point[axis]! + sign;
          samples.push(probe(point, false)?.rows ?? centre.rows);
        }
      const correction = projectPickUpContacts(centre.rows, samples, cap);
      if (correction === undefined) break;
      const norm = Math.hypot(...correction);
      if (!(norm > 0 && Number.isFinite(norm))) break;
      const scale = Math.min(1, cap / norm);
      for (let axis = 0; axis < parameters.length; ++axis)
        parameters[axis] = parameters[axis]! + scale * correction[axis]!;
    }
  }
  return current.next;
}
