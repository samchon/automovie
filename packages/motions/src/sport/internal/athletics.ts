import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { humanArmPlannedTogether } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { prepareHumanLegArc } from "../../compose/internal/prepareHumanLegArc";

import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { prepareHumanFootRelax } from "../../compose/internal/prepareHumanFootRelax";
import { prepareHumanFootSwing } from "../../compose/internal/prepareHumanFootSwing";
import { motionManner } from "../../compose/internal/motionManner";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { athleticsClock } from "./athleticsClock";
import { athleticsSetPrimitives } from "./athleticsSetPrimitives";
import { sprintStartBlocks } from "./sprintStartBlocks";
import { sprintStartSet } from "./sprintStartSet";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBlendHumanJointBetween } from "../../posture/internal/prepareBlendHumanJointBetween";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { prepareHumanFootRelaxLoad } from "../../compose/internal/prepareHumanFootRelaxLoad";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";

/*
 * The sprint start's crouch into the set position and its hold until the gun :
 * the hands on the start line, the front foot and the rear foot on their
 * blocks.
 *
 * The set position is solved from measured block settings and one measured
 * angle: the anthropometry-driven setting of Cavedon et al. (2019, PLoS One
 * 14:e0213979, table 2) puts the front block 0.60 of the leg's length behind
 * the line and the rear block 0.45 of it behind the front, and the front knee
 * stands at 90 degrees (their 90, SD 8; Harland and Steele 1997's "about 90").
 * The hands lie on the line a shoulder width apart with the four support frames
 * fixed by the measured body. One whole-body fit (`sprintStartSet`) keeps those
 * supports, the front knee at 90, rear knee within 117 +/- 11 and front hip
 * within 43 +/- 6 degrees, and the sex-matched centre of mass behind the line.
 * Arm extension is free, rather than a fixed fraction consuming a degree of
 * freedom the measured posture needs. Hip height and the trunk's inclination
 * are results of that shared constrained fit.
 *
 * The crouch takes 1.5 s (provisional): the front foot steps back to its block
 * over the first half, the rear foot over the second, while the hips travel and
 * the trunk pitches down. With an authored drive, the hands leave at the gun,
 * the rear foot leaves next, and the front foot pushes to block exit. Slawinski
 * et al. (2010, PMID 19935105) separate these phases; this pass stages the hip
 * acceleration and rear-foot recovery while the front foot still bears. The
 * drive's shape shares are provisional. The first airborne stride belongs to
 * the subsequent act.
 *
 * With `on`, the feet sit on a placed starting block's `front` and `rear`
 * plates instead of the body-scaled setting, each ball at its plate's lower
 * edge, and bear on that prop; the plate on the runner's left or right decides
 * the front foot. The front knee then keeps within its measured spread (90 +/-
 * 8) and the centre of mass follows from the plates.
 *
 * Events: `onYourMarks`, `set`, `gun`, and when driving, `rearBlockOff` and
 * `blockExit`. The knee-down marks posture is a separate phase.
 */
export namespace athletics {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "athletics";

  /*
   * Cancel table: the gun releases the start into a run.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "run", window: "fromRelax", blend: "reflex" },
        { target: "stand", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * The front knee's included angle in the set, degrees: 90 (SD 8) measured
   * with the anthropometry-driven block setting (Cavedon et al. 2019, PLoS One
   * 14:e0213979, table 2), Harland and Steele's (1997) "about 90".
   */
  export const FRONT: number = sprintStartSet.FRONT;

  /*
   * The front block's distance behind the start line, a share of the leg's
   * length (greater trochanter to lateral malleolus): the anthropometry-driven
   * setting (Cavedon et al. 2019, table 2).
   */
  export const FRONT_DISTANCE: number = sprintStartSet.FRONT_DISTANCE;

  /*
   * The rear knee's included angle in the set, degrees (`sprintStartSet.REAR`),
   * from which the rear block is placed.
   */
  export const REAR: readonly [number, number] = sprintStartSet.REAR;

  /*
   * The front hip's included angle in the set, degrees (`sprintStartSet.HIP`).
   */
  export const HIP: readonly [number, number] = sprintStartSet.HIP;

  /*
   * The whole body's centre of mass behind the start line in the set, metres
   * along the ground, by the sprinter's sex as the sources stratify it: 22.9 cm
   * for elite men (Slawinski et al. 2010, J Strength Cond Res 24:896, n = 6)
   * and 16.2 cm for world-class women (Ciacci et al. 2017, J Sports Sci
   * 35:1270, n = 4), both read as Valamatos et al. 2022 report them (Int J
   * Environ Res Public Health 19:4074, section 4.1.2), the primary texts being
   * closed.
   */
  export const CENTRE: Readonly<Record<CENTREEntryItem, number>> =
    sprintStartSet.CENTRE;

  /*
   * The front block's face from the floor, degrees (provisional, within a
   * competition block's adjustment).
   */
  export const FRONT_BLOCK: number = sprintStartSet.FRONT_BLOCK;

  /*
   * The rear block's face from the floor, degrees (provisional, within a
   * competition block's adjustment).
   */
  export const REAR_BLOCK: number = sprintStartSet.REAR_BLOCK;

  /*
   * The arm extension of the initial geometric guess (provisional), owned by
   * sprintStartSet; the fitted stance is free to change it.
   */
  export const REACH: number = sprintStartSet.REACH;

  /*
   * The crouch's seconds (provisional, `athleticsClock.CROUCH`).
   */
  export const CROUCH: number = athleticsClock.CROUCH;

  /*
   * Plan a sprint start.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hold is negative, the optional drive is not
   * positive, a named block's plates are missing, misaligned or contradict
   * `front` (`sprintStartBlocks`), or the set cannot be fitted to them.
   */
  export function template(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const start: ReturnType<typeof planHumanAction> = planHumanAction(
      plan(context),
      context,
    );
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "sprintStart", length: start.end, fixed: true, event: false },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: prepareHumanPlan(start),
      parts: [],
      family: "athletics",
      interrupts,
      ...(start.decisive === undefined ? {} : { decisive: start.decisive }),
    });
  }

  function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanAthletics.IParams = context.params;
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const hold: number = p.hold ?? 1.5;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    if (p.drive !== undefined)
      AutoMovieMotionHumanRefusal.Bound.above("drive", p.drive, 0, "s");
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const blocks: sprintStartBlocks.IPlaced | undefined =
      p.on === undefined
        ? undefined
        : sprintStartBlocks(context, p.on, p.front);
    const front: AutoMovieHumanSide = blocks?.front ?? p.front ?? "left";
    const rear: AutoMovieHumanSide = front === "left" ? "right" : "left";
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const target: ReturnType<typeof sprintStartSet> = sprintStartSet(
      context,
      entry,
      front,
      p.sex ?? "male",
      blocks?.feet,
    );
    const clock: IAutoMovieMotionClock = athleticsClock(
      hold,
      p.drive,
      modifiers,
    );
    const gun: number = clock.time("gun");
    const end: number = clock.end;
    const rearOff: number = gun + (end - gun) / 2;
    const bears: (t: number) => number = prepareHumanFootRelaxLoad(rearOff);
    const drive: (t: number) => number =
      p.drive === undefined
        ? (): number => 0
        : (t: number): number =>
            Math.max(0, Math.min(1, (t - gun) / (end - gun)));
    const ready: number = clock.time("ready");
    const into: (t: number) => number = prepareMotionClock(
      clock,
      "start",
      "ready",
    ).progress;
    // The hands release the track at the gun and open into the drive.
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: clock.time("start"),
      ready: clock.time("ready"),
      relax: p.drive === undefined ? end : gun,
      end: clock.time("end"),
    };
    const hipsRest: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex.hips]!;
    const standingHips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      entry.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(entry),
        hipsRest,
      ),
    );
    const hipsAt: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
      AutoMovieEngineVector3.prepareLerp(standingHips, target.hips);
    const ahead: IAutoMovieVector3 = humanFrameForward(entry.yaw);
    const push: IAutoMovieVector3 = {
      ...AutoMovieEngineVector3.scale(ahead, 0.12 * body.measure.stature),
      y: 0.04 * body.measure.stature,
    };
    const pitchDelta: number = target.pitch - entry.pitch;
    // A trunk joint's flexion, carried from the entered posture to the set's
    // by a ratio.
    function prepareFlexed(
      bone: athleticsSetPrimitives.PlanFlexedBone,
    ): (
      joints: IAutoMovieMotionHumanPosture["joints"],
      ratio: number,
    ) => readonly [number, number, number] {
      const change: number =
        (target.joints[bone]?.[0] ?? 0) - (entry.joints[bone]?.[0] ?? 0);
      return (
        joints: IAutoMovieMotionHumanPosture["joints"],
        ratio: number,
      ): readonly [number, number, number] => {
        const was: readonly [number, number, number] = joints[bone] ?? [
          0, 0, 0,
        ];
        return [was[0] + change * ratio, was[1], was[2]];
      };
    }
    const flexed: athleticsSetPrimitives.IPrepared["flexed"] = {
      spine: prepareFlexed("spine"),
      chest: prepareFlexed("chest"),
    };
    const primitives: IAutoMovieMotionHumanPrimitive[] = athleticsSetPrimitives(
      {
        clock,
        into,
        drive,
        pitchDelta,
        target,
        flexed,
        hipsAt,
        push,
        hipsRest,
      },
    );
    for (const [side, from, to] of [
      [front, "start", "half"],
      [rear, "half", "ready"],
    ] as const) {
      const stance: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: context.entry.feet[side].ankle,
        rotation: context.entry.feet[side].rotation,
      };
      const block: IAutoMovieMotionHumanFoot.IPlacement = target.feet[side];
      // The step back into the block leaves the floor before it travels and
      // sets down after it stops (`motionHumanFootSwing`): an arc
      // rising on the travel's own share slid the toes along the track.
      const trajectory: ReturnType<typeof prepareHumanFootSwing> =
        prepareHumanFootSwing(
          body,
          side,
          stance,
          block,
          0.05 * body.measure.stature,
        );
      const relax: ReturnType<typeof prepareHumanFootRelax> =
        prepareHumanFootRelax(body, side);
      const recovery: ReturnType<typeof prepareHumanLegArc> | undefined =
        p.drive === undefined || side === front
          ? undefined
          : prepareHumanLegArc(
              block,
              {
                ankle: AutoMovieEngineVector3.add(block.ankle, {
                  ...AutoMovieEngineVector3.scale(
                    ahead,
                    0.24 * body.measure.stature,
                  ),
                  y: 0.11 * body.measure.stature,
                }),
                rotation: stance.rotation,
              },
              0.04 * body.measure.stature,
            );
      const half: number = ready / 2;
      const a: number = from === "start" ? 0 : half;
      const b: number = to === "half" ? half : ready;
      function stepping(t: number): number {
        return Math.min(1, Math.max(0, (t - a) / (b - a)));
      }
      const leg: IAutoMovieMotionHumanPrimitive = placeHumanLeg({
        body,
        side,
        start: 0,
        end: clock.end,
        placement: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement => {
          // The rear foot recovering off its block bears nothing, so it
          // keeps within the passive dorsal range.
          if (recovery !== undefined && t > rearOff)
            return relax(
              posture,
              recovery((t - rearOff) / (end - rearOff)),
              0,
              false,
            );
          const ratio: number = stepping(t);
          // A foot stepping back into its block bears nothing on the way,
          // so it too keeps within the passive dorsal range.
          if (ratio > 0 && ratio < 1)
            return relax(posture, trajectory(ratio), 0, false);
          // A rear foot that leaves its block sheds the weight before it
          // lifts, its heel rising about the toes' joint, so it leaves
          // within the passive dorsal range.
          if (recovery !== undefined && t > b)
            return relax(posture, trajectory(ratio), bears(t));
          return trajectory(ratio);
        },
        planted: (t: number): boolean => {
          if (recovery !== undefined && t > rearOff) return false;
          const ratio: number = stepping(t);
          return ratio <= 0 || ratio >= 1;
        },
      });
      const toes: AutoMovieHumanoidBone = `${side}Toes`;
      const articulated: ReturnType<
        ReturnType<typeof prepareBlendHumanJointBetween>
      > = prepareBlendHumanJointBetween(body, toes)(
        entry.joints[toes] ?? [0, 0, 0],
        target.joints[toes] ?? [0, 0, 0],
      );
      primitives.push({
        ...leg,
        reads: ["root", `${side}Leg`],
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          // The block fit placed both the rigid foot and the toe hinge.
          // Preserve that hinge as the foot lands and through its hold.
          const moved: IAutoMovieMotionHumanPosture = leg.write(posture, t);
          return {
            ...moved,
            joints: {
              ...moved.joints,
              [toes]: articulated(
                into(t) *
                  (recovery === undefined
                    ? 1
                    : 1 - Math.max(0, 2 * drive(t) - 1)),
              ),
            },
          };
        },
      });
    }
    for (const side of ["left", "right"] as const)
      primitives.push(
        ...humanPlacedArm({
          body,
          side,
          start: 0,
          end: clock.end,
          rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
          weight: (t: number): number => into(t) * (1 - drive(t)),
          span,
          // The clock is the law's own, lengthened by a slower tempo.
          together: humanArmPlannedTogether(
            context.handover,
            true,
            context.tempo,
          ),
          place: () => target.palms[side],
          // The set's own bridge hand (`sprintStartSetHands`), the hand the fit stood on the line.
          shape: "bridge",
          bend: "front",
        }),
      );
    // Feet on a placed block bear on that prop, so its frame carries them.
    const footSupport: IAutoMovieMotionHumanContactWindow["support"] =
      p.on === undefined ? { kind: "ground" } : { kind: "prop", subject: p.on };
    return composeMotionHumanAction({
      base: humanBaseStill(clock.end, entry, [
        {
          part: "leftFoot",
          kind: "plant",
          start: clock.time("ready") / clock.end,
          end: p.drive !== undefined && rear === "left" ? rearOff / end : 1,
          support: footSupport,
        },
        {
          part: "rightFoot",
          kind: "plant",
          start: clock.time("ready") / clock.end,
          end: p.drive !== undefined && rear === "right" ? rearOff / end : 1,
          support: footSupport,
        },
        {
          part: "leftHand",
          kind: "plant",
          start: clock.time("ready") / clock.end,
          end: p.drive === undefined ? 1 : gun / end,
          support: { kind: "ground" },
        },
        {
          part: "rightHand",
          kind: "plant",
          start: clock.time("ready") / clock.end,
          end: p.drive === undefined ? 1 : gun / end,
          support: { kind: "ground" },
        },
      ]),
      clock,
      primitives,
      contact: "set",
    });
  }
}

/*
 * The alternatives of `CENTREEntryItem`'s site.
 */
type CENTREEntryItem = "female" | "male";
