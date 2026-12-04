import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPhrase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
} from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanVariation,
} from "../../authoring/AutoMovieMotionHumanVariation";
import {
  humanPostureHeading,
} from "../../posture/internal/humanPostureHeading";
import {
  prepareHumanFramePoint,
} from "../../posture/internal/prepareHumanFramePoint";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanArmPhraseSwing } from "../../compose/internal/humanArmPhraseSwing";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanJointsAdd } from "../../compose/internal/humanJointsAdd";
import { prepareHumanHeadShare } from "../../compose/internal/prepareHumanHeadShare";
import { prepareHumanTrunkRegion } from "../../compose/internal/prepareHumanTrunkRegion";
import { SURFACE_SWIM_CYCLE_CLEAR } from "./SURFACE_SWIM_CYCLE_CLEAR";
import { SURFACE_SWIM_CYCLE_COORDINATION } from "./SURFACE_SWIM_CYCLE_COORDINATION";
import { SURFACE_SWIM_CYCLE_CYCLE } from "./SURFACE_SWIM_CYCLE_CYCLE";
import { SURFACE_SWIM_CYCLE_PROPULSIVE } from "./SURFACE_SWIM_CYCLE_PROPULSIVE";
import { SURFACE_SWIM_CYCLE_PULL } from "./SURFACE_SWIM_CYCLE_PULL";
import { SURFACE_SWIM_CYCLE_ROLL } from "./SURFACE_SWIM_CYCLE_ROLL";
import { SURFACE_SWIM_CYCLE_TURN } from "./SURFACE_SWIM_CYCLE_TURN";
import { surfaceSwimCycleInstants } from "./surfaceSwimCycleInstants";

export function planSurfaceSwimCycle(
  context: IAutoMovieMotionHumanActionContext,
  props: IProps,
): IAutoMovieMotionHumanActionPlan {
  const { entry, prone, cycles, water, modifiers } = props;
  const body: IAutoMovieMotionHumanBody = context.body;
  const period: number =
    (prone ? SURFACE_SWIM_CYCLE_CYCLE : 1) * modifiers.tempo;
  const coordination: IAutoMovieMotionHumanVariation.IQuantified | undefined =
    prone
      ? AutoMovieMotionHumanVariation.quantity(context, {
          range: {
            key: "swim.crawl.coordination",
            axis: "sequencing",
            unit: "",
            ...SURFACE_SWIM_CYCLE_COORDINATION,
            source: {
              type: "cited",
              citation:
                "Chollet, Chalies and Chatard (2000), 10.1055/s-2000-8855",
            },
          },
        })
      : undefined;
  const lag: number =
    coordination === undefined
      ? 0
      : SURFACE_SWIM_CYCLE_PROPULSIVE - coordination.value;
  const duration: number = cycles * period;
  // The chosen manner already set the period. The phase holds that duration;
  // cycle cues keep their absolute seconds in the act's named events.
  const phases: IAutoMovieMotionHumanPhases<"surface" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "surface", length: duration, fixed: true, event: false },
      ],
    });
  const primitives: IAutoMovieMotionHumanPrimitive[] = [
    {
      channels: ["root", "trunk"],
      reads: ["root", "trunk"],
      start: 0,
      end: duration,
      write: prone
        ? prepareProne(
            body,
            entry,
            water,
            modifiers.tempo,
            period,
            props.stationary === true,
          )
        : prepareUpright(body, entry, water),
    },
    ...prepareKicks(prone, duration, period, modifiers.extent),
    ...(prone
      ? [
          humanArmPhraseSwing("right", 0, duration, prepareCrawl(period, 0)),
          humanArmPhraseSwing("left", 0, duration, prepareCrawl(period, -lag)),
          humanJointsAdd({
            channels: ["head"],
            start: 0,
            end: duration,
            delta: prepareBreath(period),
          }),
        ]
      : [
          humanArmPhraseSwing("right", 0, duration, prepareScull(period)),
          humanArmPhraseSwing("left", 0, duration, prepareScull(period)),
        ]),
  ];
  const events: IAutoMovieMotionEvent[] = [
    ...phases.events(),
    ...surfaceSwimCycleInstants(prone, cycles, period, lag).map(
      ({
        name,
        time,
      }: IAutoMovieMotionClockInstant): IAutoMovieMotionEvent => ({
        name,
        time,
      }),
    ),
  ];
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: humanBaseStill(phases.end, entry),
    clock: phases.clock,
    primitives,
  });
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [
    ...(phases.uses ?? []),
    ...(coordination === undefined ? [] : [coordination.use]),
  ];
  return {
    ...composed,
    events,
    ...(variations.length === 0 ? {} : { variations }),
  };
}

interface IProps {
  entry: IAutoMovieMotionHumanPosture;
  water: number;
  prone: boolean;
  stationary?: boolean;
  cycles: number;
  modifiers: IAutoMovieMotionManner.IModifiers;
}

/*
 * Where a second lies in its cycle, in [0, 1), offset by a ratio of the cycle.
 */
function preparePhase(
  period: number,
  offset: number = 0,
): (t: number) => number {
  return (t: number): number => {
    const u: number = t / period + offset;
    return u - Math.floor(u);
  };
}

/*
 * The root of a treading body, its mouth above the plane.
 */
function prepareUpright(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  water: number,
): IAutoMovieMotionHumanPrimitive["write"] {
  const mouth: number =
    prepareHumanTrunkRegion({ body, region: "mouth" })(entry).point.y -
    entry.root.y;
  const y: number = water + 0.05 - mouth;
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    root: { ...posture.root, y },
  });
}

/*
 * The root of a crawling body: prone, its hips under the plane, rolling about
 * its long axis.
 */
function prepareProne(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  water: number,
  tempo: number,
  period: number,
  stationary: boolean,
): IAutoMovieMotionHumanPrimitive["write"] {
  const forward: IAutoMovieVector3 | undefined = stationary
    ? undefined
    : prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: entry.yaw,
      })({ x: 0, y: 0, z: 1 });
  const heading: IAutoMovieQuaternion = humanPostureHeading({
    ...entry,
    pitch: 90,
  });
  const hipOffset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    body.rest[AutoMovieEngineBoneIndex.hips]!,
  );
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineQuaternion.rotateVector(heading, { x: 0, y: 1, z: 0 }),
    );
  const roll: (t: number) => number = prepareRoll(period);
  const start: IAutoMovieVector3 = {
    x: entry.root.x,
    y: water - crawlDepth(body, entry, hipOffset, turn),
    z: entry.root.z,
  };
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const hips: IAutoMovieVector3 =
      forward === undefined
        ? start
        : AutoMovieEngineVector3.add(
            start,
            AutoMovieEngineVector3.scale(forward, t / tempo),
          );
    return {
      ...posture,
      pitch: 90,
      root: AutoMovieEngineVector3.subtract(hips, hipOffset),
      rotation: { about: hips, turn: turn(roll(t)) },
    };
  };
}

/*
 * The body's roll about its long axis, a whole-body rotation about the
 * hips: toward the right at the right arm's mid recovery. Degrees.
 */
function prepareRoll(period: number): (t: number) => number {
  const phase: (t: number) => number = preparePhase(period);
  const recovered: number =
    SURFACE_SWIM_CYCLE_PULL + (1 - SURFACE_SWIM_CYCLE_PULL) / 2;
  return (t: number): number =>
    -SURFACE_SWIM_CYCLE_ROLL *
    Math.sin(2 * Math.PI * (phase(t) - recovered + 0.25));
}

/*
 * The hips' depth: a chest's half depth, or as shallow as the breathing mouth
 * needs.
 */
function crawlDepth(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  hipOffset: IAutoMovieVector3,
  turn: (angleDeg: number) => IAutoMovieQuaternion,
): number {
  const delta: IAutoMovieMotionHumanJoints.Angles = prepareHumanHeadShare(2)(
    -SURFACE_SWIM_CYCLE_TURN * 1,
  );
  const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    entry.root,
    hipOffset,
  );
  const rise: number =
    prepareHumanTrunkRegion({ body, region: "mouth" })({
      ...entry,
      pitch: 90,
      joints: {
        ...entry.joints,
        neck: added(entry.joints.neck, delta.neck!),
        head: added(entry.joints.head, delta.head!),
      },
      rotation: { about: hips, turn: turn(-SURFACE_SWIM_CYCLE_ROLL) },
    }).point.y - hips.y;
  return Math.min(body.measure.chestDepth / 2, rise - SURFACE_SWIM_CYCLE_CLEAR);
}

/*
 * A joint's angles, at rest when absent, turned by more.
 */
function added(
  at: readonly [number, number, number] | undefined,
  by: readonly [number, number, number],
): [number, number, number] {
  const base: readonly [number, number, number] =
    at === undefined ? [0, 0, 0] : at;
  return [base[0] + by[0], base[1] + by[1], base[2] + by[2]];
}

/*
 * The legs' kicks, by joint angles with their goals released.
 */
function prepareKicks(
  prone: boolean,
  duration: number,
  period: number,
  extent: number,
): IAutoMovieMotionHumanPrimitive[] {
  const kicks: number = prone ? 6 : 2;
  const turn: number = 2 * Math.PI * (kicks / 2);
  const hip: number = prone ? 0 : 30;
  const knee: number = prone ? 15 : 60;
  const ankle: number = prone ? -40 : 0;
  function prepareKick(offset: number): (t: number) => IKick {
    const phase: (t: number) => number = preparePhase(period, offset);
    return (t: number): IKick => {
      const k: number = Math.sin(turn * phase(t));
      return {
        upper: [hip + 15 * k * extent, 0, 0],
        lower: [knee + 15 * Math.max(0, k), 0, 0],
        foot: [ankle, 0, 0],
      };
    };
  }
  const left: (t: number) => IKick = prepareKick(0);
  const right: (t: number) => IKick = prepareKick(1 / kicks);
  return [
    {
      channels: ["leftLeg"],
      reads: ["leftLeg"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const { upper, lower, foot }: IKick = left(t);
        const { leftLeg: _leftLeg, ...limbs } = posture.limbs;
        return {
          ...posture,
          limbs,
          joints: {
            ...posture.joints,
            leftUpperLeg: upper,
            leftLowerLeg: lower,
            leftFoot: foot,
          },
        };
      },
    },
    {
      channels: ["rightLeg"],
      reads: ["rightLeg"],
      start: 0,
      end: duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const { upper, lower, foot }: IKick = right(t);
        const { rightLeg: _rightLeg, ...limbs } = posture.limbs;
        return {
          ...posture,
          limbs,
          joints: {
            ...posture.joints,
            rightUpperLeg: upper,
            rightLowerLeg: lower,
            rightFoot: foot,
          },
        };
      },
    },
  ];
}

/*
 * A kicking leg's joint angles, degrees.
 */
interface IKick {
  upper: [number, number, number];
  lower: [number, number, number];
  foot: [number, number, number];
}

/*
 * A crawling arm: the pull under the water, then the recovery over it.
 */
function prepareCrawl(period: number, offset: number): Swing {
  const phase: (t: number) => number = preparePhase(period, offset);
  const recovery: number = 1 - SURFACE_SWIM_CYCLE_PULL;
  return (
    _: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanArmPhrase.ISwing => {
    const u: number = phase(t);
    if (u < SURFACE_SWIM_CYCLE_PULL) {
      const w: number = u / SURFACE_SWIM_CYCLE_PULL;
      const sine: number = Math.sin(Math.PI * w);
      return {
        upper: [45 * sine, 180 * (0.5 + 0.5 * Math.cos(Math.PI * w)), 0],
        elbow: 40 * sine,
      };
    }
    const w: number = (u - SURFACE_SWIM_CYCLE_PULL) / recovery;
    const sine: number = Math.sin(Math.PI * w);
    return {
      upper: [-20 * sine, 180 * (0.5 - 0.5 * Math.cos(Math.PI * w)), 45 * sine],
      elbow: 90 * sine,
    };
  };
}

/*
 * A treading arm's sculling.
 */
function prepareScull(period: number): Swing {
  const phase: (t: number) => number = preparePhase(period);
  return (
    _: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanArmPhrase.ISwing => ({
    upper: [30, 45 + 20 * Math.sin(2 * Math.PI * phase(t)), 0],
    elbow: 60,
  });
}

/*
 * An arm's swing at a second.
 */
type Swing = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanArmPhrase.ISwing;

/*
 * The head's turn for a breath over the recovery.
 */
function prepareBreath(
  period: number,
): (t: number) => IAutoMovieMotionHumanJoints.Angles {
  const phase: (t: number) => number = preparePhase(period);
  const share: (degrees: number) => IAutoMovieMotionHumanJoints.Angles =
    prepareHumanHeadShare(2);
  const recovery: number = 1 - SURFACE_SWIM_CYCLE_PULL;
  return (t: number): IAutoMovieMotionHumanJoints.Angles => {
    const u: number = phase(t);
    const w: number =
      u < SURFACE_SWIM_CYCLE_PULL
        ? 0
        : Math.sin((Math.PI * (u - SURFACE_SWIM_CYCLE_PULL)) / recovery);
    return share(-SURFACE_SWIM_CYCLE_TURN * w);
  };
}
