import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareClearedHumanArm } from "../arm-clearance/prepareClearedHumanArm";
import { prepareHumanArmClearing } from "../arm-clearance/prepareHumanArmClearing";
import { prepareDecodeHumanArm } from "../arm-placement/prepareDecodeHumanArm";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { writeHumanArms } from "../arm-targeting/writeHumanArms";
import type { IProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import { prepareHumanArmChainBlend } from "../arm-trajectory/prepareHumanArmChainBlend";
import { prepareHumanArmTrajectoryContactCircle } from "../arm-trajectory/prepareHumanArmTrajectoryContactCircle";
import type { prepareHumanArmTrajectoryContext } from "../arm-trajectory/prepareHumanArmTrajectoryContext";
import { readHumanArmRestInside } from "../arm-trajectory/solver/readHumanArmRestInside";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import { prepareReadHumanLimbSeed } from "../body-kinematics/prepareReadHumanLimbSeed";
import type { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { prepareSupportLimbSeed } from "../locomotion/prepareSupportLimbSeed";
import { HUMAN_TRAVEL_CAR_SAMPLES } from "./HUMAN_TRAVEL_CAR_SAMPLES";

/**
 * Keep the steering grip from its first support through the seated ride handoff.
 *
 * The support keys locate the hand. The bowed spine determines which
 * swivels remain clear at the same wrist position and rotation.
 */
export function prepareSteeringArm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  plan: IAutoMovieMotionHumanActionPlan,
  start: number,
  goal: IAutoMovieHumanLimbGoal & {
    contact: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
  },
  resolve: ReturnType<typeof prepareResolveHumanPosture>,
  bones: IHumanPoseBones,
  reachStart: number,
  context: ReturnType<typeof prepareHumanArmTrajectoryContext>,
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  const hand: number = AutoMovieCoreBoneIndex[`${side}Hand`];
  const left: boolean = side === "left";
  const angles: ReturnType<typeof prepareHumanArmAnglesAngles> =
    prepareHumanArmAnglesAngles(side);
  const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    goal.point,
    AutoMovieCoreQuaternion.rotateVector(goal.rotation, goal.contact),
  );
  function problemAt(pose: IAutoMoviePose, time: number): IProblem {
    return {
      body,
      times: [time],
      bases: [{ pose, others: [] }],
      arms: [
        {
          side,
          rest: angles(pose),
          sites: [
            {
              point,
              contact: goal.contact,
              rotation: goal.rotation,
              freedom: { type: "fixed" },
              disc: 0,
            },
          ],
        },
      ],
      ratio: () => 0,
    };
  }
  function miss(
    pose: IAutoMoviePose,
    time: number,
  ): IAutoMovieMotionError | undefined {
    const wrist: IAutoMovieResolvedBone = bones(pose)[hand]!;
    const gap: number = AutoMovieCoreVector3.distance(
      point,
      AutoMovieCoreVector3.add(
        wrist.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(wrist.worldRotation, goal.contact),
      ),
    );
    const degrees: number = AutoMovieCoreQuaternion.angle(wrist.worldRotation, goal.rotation) * 180 /
      Math.PI;
    if (
      gap <= AutoMovieCoreFilmTolerance.SITE &&
      degrees <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE
    )
      return undefined;
    return toHumanMotionError({
      kind: "reach",
      axis: limb,
      value: gap,
      reason: `the steering grip misses by ${(gap * 1000).toFixed(1)} mm and ${degrees.toFixed(2)} degrees`,
      fix: "place the rim within the seated arm's reach",
    }, time, point);
  }
  type Read = IAutoMovieMotionHumanActionPlan.Read;
  type Model = ReturnType<typeof context>;
  type Sample = ReturnType<typeof resolve>;
  type Key = IAutoMovieResult<IAutoMoviePose, IAutoMovieMotionError, null>;
  type Segment = (t: number) => IAutoMovieSwivelSeed;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const between: ReturnType<typeof prepareSupportLimbSeed> =
    prepareSupportLimbSeed(body, limb);
  const seedOf: ReturnType<typeof prepareReadHumanLimbSeed> = prepareReadHumanLimbSeed(
    body,
    limb,
  );
  const warnings: IAutoMovieMotionError[] = [];
  function held(
    posture: IAutoMovieMotionHumanPosture,
    seed: IAutoMovieSwivelSeed,
  ): IAutoMovieMotionHumanPosture {
    return {
      ...posture,
      limbs: { ...posture.limbs, [limb]: { ...goal, seed } },
    };
  }
  function inspect(
    sample: Sample,
    time: number,
    grip: boolean,
  ): IAutoMovieMotionError | undefined {
    const issue: IAutoMovieMotionError | undefined =
      sample.admission?.success === false
        ? sample.admission.errors[0]
        : undefined;
    if (issue !== undefined)
      return { ...issue, location: { ...issue.location, filmTime: time } };
    const slip: IAutoMovieMotionError | undefined = grip
      ? miss(sample.pose, time)
      : undefined;
    if (slip !== undefined) return slip;
    const frame: IProblem = problemAt(sample.pose, time);
    const hit: IAutoMovieMotionError | undefined = readHumanArmRestInside(
      context(frame),
      frame,
    );
    return hit === undefined
      ? undefined
      : { ...hit, location: { ...hit.location, filmTime: time } };
  }

  // A contact-circle solution in the planner's coordinates has to survive
  // conversion back to the exact seeded IK used by the displayed posture.
  function fit(
    time: number,
    posture: IAutoMovieMotionHumanPosture,
    sample: Sample,
  ): Key {
    let failure: IAutoMovieMotionError | undefined;
    let best: Sample | undefined;
    let least: number = Infinity;
    function admit(pose: IAutoMoviePose, distance: number): boolean {
      const seed: IAutoMovieSwivelSeed | null = seedOf(pose);
      if (seed === null) return false;
      const replay: Sample = resolve(held(posture, seed));
      failure = inspect(replay, time, true);
      if (failure === undefined) {
        best = replay;
        least = distance;
      }
      return failure === undefined;
    }
    admit(sample.pose, 0);
    if (best === undefined) {
      const model: Model = context(problemAt(sample.pose, time));
      const reference: number[] = model.rest[0]!;
      const decode: ReturnType<typeof prepareDecodeHumanArm> = prepareDecodeHumanArm(
        model.setups[0]!,
      );
      const original: IAutoMovieMotionError | undefined = failure;
      // Apply the displayed wrist and clearance constraints before the
      // circle reduces each feasible arc to one representative. A clamped
      // midpoint can otherwise discard an admissible swivel on the same arc.
      function replay(candidate: readonly number[]): boolean {
        let distance: number = 0;
        for (let i: number = 0; i < candidate.length; ++i)
          distance += (candidate[i]! - reference[i]!) ** 2;
        if (distance >= least) return false;
        const arm: ReturnType<typeof decode> = decode(candidate);
        const placed: Sample = resolve(
          writeHumanArms(
            posture,
            left ? arm : undefined,
            left ? undefined : arm,
          ),
        );
        if (placed.admission?.success === false) {
          failure = placed.admission.errors[0];
          return false;
        }
        return admit(placed.pose, distance);
      }
      // Keep the original continuation if a representative already works.
      // Only a rejected arc justifies checking its other samples.
      const centers: number[][] =
        prepareHumanArmTrajectoryContactCircle(model, 0, 0)(reference);
      for (const candidate of centers) replay(candidate);
      if (best === undefined && centers.length !== 0)
        prepareHumanArmTrajectoryContactCircle(model, 0, 0, undefined, replay)(reference);
      if (best === undefined) {
        const issue: IAutoMovieMotionError = failure ?? original ?? toHumanMotionError({
          kind: "reach", axis: limb, value: time,
          reason: "The steering arm has no hinged swivel at the requested grip.",
          fix: "Place the rim within the seated arm's reach.",
        }, time, point);
        return {
          success: false,
          value: null,
          errors: [
            {
              ...issue,
              location: { ...issue.location, filmTime: time },
              reason: "No clear steering swivel. " + issue.reason,
            },
          ],
        };
      }
    }
    warnings.push(...(best.admission?.warnings ?? []));
    return { success: true, value: best.pose };
  }

  // Support events and grip boundaries are mandatory keys. As in MoveIt2
  // validateAndImproveInterval (5399d2990c18), only a failing interval
  // acquires another IK key. Both child intervals get checked afresh.
  const grid: number[] = Array.from(
    { length: HUMAN_TRAVEL_CAR_SAMPLES - 1 },
    (_, i: number): number => (i + 1) / HUMAN_TRAVEL_CAR_SAMPLES * plan.end,
  );
  const times: number[] = [start];
  const segments: Segment[] = [];
  function connect(
    a: number,
    from: IAutoMoviePose,
    b: number,
    to: IAutoMoviePose,
  ): IAutoMovieMotionError | undefined {
    const seed: ReturnType<typeof between> = between(from, to);
    if (seed === undefined) return toHumanMotionError({
      kind: "reach", axis: limb, value: b,
      reason: "The steering arm has no swivel between support keys.",
      fix: "Place the rim within the seated arm's reach.",
    }, b, point);
    const duration: number = b - a;
    const at: Segment = (t: number): IAutoMovieSwivelSeed => seed(
      share((t - a) / duration),
    );
    for (const time of grid) {
      if (time <= a || time >= b) continue;
      const posture: IAutoMovieMotionHumanPosture = plan.posture(time);
      // A joint-only interval has no mobile hand target. Its authored
      // placement is fixed, so moving the wrist cannot excuse a slip.
      if (posture.limbs[limb] === undefined) {
        const fixed: IAutoMovieMotionError | undefined = inspect(
          resolve(posture),
          time,
          true,
        );
        if (fixed !== undefined) return fixed;
      }
      const replay: Sample = resolve(held(posture, at(time)));
      const error: IAutoMovieMotionError | undefined = inspect(
        replay,
        time,
        true,
      );
      if (error === undefined) continue;
      const split: Key = fit(time, posture, replay);
      if (!split.success) return split.errors[0]!;
      return connect(a, from, time, split.value) ??
        connect(time, split.value, b, to);
    }
    segments.push(at);
    times.push(b);
    return undefined;
  }
  function key(time: number): Key {
    const posture: IAutoMovieMotionHumanPosture = plan.posture(time);
    return fit(time, posture, resolve(posture));
  }
  if (start >= plan.end) {
    const final: Sample = resolve(plan.posture(plan.end));
    const issue: IAutoMovieMotionError | undefined = inspect(
      final,
      plan.end,
      true,
    );
    return issue === undefined
      ? { success: true, value: plan, warnings: final.admission?.warnings }
      : { success: false, value: null, errors: [issue] };
  }
  const last: Key = key(plan.end);
  if (!last.success) return last;
  const first: Key = key(start);
  if (!first.success) return first;
  let prior: IAutoMoviePose = first.value;
  const stops: number[] = plan.events.map((event) => event.time)
    .filter((time: number): boolean => time > start && time < plan.end);
  for (const time of [...new Set(stops)].sort((a, b) => a - b).concat(
    plan.end,
  )) {
    const next: Key = time === plan.end ? last : key(time);
    if (!next.success) return next;
    const error: IAutoMovieMotionError | undefined = connect(
      times.at(-1)!,
      prior,
      time,
      next.value,
    );
    if (error !== undefined)
      return { success: false, value: null, errors: [error] };
    prior = next.value;
  }

  // The original reach ends in the support solver's arm. Carry the actual
  // departure to the replayed first grip instead, without moving a foot.
  const duration: number = start - reachStart;
  type Arm = IAutoMovieMotionHumanArmClearance.IArm;
  function approach(arrival: IAutoMoviePose): (ratio: number) => Arm {
    const departure: IAutoMoviePose = resolve(plan.posture(reachStart)).pose;
    const blend: (ratio: number) => Arm = prepareHumanArmChainBlend(body, side)(
      angles(departure),
      angles(arrival),
    );
    const cleared: ReturnType<ReturnType<typeof prepareClearedHumanArm>> =
      prepareClearedHumanArm(body, side)(0);
    const inverse: (ratio: number) => number = AutoMovieCoreMotionSampling.prepareMinimumJerkTime();
    // The trunk ducks and the knees rise during this reach. Each clearing
    // key needs the support pose at that second, not the final seated body.
    return prepareHumanArmClearing({
      plain: blend,
      clear: (arm: Arm, ratio: number): Arm =>
        cleared(
          resolve(plan.posture(reachStart + duration * inverse(ratio))).pose,
          arm,
        ),
    });
  }
  const carry: ((ratio: number) => Arm) | undefined = duration > 0
    ? approach(first.value)
    : undefined;
  const segment: ReturnType<typeof AutoMovieCoreKeyframeSearch.prepareSegment> =
    AutoMovieCoreKeyframeSearch.prepareSegment(
      times.length,
      (i: number): number => times[i]!,
      "next",
    );
  function prepare(read: Read): Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      if (t < start) {
        if (carry === undefined || t <= reachStart) return posture;
        const arm: Arm = carry(share((t - reachStart) / duration));
        return writeHumanArms(
          posture,
          left ? arm : undefined,
          left ? undefined : arm,
        );
      }
      const time: number = Math.min(t, plan.end);
      return held(posture, segments[segment(time)]!(time));
    };
  }
  const posture: Read = prepare(plan.posture);
  for (
    const time of
    [
      ...grid.filter((t: number): boolean => t > reachStart && t < start),
      ...times,
    ]
  ) {
    const error: IAutoMovieMotionError | undefined = inspect(
      resolve(posture(time)),
      time,
      time >= start,
    );
    if (error !== undefined)
      return { success: false, value: null, errors: [error] };
  }
  return {
    success: true,
    warnings,
    value: {
      ...plan,
      posture,
      preparePosture: (channels) => {
        const read: Read = plan.preparePosture?.(channels) ?? plan.posture;
        return channels.includes(limb) ? prepare(read) : read;
      },
    },
  };
}
