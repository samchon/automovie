import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { preparePlacePreparedBone } from "../../perform/internal/preparePlacePreparedBone";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import { prepareHumanAdaptiveKnots } from "../posture-curves/prepareHumanAdaptiveKnots";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import type { IHumanLegKey } from "../prepared-tracks/IHumanLegKey";
import { orderHumanTracks } from "../part-composition/orderHumanTracks";
import { polynomialThroughReads } from "../prepared-tracks/polynomialThroughReads";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import { type IHumanWalkBearing } from "./IHumanWalkBearing";
import type { IHumanWalkFootKey } from "../walk-foot-contacts/IHumanWalkFootKey";
import { type IHumanWalkFootTracks } from "./IHumanWalkFootTracks";
import type { IHumanWalkPlan } from "../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkPrint } from "../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkStep } from "../walk-footprints/IHumanWalkStep";
import { type IWalkReachGround } from "../../compose/locomotion/IWalkReachGround";
import { PREPARE_WALK_REACH_SWING_EASE } from "../../compose/locomotion/PREPARE_WALK_REACH_SWING_EASE";
import { WALK_NATIVE_SWING_LIFT } from "../walk-foot-contacts/WALK_NATIVE_SWING_LIFT";
import { WALK_REACH_FADE } from "../../compose/locomotion/WALK_REACH_FADE";
import { WALK_REACH_SHORT_KNEE } from "../../compose/locomotion/WALK_REACH_SHORT_KNEE";
import { WALK_REACH_TWIST } from "../../compose/locomotion/WALK_REACH_TWIST";
import { prepareHumanWalkFootTracks } from "./prepareHumanWalkFootTracks";
import { prepareKeyHumanWalkFoot } from "../walk-foot-contacts/prepareKeyHumanWalkFoot";
import { prepareWalkReachSwingSaturate } from "../../compose/locomotion/prepareWalkReachSwingSaturate";
import { walkCarriage } from "../../compose/locomotion/walkCarriage";
import { walkReachTurn } from "../../compose/locomotion/walkReachTurn";
import { walkRootDistalShare } from "../../compose/locomotion/walkRootDistalShare";

/**
 * Prepare the tracks and bearing windows of a walk on its planned prints.
 *
 * The root goes between the feet and the arms counter the legs. A foot's
 * native position, rotation and toe curves come from one path. Its contact
 * windows expose the same heel and toe that path holds on the ground. At
 * playback the legs close on their ankles in closed form, with the swivel
 * prepared against the foot's heading and the pelvis that carries the leg.
 *
 * @param context The occurrence's context.
 * @param plan The footfalls.
 * @param arms The arms' swing and the elbows' spread.
 * @param start The action second when the first foot leaves.
 * @param duration The action's length in seconds.
 * @returns The native walk tracks, named events and bearing windows.
 */
export function prepareHumanWalk(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  arms: Pick<IAutoMovieMotionHumanStep.IMeasureLocomote, "armSwing" | "elbows">,
  start: number,
  duration: number,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = duration;
  const left: readonly IHumanWalkFootKey[] = prepareKeyHumanWalkFoot(
    context.body,
    "left",
  )(plan);
  const right: readonly IHumanWalkFootKey[] = prepareKeyHumanWalkFoot(
    context.body,
    "right",
  )(plan);
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const planned: IAutoMovieMotionHumanPreparedRoot = root(
    context,
    plan,
    left,
    right,
    start,
    end,
  );
  const position: ReturnType<typeof prepareReadPreparedVector> =
    prepareReadPreparedVector(planned.position);
  const rotation: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(planned.rotation);
  function prepareHip(
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieVector3 {
    const { position: local } = preparePlacePreparedBone(
      body,
      `${side}UpperLeg`,
    )({
      ...context.entry.posture,
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
    });
    return (t: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        position(t),
        AutoMovieEngineQuaternion.rotateVector(rotation(t), local),
      );
  }
  const leftHip: (t: number) => IAutoMovieVector3 = prepareHip("left");
  const rightHip: (t: number) => IAutoMovieVector3 = prepareHip("right");
  function swingPelvis(time: number): Pick<IWalkReachGround, "yaw" | "hips" | "pelvis"> {
    const t: number = start + time;
    const pelvis: IAutoMovieRigidTransform["rotation"] = rotation(t);
    return {
      yaw: humanPostureHeadingAngles(pelvis).yaw,
      pelvis,
      hips: {
        get left(): IAutoMovieVector3 {
          return leftHip(t);
        },
        get right(): IAutoMovieVector3 {
          return rightHip(t);
        },
      },
    };
  }
  function foot(
    side: AutoMovieHumanSide,
    hip: (t: number) => IAutoMovieVector3,
  ): IHumanWalkFootTracks {
    return prepareHumanWalkFootTracks(body, side)(
      plan,
      (time: number): IAutoMovieVector3 => hip(start + time),
      swingPelvis,
      start,
      end,
    );
  }
  const leftFoot: IHumanWalkFootTracks = foot("left", leftHip);
  const rightFoot: IHumanWalkFootTracks = foot("right", rightHip);
  const trunk: IAutoMovieMotionHumanPreparedRoot = reachableRoot(
    body,
    plan,
    planned,
    position,
    [leftHip, rightHip],
    [leftFoot, rightFoot],
  );
  const lowered: ReturnType<typeof prepareReadPreparedVector> =
    prepareReadPreparedVector(trunk.position);
  function sided(
    side: AutoMovieHumanSide,
    bone: "leftToes" | "rightToes",
    keys: readonly IHumanWalkFootKey[],
    walk: IHumanWalkFootTracks,
  ): IAutoMovieMotionHumanPreparedTrack[] {
    const parent: IAutoMovieRigidTransform = preparePlacePreparedBone(
      body,
      body.chains[`${side}Leg`]!.parent!,
    )({
      ...context.entry.posture,
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
    });
    return [
      prepareHumanLegTrack(
        context,
        {
          side,
          keys: keys.map(
            (key: IHumanWalkFootKey): IHumanLegKey => ({
              type: key.type,
              time: start + key.time,
              ankle: key.ankle,
              rotation: key.rotation,
            }),
          ),
          start,
          end,
          settled: start + keys[1]!.time,
        },
        {
          ...walk,
          parent: (t: number): IAutoMovieRigidTransform =>
            AutoMovieEngineRigidTransform.prepareCompose({
              position: lowered(t),
              rotation: rotation(t),
            })(parent),
        },
      ),
      {
        type: "joint",
        start,
        end,
        bone,
        blend: "replace",
        angles: walk.angles,
      },
      ...arm(context, plan, arms, side, start, end),
    ];
  }
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [
    trunk,
    ...sided("left", "leftToes", left, leftFoot),
    ...sided("right", "rightToes", right, rightFoot),
  ];
  // The feet alternate, so a step is its foot's own in half its place.
  const events: IAutoMovieMotionEvent[] = plan.steps.flatMap(
    (step: IHumanWalkStep, i: number): IAutoMovieMotionEvent[] => {
      const count: number = Math.floor(i / 2) + 1;
      return [
        { name: `${step.side}ToeOff${count}`, time: start + step.lifts },
        { name: `${step.side}HeelStrike${count}`, time: start + step.lands },
      ];
    },
  );
  const clearance: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "clearance.armSwing" });
  {
    // Fit default and authored carriage over the same root and legs.
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(context.body, {
        ...prepareHumanPart({ tracks: orderHumanTracks(tracks, []) }),
        end,
        interrupts: {},
      });
    const carried: Record<AutoMovieHumanSide, number> = walkCarriage(
      context.body,
      events,
      start + plan.end,
      (t: number) => read(t, [], undefined, context.entry.posture),
      clearance,
      start,
    );
    const first: IHumanWalkStep = plan.steps[0]!;
    const last: IHumanWalkStep = plan.steps.at(-1)!;
    for (const side of ["left", "right"] as const) {
      const added: number = carried[side];
      if (added > 0)
        tracks.push({
          ...prepareHumanJointTrack({
            start,
            end,
            bone: `${side}UpperArm`,
            blend: "add",
            angles: [
              { type: "stop", time: start, value: { x: 0, y: 0, z: 0 } },
              {
                type: "stop",
                time: start + (first.lifts + first.lands) / 2,
                value: { x: 0, y: added, z: 0 },
              },
              {
                type: "stop",
                time: start + (last.lifts + last.lands) / 2,
                value: { x: 0, y: added, z: 0 },
              },
              { type: "stop", time: start + plan.end, value: { x: 0, y: 0, z: 0 } },
            ],
          }),
          driven: false,
        });
    }
  }
  return prepareHumanPart({
    tracks,
    events,
    defaults: clearance.use.overridden ? [clearance.use] : [],
    contacts: [
      ...plants(context, plan, "left", leftFoot.bearing, start, duration),
      ...plants(context, plan, "right", rightFoot.bearing, start, duration),
    ],
    ends: { kind: "standing" },
  });
}

/*
 * Lower the pelvis against the actual rocker and swing ankles before closing
 * either leg. This is the order used in ozz-animation's foot_ik sample
 * (UpdatePelvisOffset before UpdateFootIK). The shared reach equation sets the
 * vertical allowance. The pelvis rises from one double support to the next
 * only by the body's share of normal walking's vertical excursion, as in
 * prepareWalkSupportHeight. The native curve keeps the original travel.
 */
function reachableRoot(
  body: IAutoMovieMotionHumanActionContext["body"],
  plan: IHumanWalkPlan,
  root: IAutoMovieMotionHumanPreparedRoot,
  position: (t: number) => IAutoMovieVector3,
  hips: readonly ((t: number) => IAutoMovieVector3)[],
  feet: readonly IHumanWalkFootTracks[],
): IAutoMovieMotionHumanPreparedRoot {
  const short: ReturnType<ReturnType<typeof prepareHumanPostureShort>> =
    prepareHumanPostureShort(body)(LEAST);
  const ankles: ((t: number) => IAutoMovieVector3)[] = feet.map(
    ({ position }: IHumanWalkFootTracks) => prepareReadPreparedVector(position),
  );
  const start: number = root.position.times[0]!;
  const end: number = root.position.times.at(-1)!;
  const supports: number[] = [
    start,
    ...plan.steps.map(({ lands }: IHumanWalkStep): number => start + lands),
  ];
  const { thigh, shank }: typeof body.measure = body.measure;
  function span(knee: number): number {
    return Math.sqrt(
      thigh ** 2 +
        shank ** 2 +
        2 * thigh * shank * Math.cos(knee * AutoMovieEngineQuaternion.DEG2RAD),
    );
  }
  const reach: (distance: number) => number = prepareWalkReachSwingSaturate(
    span(WALK_REACH_SHORT_KNEE + PREPARE_WALK_REACH_SWING_EASE),
    span(WALK_REACH_SHORT_KNEE),
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function drop(t: number, step?: IHumanWalkStep): number {
    const weight: number =
      step === undefined
        ? 0
        : share(
            Math.min(t - start - step.lifts, start + step.lands - t) /
              ((step.lands - step.lifts) * WALK_REACH_FADE),
          );
    const swinging: number = step?.side === "left" ? 0 : 1;
    return Math.max(
      0,
      ...hips.map((hip, i): number => {
        const h: IAutoMovieVector3 = hip(t);
        const a: IAutoMovieVector3 = ankles[i]!(t);
        const hard: number = short(h, a);
        if (weight === 0 || i !== swinging) return hard;

        // At small knee angles the cosine-law bend changes rapidly with reach.
        // Give the swinging leg the existing soft extension band before it
        // reaches that straight configuration. Lower only the shared pelvis,
        // leaving the foot's timed path and its landing socket fixed.
        const x: number = h.x - a.x;
        const y: number = h.y - a.y;
        const z: number = h.z - a.z;
        const distance: number = Math.hypot(x, y, z);
        const softened: number = reach(distance);
        const horizontal: number = x * x + z * z;
        if (softened >= distance || softened * softened <= horizontal)
          return hard;
        return Math.max(
          hard,
          weight * (y - Math.sqrt(softened * softened - horizontal)),
        );
      }),
    );
  }
  const places: IAutoMovieVector3[] = supports.map(position);
  const drops: number[] = supports.map((t: number): number => drop(t));
  const heights: number[] = places.map(
    (place: IAutoMovieVector3, i: number): number => place.y - drops[i]!,
  );
  // The excursion comes from forward walking. A backward swing still uses
  // the reach of its own track, in the pelvis frame that set its thigh bound.
  const forward: boolean[] = plan.steps.map(
    ({ heading }: IHumanWalkStep, i: number): boolean => {
      const x: number = places[i + 1]!.x - places[i]!.x;
      const z: number = places[i + 1]!.z - places[i]!.z;
      const yaw: number = heading * AutoMovieEngineQuaternion.DEG2RAD;
      return x * Math.sin(yaw) + z * Math.cos(yaw) >= 0;
    },
  );
  const find: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      supports.length,
      (i: number): number => supports[i]!,
      "next",
    );
  // Perry and Burnfield give 4 to 5 cm for the body's centre. Subtract the
  // swinging foot's share so its lift and the pelvis do not both supply it.
  const rise: number =
    0.045 -
    walkRootDistalShare(body) * WALK_NATIVE_SWING_LIFT * body.measure.hipHeight;
  const knots: ReturnType<typeof prepareHumanAdaptiveKnots> =
    prepareHumanAdaptiveKnots({
      start,
      end,
      requiredTimes: [
        ...root.position.times,
        ...feet.flatMap(
          ({ bearing }: IHumanWalkFootTracks): number[] =>
            bearing.flatMap(
              ({ start: on, end: off }: IHumanWalkBearing): number[] =>
                [start + on, start + off],
            ),
        ),
      ],
      finest: HUMAN_ARM_TRAJECTORY_STEP / 2,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
      },
      evaluate: (t: number): readonly number[] => {
        const i: number = find(t);
        if (t === supports[i]!) return [drops[i]!];
        if (t === end) return [drops.at(-1)!];
        if (!forward[i]) return [drop(t)];
        const u: number =
          (t - supports[i]!) / (supports[i + 1]! - supports[i]!);
        const through: number = u * u * (3 - 2 * u);
        const limit: number =
          heights[i]! +
          (heights[i + 1]! - heights[i]!) * through +
          rise * Math.sin(Math.PI * u) ** 2;
        return [Math.max(drop(t, plan.steps[i]!), position(t).y - limit)];
      },
    });
  const coefficients: number[] = [];
  for (let i: number = 1; i < knots.times.length; ++i) {
    const from: number = knots.times[i - 1]!;
    const until: number = knots.times[i]!;
    const span: number = until - from;
    const reads: IAutoMovieVector3[] = Array.from(
      { length: 6 },
      (_: unknown, j: number): IAutoMovieVector3 => {
        const t: number = j === 5 ? until : from + (span * j) / 5;
        const place: IAutoMovieVector3 = position(t);
        return { ...place, y: place.y - knots.trajectory.position(t)[0]! };
      },
    );
    for (const axis of ["x", "y", "z"] as const)
      coefficients.push(
        ...polynomialThroughReads(
          reads.map((p: IAutoMovieVector3): number => p[axis]),
          span,
        ),
      );
  }
  return {
    ...root,
    position: { times: knots.times, width: 3, degree: 5, coefficients },
  };
}

/*
 * The root: over the feet's middle at each landing, swayed toward the stance
 * foot at each mid-swing, and never above what a planted leg reaches.
 */
function root(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  left: readonly IHumanWalkFootKey[],
  right: readonly IHumanWalkFootKey[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedRoot {
  const entered: IAutoMovieVector3 = context.entry.posture.root;
  const height: (key: IRootKey) => number = prepareHeight(
    context,
    left,
    right,
    plan.ground !== undefined,
  );
  const origin: IAutoMovieVector3 = plan.ground === undefined
    ? entered
    : { ...entered, y: plan.ground.entry };
  const sway: number = SWAY * context.body.measure.hipHeight;
  const places: IRootKey[] = plan.steps.flatMap(
    (
      step: IHumanWalkStep,
      i: number,
      steps: readonly IHumanWalkStep[],
    ): IRootKey[] => {
      const before: IAutoMovieVector3 = steps[i - 1]?.middle ?? origin;
      const side: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({ yaw: step.heading, pitch: 0, roll: 0 }),
        { x: step.side === "left" ? -sway : sway, y: 0, z: 0 },
      );
      return [
        {
          time: (step.lifts + step.lands) / 2,
          place: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.prepareLerp(before, step.middle)(0.5),
            side,
          ),
          yaw: step.heading,
        },
        { time: step.lands, place: step.middle, yaw: step.heading },
      ];
    },
  );
  const planned: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
    start,
    end,
    position: [
      { type: "stop", time: start, value: entered },
      ...places.map(
        (key: IRootKey, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: i === places.length - 1 ? "stop" : "pass",
          time: start + key.time,
          value: { ...key.place, y: height(key) },
        }),
      ),
    ],
    rotation: [
      {
        type: "stop",
        time: start,
        value: humanPostureHeading(context.entry.posture),
      },
      ...places.map(
        (
          key: IRootKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: i === places.length - 1 ? "stop" : "pass",
          time: start + key.time,
          value: humanPostureHeading({ yaw: key.yaw, pitch: 0, roll: 0 }),
        }),
      ),
    ],
  });
  return {
    ...planned,
    rotation: prepareBearingRotation(plan, planned.rotation, start),
  };
}

/*
 * A stance holds the print's heading while it bears on the same heel or toe.
 * Let the shared hip-twist bands hold the pelvis until the old print releases,
 * without asking for the toe pivot of a gait that actually turns its stance.
 */
function prepareBearingRotation(
  plan: IHumanWalkPlan,
  rotation: IAutoMovieMotionHumanPreparedRoot["rotation"],
  start: number,
): IAutoMovieMotionHumanPreparedRoot["rotation"] {
  // A foot and pelvis that all face within one biomechanical band never
  // need a heading correction. Leave their prepared rotation intact.
  const facing: readonly number[] = [
    ...plan.entered.map(({ yaw }: IHumanWalkPrint): number => yaw),
    ...plan.steps.flatMap(({ yaw, heading }: IHumanWalkStep): number[] => [
      yaw, heading,
    ]),
  ];
  const read: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(rotation);
  const entered: number = humanPostureHeadingAngles(read(start)).yaw;
  const low: number = Math.min(entered, ...facing);
  const high: number = Math.max(entered, ...facing);
  if (high - low <= WALK_REACH_TWIST) return rotation;

  function prepareFoot(
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieMotionHumanWalkFoot.IScheduled {
    const own: readonly IHumanWalkStep[] = plan.steps.filter(
      (step: IHumanWalkStep): boolean => step.side === side,
    );
    const prints: readonly IHumanWalkPrint[] = [
      plan.entered.find((print: IHumanWalkPrint): boolean => print.side === side)!,
      ...own,
    ];
    const foot: readonly IAutoMovieMotionHumanWalkFoot.IScheduled[] = prints.map(
      ({ ankle, yaw, rotation }: IHumanWalkPrint): IAutoMovieMotionHumanWalkFoot.IScheduled => ({
        placement: {
          ankle,
          rotation: rotation ?? humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
        },
        toes: 0,
      }),
    );
    const next: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        own.length,
        (i: number): number => own[i]!.lands,
      );
    return (t: number): IAutoMovieMotionHumanWalkFoot.IScheduled => {
      const i: number = next(t);
      const step: IHumanWalkStep | undefined = own[i];
      if (step === undefined || t < step.lifts) return foot[i]!;
      const u: number = (t - step.lifts) / (step.lands - step.lifts);
      return {
        ...foot[u < 0.5 ? i : i + 1]!,
        swing: { u, off: step.lifts, on: step.lands },
      };
    };
  }
  const left: ReturnType<typeof prepareFoot> = prepareFoot("left");
  const right: ReturnType<typeof prepareFoot> = prepareFoot("right");
  const end: number = rotation.times.at(-1)!;
  const knots: ReturnType<typeof prepareHumanAdaptiveKnots> =
    prepareHumanAdaptiveKnots({
      start,
      end,
      requiredTimes: [
        ...rotation.times,
        ...plan.steps.flatMap(({ lifts, lands }: IHumanWalkStep): number[] => [
          start + lifts, start + lands,
        ]),
      ],
      finest: HUMAN_ARM_TRAJECTORY_STEP,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
      },
      evaluate: (t: number): readonly number[] => {
        if (t === start || t === end) return [0];
        const { yaw }: ReturnType<typeof humanPostureHeadingAngles> =
          humanPostureHeadingAngles(read(t));
        const local: number = t - start;
        return [walkReachTurn(yaw, { left: left(local), right: right(local) }).yaw - yaw];
      },
    });
  return prepareHumanCurve({
    type: "rotation",
    keys: knots.times.map(
      (time: number, i: number): AutoMovieEngineMotionKeyCurve.IRotationKey => {
        const source: IAutoMovieQuaternion = read(time);
        const turn: number = knots.values[i]![0]!;
        const value: IAutoMovieQuaternion =
          turn === 0
            ? source
            : AutoMovieEngineQuaternion.multiply(
                humanPostureHeading({ yaw: turn, pitch: 0, roll: 0 }),
                source,
              );
        return { type: i === 0 || i === knots.times.length - 1 ? "stop" : "pass", time, value };
      },
    ),
  });
}

/*
 * One key of the root on the ground.
 */
interface IRootKey {
  /*
   * Seconds from the first foot's leaving.
   */
  time: number;

  /*
   * The floor point, world metres.
   */
  place: IAutoMovieVector3;

  /*
   * The heading, degrees about +Y.
   */
  yaw: number;
}

/*
 * The root's height at a key: the highest from which both legs, bent the least
 * at the knee, reach their ankles, and never above standing.
 */
function prepareHeight(
  context: IAutoMovieMotionHumanActionContext,
  left: readonly IHumanWalkFootKey[],
  right: readonly IHumanWalkFootKey[],
  grounded: boolean,
): (key: IRootKey) => number {
  const { thigh, shank, hipHeight, hipHalfWidth }: typeof context.body.measure =
    context.body.measure;
  const knee: number = (LEAST * Math.PI) / 180;
  const reach: number = Math.sqrt(
    thigh * thigh + shank * shank + 2 * thigh * shank * Math.cos(knee),
  );
  function prepareLeg(
    keys: readonly IHumanWalkFootKey[],
    hipAt: IAutoMovieVector3,
  ): (key: IRootKey) => number {
    const before: (time: number) => IHumanWalkFootKey = prepareBefore(keys);
    return (key: IRootKey): number => {
      const { ankle }: IHumanWalkFootKey = before(key.time);
      const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        key.place,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({ yaw: key.yaw, pitch: 0, roll: 0 }),
          hipAt,
        ),
      );
      const apart: number = AutoMovieEngineVector3.horizontalDistance(
        hip,
        ankle,
      );
      return (
        ankle.y + Math.sqrt(Math.max(0, reach * reach - apart * apart)) - hipHeight
      );
    };
  }
  const leftLeg: (key: IRootKey) => number = prepareLeg(left, {
    x: hipHalfWidth,
    y: 0,
    z: 0,
  });
  const rightLeg: (key: IRootKey) => number = prepareLeg(right, {
    x: -hipHalfWidth,
    y: 0,
    z: 0,
  });
  return (key: IRootKey): number =>
    Math.min(grounded ? key.place.y : 0, leftLeg(key), rightLeg(key));
}

/*
 * A foot's first key at a second, or the last key before it where none is
 * there, the first before every key; the keys' seconds ascend.
 */
function prepareBefore(
  keys: readonly IHumanWalkFootKey[],
): (t: number) => IHumanWalkFootKey {
  const from: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      keys.length,
      (index: number): number => keys[index]!.time,
    );
  return (t: number): IHumanWalkFootKey => {
    const at: number = from(t);
    return keys[at]?.time === t ? keys[at]! : keys[Math.max(0, at - 1)]!;
  };
}

/*
 * An arm's swing against the legs, from the entry's angles to the relaxed
 * ones: the shoulder 15 degrees either way and the elbow 22.5 and 7.5 about it
 * (Perry and Burnfield).
 */
function arm(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  arms: Pick<IAutoMovieMotionHumanStep.IMeasureLocomote, "armSwing" | "elbows">,
  side: AutoMovieHumanSide,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const { relaxed } = context.body;
  const { joints } = context.entry.posture;
  const moving: readonly IHumanWalkStep[] = plan.steps.slice(0, -1);
  const swing: number = arms.armSwing ?? 1;
  function track(
    bone: AutoMovieHumanoidBone,
    hung: readonly [number, number, number],
    entered: readonly [number, number, number] | undefined,
    shoulder: boolean,
  ): IAutoMovieMotionHumanPreparedJoint {
    const [flexion, abduction, twist] = entered ?? hung;
    const spread: number = hung[1] + (shoulder ? (arms.elbows ?? 0) : 0);
    const curve: IAutoMovieMotionHumanPreparedJoint = prepareHumanJointTrack({
      start,
      end,
      bone,
      blend: "replace",
      angles: [
        {
          type: "stop",
          time: start,
          value: { x: flexion, y: abduction, z: twist },
        },
        ...moving.map(
          (
            step: IHumanWalkStep,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const ahead: number = swing * (step.side === side ? -1 : 1);
            return {
              type: "pass",
              time: start + step.lands,
              value: {
                x: shoulder
                  ? hung[0] + SHOULDER * ahead
                  : ELBOW + ELBOW_SWING * ahead,
                y: spread,
                z: hung[2],
              },
            };
          },
        ),
        {
          type: "stop",
          time: start + plan.end,
          value: { x: hung[0], y: hung[1], z: hung[2] },
        },
      ],
    });
    return { ...curve, driven: false };
  }
  return side === "left"
    ? [
        track(
          "leftUpperArm",
          relaxed.leftUpperArm ?? [0, 0, 0],
          joints.leftUpperArm,
          true,
        ),
        track(
          "leftLowerArm",
          relaxed.leftLowerArm ?? [0, 0, 0],
          joints.leftLowerArm,
          false,
        ),
      ]
    : [
        track(
          "rightUpperArm",
          relaxed.rightUpperArm ?? [0, 0, 0],
          joints.rightUpperArm,
          true,
        ),
        track(
          "rightLowerArm",
          relaxed.rightLowerArm ?? [0, 0, 0],
          joints.rightLowerArm,
          false,
        ),
      ];
}

/**
 * Emit the named socket and time window of each prepared rocker.
 *
 * Each plant names the same material point the ankle path holds. The
 * transition evaluator can replant that point after applying its pose offset,
 * and the support audits read the displayed position of that same socket.
 */
function plants(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  side: AutoMovieHumanSide,
  bearing: readonly IHumanWalkBearing[],
  start: number,
  duration: number,
): IAutoMovieMotionHumanPreparedContact[] {
  const part: "leftFoot" | "rightFoot" = `${side}Foot`;
  const first: IHumanWalkStep = plan.steps.find(
    (step: IHumanWalkStep): boolean => step.side === side,
  )!;
  const entered: boolean = context.entry.feet[side].planted;
  const support: IAutoMovieMotionHumanPreparedContact["support"] =
    HumanSupportFrame.contact(context, part);
  const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
  if (entered && first.lifts === 0 && start > 0)
    contacts.push({
      part,
      kind: "plant",
      start: 0,
      end: start / duration,
      support,
      socket: "heel",
    });
  for (const phase of bearing) {
    const opening: boolean = phase.start < first.lands;
    if (opening && !entered) continue;
    contacts.push({
      part,
      kind: "plant",
      socket: phase.socket,
      start: phase.start === 0
        ? 0
        : Math.min(1, (start + phase.start) / duration),
      end: Math.min(1, (start + phase.end) / duration),
      support: opening ? support : { kind: "ground" },
    });
  }
  return contacts;
}

/*
 * The root's sway toward the stance foot, hip heights: 2 cm at the reference
 * hip of 0.93 m (Perry and Burnfield).
 */
const SWAY: number = 0.02 / 0.93;

/*
 * The stance knee's least flexion, degrees (Perry and Burnfield: 5 at contact).
 */
const LEAST: number = 5;

/*
 * The arms' swing, degrees (Perry and Burnfield: the shoulder 15 either way,
 * the elbow 15 to 30).
 */
const SHOULDER: number = 15;
const ELBOW: number = 22.5;
const ELBOW_SWING: number = 7.5;
