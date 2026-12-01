import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmPlannedTogether } from "../../compose/internal/AutoMovieMotionHumanArmPlanned";
import { humanLegArc } from "../../compose/internal/humanLegArc";
import { humanLegGoal } from "../../compose/internal/humanLegGoal";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { humanPlacedJoint } from "../../compose/internal/humanPlacedJoint";
import { HUMAN_TARGET_GRID_DISTANCES } from "../../compose/internal/HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_LATERALS } from "../../compose/internal/HUMAN_TARGET_GRID_LATERALS";
import { humanTargetGridHeight } from "../../compose/internal/humanTargetGridHeight";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionManner } from "../../compose/internal/motionManner";
import { prepareMotionClockEnvelope } from "../../compose/internal/prepareMotionClockEnvelope";
import { HumanPerformanceTempo } from "../../perform/internal/HumanPerformanceTempo";
import { MartialArtStancePhrase } from "./MartialArtStancePhrase";
import { prepareChokuZukiPath } from "./prepareChokuZukiPath";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "../../posture/internal/IPrepareHumanKnotTrajectoryTrajectory";
import { humanTrunkPoseSway } from "../../compose/internal/humanTrunkPoseSway";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { motionMannerTime } from "../../compose/internal/motionMannerTime";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFrameLocal } from "../../posture/internal/humanFrameLocal";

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
 * - Tai chi push: the lead foot steps ahead 0.35 statures (provisional) over 3 s
 *   as the hips come half the step forward and sink until both legs reach their
 *   feet; over 3 s more the weight shifts to six tenths of the step as the
 *   palms push from before the chest to an arm's reach ahead, then shifts back
 *   over 3 s, and the foot returns over 3 s: the slow, continuous form of tai
 *   chi (Wu and Hitt 2005).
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

  /*
   * Plan a martial-art technique.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the count is not a positive whole number or the
   * hold is negative.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanMartialArt.IParams = context.params;
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
      body.measure;
    const count: number = AutoMovieMotionHumanRefusal.Bound.whole("count", p.count ?? 4);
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
      return stancePhrase(context, p.kind, hold);

    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );

    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const axes: IAutoMovieMotionHumanFrame = {
      origin: { x: 0, y: 0, z: 0 },
      yaw: entry.yaw,
    };
    const forward: IAutoMovieVector3 = humanFramePoint(axes, {
      x: 0,
      y: 0,
      z: 1,
    });
    const leftward: IAutoMovieVector3 = humanFramePoint(axes, {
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
    // Tai chi is slow throughout: its step takes the push's time.
    const step: number = p.kind === "taiChiPush" ? PUSH : 0.6;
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
    const into: (t: number) => number = prepareMotionClockEnvelope(
      clock,
      ["start", "ready"],
      ["relax", "end"],
    );
    // The span the arms are planned over: the reach to the place, the hold and the return.
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: clock.at("start"),
      ready: clock.at("ready"),
      relax: clock.at("relax"),
      end: clock.at("end"),
    };
    function root(
      offset: (t: number) => IAutoMovieVector3,
    ): IAutoMovieMotionHumanPrimitive {
      return {
        channels: ["root"],
        from: 0,
        to: clock.duration,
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
      return (t: number): IAutoMovieMotionHumanFoot.IPlacement =>
        humanLegArc(stance[side], out, clearance, into(t));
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
        from: 0,
        to: clock.duration,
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
      return humanArmAnglesAngles(context.entry.pose, side);
    }
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];
    // The right foot stands throughout; the left steps out over the way into
    // the stance and back over the way out of it, and bears between.
    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      {
        part: "rightFoot",
        kind: "plant",
        from: 0,
        to: 1,
        support: { kind: "ground" },
      },
      {
        part: "leftFoot",
        kind: "plant",
        from: clock.at("ready") / clock.duration,
        to: clock.at("relax") / clock.duration,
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
        root(
          (t: number): IAutoMovieVector3 =>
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
      const ready: number = clock.at("ready");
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
          HUMAN_TARGET_GRID_DISTANCES.close *
            (m.upperArm + m.forearm) +
          m.forearmRadius / 2,
      };
      const path: IPrepareHumanKnotTrajectoryTrajectory = prepareChokuZukiPath(
        body,
        chamber,
      );
      // The aim stands at the chest's height and an arm's length ahead of the
      // root, whatever the posture.
      const aimHeight: number =
        humanTargetGridHeight(body, "chest") * m.stature;
      const aimReach: number = m.upperArm + m.forearm;
      const forwardAxis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
      for (const side of ["left", "right"] as const) {
        const outward: number = side === "left" ? 1 : -1;
        const chamberOffset: IAutoMovieVector3 = {
          ...chamber,
          x: outward * chamber.x,
        };
        const extended: (t: number) => number = prepareExtended(side);
        primitives.push(
          ...AutoMovieMotionHumanPlaced.arm({
            body,
            side,
            from: 0,
            to: clock.duration,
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
              const axes: IAutoMovieMotionHumanFrame = {
                origin: { x: 0, y: 0, z: 0 },
                yaw: posture.yaw,
              };
              const shoulder: IAutoMovieVector3 =
                humanPlacedJoint(
                  body,
                  posture,
                  `${side}UpperArm`,
                );
              const local: IAutoMovieMotionHumanFrame = {
                ...axes,
                origin: shoulder,
              };
              const aim: IAutoMovieVector3 = humanFramePoint(
                {
                  origin: { x: posture.root.x, y: 0, z: posture.root.z },
                  yaw: posture.yaw,
                },
                { x: 0, y: aimHeight, z: aimReach },
              );

              // The fist's ratios of the way from chamber to aim, inward and
              // ahead, on the punch's prepared path (`prepareChokuZukiPath`).
              const from: IAutoMovieVector3 = chamberOffset;
              const to: IAutoMovieVector3 = humanFrameLocal(local, aim);
              const ratio: readonly number[] = path.position(extended(t));
              return {
                point: humanFramePoint(local, {
                  x: from.x + (to.x - from.x) * ratio[0]!,
                  y: from.y + (to.y - from.y) * ratio[1]!,
                  z: from.z + (to.z - from.z) * ratio[1]!,
                }),
                facing: humanFramePoint(axes, forwardAxis),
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
      const near: number = HUMAN_TARGET_GRID_DISTANCES.near * arm;
      const far: number = HUMAN_TARGET_GRID_DISTANCES.far * arm;
      const inside: number =
        (1 - HUMAN_TARGET_GRID_LATERALS.inside) *
        m.shoulderHalfWidth;
      const below: number = m.chestHeight - m.shoulderHeight;
      const shift: (t: number) => number = prepareMotionClockEnvelope(
        clock,
        ["strokeStart", "stroke"],
        ["stroke", "strokeEnd"],
      );
      const advance: (t: number) => IAutoMovieMotionHumanFoot.IPlacement =
        prepareLead("left", AutoMovieEngineVector3.scale(forward, stride));
      const planted: ReturnType<typeof humanLegGoal> = humanLegGoal(
        body,
        entry,
        "right",
        stance.right,
        true,
      );
      // The hips travel between the feet and sink until each bearing leg
      // reaches its foot: the bow stance's depth follows from the stride.
      primitives.push(
        humanTrunkPoseSway({
          body,
          from: 0,
          to: clock.duration,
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
            leftLeg: humanLegGoal(body, entry, "left", advance(t), bearing(t)),
            rightLeg: planted,
          }),
        }),
        stepped("left", advance),
      );
      const open: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
      const upward: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      for (const side of ["left", "right"] as const) {
        const lateral: number = side === "left" ? -inside : inside;
        primitives.push(
          ...AutoMovieMotionHumanPlaced.arm({
            body,
            side,
            from: 0,
            to: clock.duration,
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
            ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => ({
              point: AutoMovieEngineVector3.add(
                humanPlacedJoint(
                  body,
                  posture,
                  `${side}UpperArm`,
                ),
                humanFramePoint(
                  { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
                  {
                    x: lateral,
                    y: below,
                    z: near + (far - near) * shift(t),
                  },
                ),
              ),
              facing: humanFramePoint(
                { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
                open,
              ),
              forward: upward,
            }),
            bend: "front",
          }),
        );
      }
    }
    return composeMotionHumanAction({
      base: humanBaseStill(clock.duration, entry, contacts),
      clock,
      primitives,
    });
  }
}

/*
 * Prepare the shared arm and support clock before exposing the phrase.
 */
function stancePhrase(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMartialArt.IParams>,
  kind: Parameters<typeof MartialArtStancePhrase>[1],
  hold: number,
): IAutoMovieMotionHumanActionPlan {
  return HumanPerformanceTempo.paced(context, (at) =>
    MartialArtStancePhrase(at, kind, hold, motionManner(at, at.params.manner)),
  );
}
