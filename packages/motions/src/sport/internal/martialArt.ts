import {
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../internal/arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { HUMAN_TARGET_GRID_DISTANCES } from "../../internal/target-grid/HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_LATERALS } from "../../internal/target-grid/HUMAN_TARGET_GRID_LATERALS";
import { composeMotionHumanAction } from "../../internal/phase-clock/composeMotionHumanAction";
import { humanArmPlannedTogether } from "../../internal/arm-pose-planning/humanArmPlannedTogether";
import { humanBaseStill } from "../../internal/stance-preparation/humanBaseStill";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { humanTrunkPoseSway } from "../../internal/trunk-pose/humanTrunkPoseSway";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { motionClockPhrase } from "../../internal/staged-motion/partner-sequences/motionClockPhrase";
import { motionManner } from "../../compose/internal/motionManner";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";
import { placeHumanLeg } from "../../internal/limb-chain-placement/placeHumanLeg";
import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanLegArc } from "../../internal/limb-chain-placement/prepareHumanLegArc";
import { prepareHumanPlacedJoint } from "../../internal/martial-forms/prepareHumanPlacedJoint";
import { prepareHumanTargetGridHeight } from "../../internal/target-grid/prepareHumanTargetGridHeight";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../internal/pool-transitions/prepareLiveHumanLegGoal";
import {
  prepareRangeSteppingFoot,
} from "../../internal/locomotion/prepareRangeSteppingFoot";
import {
  prepareRangeSteppingFootPitch,
} from "../../internal/locomotion/prepareRangeSteppingFootPitch";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "../../internal/posture-curves/IPrepareHumanKnotTrajectoryTrajectory";
import { humanFootPitch } from "../../internal/foot-support/humanFootPitch";
import { prepareHumanFrame } from "../../posture/internal/prepareHumanFrame";
import { prepareHumanSampledTrajectory } from "../../internal/posture-curves/sampling/prepareHumanSampledTrajectory";
import { MartialArtStancePhrase } from "./MartialArtStancePhrase";
import { prepareChokuZukiPath } from "../../internal/martial-forms/prepareChokuZukiPath";

/*
 * Martial-art forms other than kickboxing: the karate horse stance
 * (kiba-dachi), alternating straight punches from it (choku-zuki) and the tai
 * chi push in a bow stance.
 *
 * - Horse stance: the left foot steps out until the feet stand two shoulder
 *   widths apart (provisional) and the hips sink a fifth of the thigh
 *   (provisional), held, and the foot steps back.
 * - Choku-zuki: each fist leaves a waist-high chamber outside the live shoulder
 *   and passes around the flank before reaching the midline at chest height.
 *   The other fist returns to its chamber (hikite). Upper-arm and forearm radii
 *   provide provisional clearance for the tucked elbow as it turns. Each punch
 *   extends in 0.2 s and stays 0.2 s, inside the 400 ms a choku-zuki takes
 *   (VencesBrito et al. 2011); the hands alternate.
 * - Tai chi push: the lead foot steps ahead a provisional 0.35 statures over
 *   3.3 s as the hips come half the step forward and sink until both legs
 *   reach their feet. Over 3 s more the weight shifts to six tenths of the step
 *   as the palms push to an arm's reach ahead. The weight shifts back over 3 s,
 *   and the foot returns over 3.3 s. These timings stage the slow, continuous
 *   form of tai chi (Wu and Hitt 2005).
 *
 * The karate and tai chi stance phrases link their own support transfers and
 * arm carriage on a single clock. The taekwondo and Muay Thai solo resets share
 * that support and recovery clock under their styles' low and high guards.
 * Their distinct pelvis paths and guard sites are authored blocking for screen
 * animation.
 */
export namespace martialArt {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "martialArt";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "martialArt", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * A punch's extension and its stay, seconds (VencesBrito et al. 2011: the
   * whole technique in 400 ms).
   */
  export const PUNCH: number = 0.2;

  /*
   * The tai chi push's shift, seconds each way (provisional).
   */
  export const PUSH: number = 3;

  /* Seconds the lead foot steps in or back at the push's natural pace. */
  const TAI_CHI_STEP: number = 3.3;

  /* The ready palm's distance ahead of its shoulder, in arm lengths. */
  const TAI_CHI_READY_REACH: number = 0.32;

  /*
   * Plan a martial-art technique.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the count is not a positive whole number or the
   * hold is negative.
   */
  export function template(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const motion: IAutoMovieMotionHumanActionPlan = plan(context);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "form", length: motion.end, fixed: true, event: false }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: prepareHumanPlan(planHumanAction(motion, context)),
      parts: [],
      interrupts,
      family: "martialArt",
    });
  }

  function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanMartialArt.IParams = context.params;
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
      body.measure;
    const count: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "count",
      p.count ?? 4,
    );
    const hold: number = p.hold ?? 1;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    if (
      p.kind === "karateStanceTransfer" ||
      p.kind === "taiChiTransfer" ||
      p.kind === "taekwondoStanceReset" ||
      p.kind === "muayThaiStanceReset" ||
      p.kind === "capoeiraGinga" ||
      p.kind === "sumoShiko" ||
      p.kind === "wingChunStance"
    )
      return MartialArtStancePhrase(
        context,
        p.kind,
        hold,
        motionManner(context, p.manner),
      );

    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );

    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const axes: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame({
      origin: { x: 0, y: 0, z: 0 },
      yaw: entry.yaw,
    });
    const forward: IAutoMovieVector3 = axes.direction({
      x: 0,
      y: 0,
      z: 1,
    });
    const leftward: IAutoMovieVector3 = axes.direction({
      x: 1,
      y: 0,
      z: 0,
    });
    const stance: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = {
      left: {
        ankle: context.entry.feet.left.ankle,
        rotation: context.entry.feet.left.rotation,
      },
      right: {
        ankle: context.entry.feet.right.ankle,
        rotation: context.entry.feet.right.rotation,
      },
    };
    const step: number = p.kind === "taiChiPush" ? TAI_CHI_STEP : 0.6;
    const middle: number =
      p.kind === "chokuZuki" ? count * 2 * PUNCH + PUNCH : hold;
    const clock: IAutoMovieMotionClock = motionMannerTime(
      motionClockPhrase({
        prepare: step,
        attack: p.kind === "taiChiPush" ? PUSH : middle,
        follow: p.kind === "taiChiPush" ? PUSH : 0,
        retract: step,
      }),
      modifiers,
    );
    const into: (t: number) => number = clock.envelope(
      ["start", "ready"],
      ["relax", "end"],
    );
    // The span the arms are planned over: the reach to the place, the hold and the return.
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: clock.time("start"),
      ready: clock.time("ready"),
      relax: clock.time("relax"),
      end: clock.time("end"),
    };
    function root(
      offset: (t: number) => IAutoMovieVector3,
    ): IAutoMovieMotionHumanPrimitive {
      return {
        channels: ["root"],
        start: 0,
        end: clock.end,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => ({
          ...posture,
          root: AutoMovieEngineVector3.add(posture.root, offset(t)),
        }),
      };
    }
    function prepareLead(
      side: AutoMovieHumanSide,
      by: IAutoMovieVector3,
    ): (t: number) => IAutoMovieMotionHumanFoot.IPlacement {
      const out: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: AutoMovieEngineVector3.add(stance[side].ankle, by),
        rotation: stance[side].rotation,
      };
      const clearance: number = 0.03 * m.stature;
      const move: ReturnType<typeof prepareHumanLegArc> = prepareHumanLegArc(
        stance[side],
        out,
        clearance,
      );
      return (t: number): IAutoMovieMotionHumanFoot.IPlacement => move(into(t));
    }
    function bearing(t: number): boolean {
      const ratio: number = into(t);
      return ratio <= 0 || ratio >= 1;
    }
    function stepped(
      side: AutoMovieHumanSide,
      lead: (t: number) => IAutoMovieMotionHumanFoot.IPlacement,
    ): IAutoMovieMotionHumanPrimitive {
      return placeHumanLeg({
        body,
        side,
        start: 0,
        end: clock.end,
        placement: (
          _: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement => lead(t),
        planted: bearing,
      });
    }
    function rest(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanArmAngles.IAngles {
      return prepareHumanArmAnglesAngles(side)(context.entry.pose);
    }
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];
    // The right foot stands throughout; the left steps out over the way into
    // the stance and back over the way out of it, and bears between.
    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      {
        part: "rightFoot",
        kind: "plant",
        start: 0,
        end: 1,
        support: { kind: "ground" },
      },
      {
        part: "leftFoot",
        kind: "plant",
        start: clock.time("ready") / clock.end,
        end: clock.time("relax") / clock.end,
        support: { kind: "ground" },
      },
    ];

    if (p.kind === "horseStance" || p.kind === "chokuZuki") {
      const apart: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(stance.left.ankle, stance.right.ankle),
        leftward,
      );
      const out: number = Math.max(
        0,
        4 * m.shoulderHalfWidth * modifiers.extent - apart,
      );
      const sink: number = 0.2 * m.thigh * modifiers.extent;
      primitives.push(
        stepped(
          "left",
          prepareLead("left", AutoMovieEngineVector3.scale(leftward, out)),
        ),
        root((t: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(leftward, (out / 2) * into(t)),
            {
              x: 0,
              y: -sink * into(t),
              z: 0,
            },
          ),
        ),
      );
    }
    if (p.kind === "chokuZuki") {
      // Punch i starts at `ready + 2 i PUNCH`, by the right hand first.
      const ready: number = clock.time("ready");
      const len: number = PUNCH * modifiers.tempo;
      function start(i: number): number {
        return ready + 2 * i * PUNCH * modifiers.tempo;
      }
      function prepareExtended(
        side: AutoMovieHumanSide,
      ): (t: number) => number {
        const first: number = side === "right" ? 0 : 1;
        const opening: number = start(first);
        return (t: number): number => {
          if (t < opening) return 0;

          // Each arm's three-unit pulse fits inside its four-unit period.
          // Check the next authored start to preserve the exact phase if
          // floating-point division rounds the estimated cycle down.
          let i: number = first + 2 * Math.floor((t - opening) / (4 * len));
          if (t >= start(i + 2)) i += 2;
          if (i >= count) return 0;
          const a: number = start(i);
          const rise: number = Math.min(1, Math.max(0, (t - a) / len));
          const fall: number = Math.min(
            1,
            Math.max(0, (t - a - 2 * len) / len),
          );
          return Math.max(0, rise - fall);
        };
      }
      // The chamber stands outside both the shoulder's line and the flank,
      // the chest's half breadth, by a forearm diameter, at waist height.
      const chamber: IAutoMovieVector3 = {
        x: Math.max(
          m.upperArmRadius + m.forearmRadius,
          m.chestBreadth / 2 + 2 * m.forearmRadius - m.shoulderHalfWidth,
        ),
        y: m.waistHeight - m.shoulderHeight,
        z:
          HUMAN_TARGET_GRID_DISTANCES.close * (m.upperArm + m.forearm) +
          m.forearmRadius / 2,
      };
      const path: IPrepareHumanKnotTrajectoryTrajectory = prepareChokuZukiPath(
        body,
        chamber,
      );
      // The aim's place in the root's frame: the chest's height and an arm's
      // length ahead.
      const aimAhead: IAutoMovieVector3 = {
        x: 0,
        y: prepareHumanTargetGridHeight(body)("chest") * m.stature,
        z: m.upperArm + m.forearm,
      };
      const forwardAxis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
      for (const side of ["left", "right"] as const) {
        const outward: number = side === "left" ? 1 : -1;
        const chamberOffset: IAutoMovieVector3 = {
          ...chamber,
          x: outward * chamber.x,
        };
        const extended: (t: number) => number = prepareExtended(side);
        const shoulder: ReturnType<typeof prepareHumanPlacedJoint> =
          prepareHumanPlacedJoint(body, `${side}UpperArm`);
        primitives.push(
          ...humanPlacedArm({
            body,
            side,
            start: 0,
            end: clock.end,
            rest: rest(side),
            weight: into,
            span,
            // The clock is the law's own, lengthened by a slower tempo.
            together: humanArmPlannedTogether(
              context.handover,
              true,
              context.tempo,
            ),
            surface: "fist",
            shape: "fist",
            place: (posture: IAutoMovieMotionHumanPosture, t: number) => {
              const local: ReturnType<typeof prepareHumanFrame> =
                prepareHumanFrame({
                  origin: shoulder(posture),
                  yaw: posture.yaw,
                });
              const aim: IAutoMovieVector3 = local.point(aimAhead, {
                x: posture.root.x,
                y: 0,
                z: posture.root.z,
              });

              // The fist's ratios of the way from chamber to aim, inward and
              // ahead, on the punch's prepared path (`prepareChokuZukiPath`).
              const from: IAutoMovieVector3 = chamberOffset;
              const to: IAutoMovieVector3 = local.local(aim);
              const ratio: readonly number[] = path.position(extended(t));
              return {
                point: local.point({
                  x: from.x + (to.x - from.x) * ratio[0]!,
                  y: from.y + (to.y - from.y) * ratio[1]!,
                  z: from.z + (to.z - from.z) * ratio[1]!,
                }),
                facing: local.direction(forwardAxis),
              };
            },
            bend: "tucked",
          }),
        );
      }
    }
    if (p.kind === "taiChiPush") {
      const stride: number = 0.35 * m.stature * modifiers.extent;
      const arm: number = m.upperArm + m.forearm;
      const near: number = TAI_CHI_READY_REACH * arm;
      const far: number = HUMAN_TARGET_GRID_DISTANCES.far * arm;
      const inside: number =
        (1 - HUMAN_TARGET_GRID_LATERALS.inside) * m.shoulderHalfWidth;
      const below: number = m.chestHeight - m.shoulderHeight;
      const shift: (t: number) => number = clock.envelope(
        ["strokeStart", "stroke"],
        ["stroke", "strokeEnd"],
      );
      const arc: (t: number) => IAutoMovieMotionHumanFoot.IPlacement =
        prepareLead("left", AutoMovieEngineVector3.scale(forward, stride));
      const across: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
        AutoMovieEngineVector3.prepareLerp(
          stance.left.ankle,
          arc(span.ready).ankle,
        );
      // Clear the floor before moving across it and arrive over the plant
      // before lowering. Each end takes the first or last quarter of the arc.
      const entryLift: number = (span.ready - span.start) / 4;
      const returnLift: number = (span.end - span.relax) / 4;
      const travelKeys: readonly IAutoMovieMotionClockInstant[] = [
        { name: "stepLifted", time: span.start + entryLift },
        { name: "stepAbovePlant", time: span.ready - entryLift },
        { name: "returnLifted", time: span.relax + returnLift },
        { name: "returnAbovePlant", time: span.end - returnLift },
      ];
      const travel: (t: number) => number = motionClock(clock.end, travelKeys).envelope(
        ["stepLifted", "stepAbovePlant"],
        ["returnLifted", "returnAbovePlant"],
      );
      const advance = (t: number): IAutoMovieMotionHumanFoot.IPlacement => {
        const raised: IAutoMovieMotionHumanFoot.IPlacement = arc(t);
        return {
          ...raised,
          ankle: { ...across(travel(t)), y: raised.ankle.y },
        };
      };
      const stepper: IAutoMovieMotionHumanPrimitive = stepped("left", advance);
      const flat: number = humanFootPitch(stance.left.rotation);
      const pitchOf: ReturnType<typeof prepareRangeSteppingFootPitch> =
        prepareRangeSteppingFootPitch(body, "left");
      const range: ReturnType<typeof prepareRangeSteppingFoot> =
        prepareRangeSteppingFoot(body, "left");
      const planted: ReturnType<ReturnType<typeof prepareHumanLegGoal>> =
        prepareHumanLegGoal(body, "right")(entry, stance.right, true);
      const leadGoal: ReturnType<typeof prepareHumanLegGoal> =
        prepareHumanLegGoal(body, "left");
      // The hips travel between the feet and sink until each bearing leg
      // reaches its foot: the bow stance's depth follows from the stride.
      primitives.push(
        humanTrunkPoseSway({
          body,
          start: 0,
          end: clock.end,
          angles: (): IAutoMovieMotionHumanLean.IAngles => ({
            pitch: 0,
            roll: 0,
          }),
          shift: (t: number): IAutoMovieVector3 => ({
            x: 0,
            y: 0,
            z: stride * (0.5 * into(t) + 0.1 * shift(t)),
          }),
          legs: (t: number) => ({
            leftLeg: leadGoal(entry, advance(t), bearing(t)),
            rightLeg: planted,
          }),
        }),
        {
          ...stepper,
          prepare: (
            before: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionHumanPrimitive => {
            // Fit the free ankle on the lowered pelvis at prepared keys.
            // At each plant the stepper writes the original foot placement.
            const pitch: (t: number) => number[] =
              prepareHumanSampledTrajectory({
                start: span.start,
                end: span.end,
                breaks: [span.ready, span.relax],
                marks: travelKeys.map(({ time }): number => time),
                sample: (t: number): number[] => [
                  bearing(t) ? flat : pitchOf(stepper.write(before(t), t)),
                ],
                tolerance: {
                  kind: "absolute",
                  absolute: AutoMovieEngineRomTolerance,
                },
                step: HUMAN_ARM_TRAJECTORY_STEP,
              });
            return {
              ...stepper,
              write: (
                posture: IAutoMovieMotionHumanPosture,
                t: number,
              ): IAutoMovieMotionHumanPosture => {
                const placed: IAutoMovieMotionHumanPosture = stepper.write(
                  posture,
                  t,
                );
                return bearing(t)
                  ? placed
                  : range(placed, undefined, pitch(t)[0]!);
              },
            };
          },
        },
      );
      const open: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
      const upward: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      // As in the linked Tai Chi transfer, the ready palms stand forward of
      // the chest. Starting each one on its shoulder's line gives its thumb
      // room on the way in and back as the palms draw inward through the push.
      const ready: IAutoMovieVector3 = { x: 0, y: below, z: near };
      for (const side of ["left", "right"] as const) {
        const lateral: number = side === "left" ? -inside : inside;
        const shoulder: ReturnType<typeof prepareHumanPlacedJoint> =
          prepareHumanPlacedJoint(body, `${side}UpperArm`);
        const palm: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
          AutoMovieEngineVector3.prepareLerp(ready, {
            x: lateral,
            y: below,
            z: far,
          });
        primitives.push(
          ...humanPlacedArm({
            body,
            side,
            start: 0,
            end: clock.end,
            rest: rest(side),
            weight: into,
            span,
            together: humanArmPlannedTogether(
              context.handover,
              true,
              context.tempo,
            ),
            place: (
              posture: IAutoMovieMotionHumanPosture,
              t: number,
            ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
              const frame: ReturnType<typeof prepareHumanFrame> =
                prepareHumanFrame({
                  origin: shoulder(posture),
                  yaw: posture.yaw,
                });
              return {
                point: frame.point(palm(shift(t))),
                facing: frame.direction(open),
                forward: upward,
              };
            },
            bend: "front",
          }),
        );
      }
    }
    return composeMotionHumanAction({
      base: humanBaseStill(clock.end, entry, contacts),
      clock,
      primitives,
    });
  }
}
