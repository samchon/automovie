import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../internal/phase-clock/composeMotionHumanAction";
import { humanBaseStill } from "../../internal/stance-preparation/humanBaseStill";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { humanPlacedGirdle } from "../../internal/body-placement/humanPlacedGirdle";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { motionClockPhrase } from "../../internal/staged-motion/partner-sequences/motionClockPhrase";
import { motionManner } from "../../compose/internal/motionManner";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";
import { placeHumanLeg } from "../../internal/limb-chain-placement/placeHumanLeg";
import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanLegPhraseBetween } from "../../internal/leg-placement/prepareHumanLegPhraseBetween";
import { prepareHumanPlacedPitch } from "../../internal/body-placement/prepareHumanPlacedPitch";
import { prepareHumanPlacedRoot } from "../../internal/body-placement/prepareHumanPlacedRoot";
import { prepareHumanPlacedWrist } from "../../compose/internal/prepareHumanPlacedWrist";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHumanFrame } from "../../posture/internal/prepareHumanFrame";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";

/*
 * A handstand kicked up from standing, held and stepped down.
 *
 * The hands are placed on the floor a shoulder width apart, as far ahead of the
 * feet as the standing legs let the hips go with the trunk pitched 120 degrees
 * over the hands (provisional). Over the first half of the entry the body folds
 * forward and the hands come down under the shoulders, which stand the arms'
 * reach above the wrists; over the second the trunk swings about the shoulders,
 * which stay where they are, and the legs follow straight until the body stands
 * inverted with the hips over the shoulders and the shoulders over the base of
 * the hands. The exit is the entry reversed: over its first half the legs swing
 * back down about the shoulders while the hands still bear, until the feet
 * stand where they left the floor, and over its second the trunk unfolds over
 * the feet. The entry and the exit take 1.5 s each (provisional) and the hold
 * is the author's. Balance in the hold is by the wrists first (Kerwin and
 * Trewartha 2001); no sway is drafted yet.
 *
 * Events: `handsDown` at the entry's middle, `inverted` (`ready`), `release` at
 * the exit's middle, when the feet bear again and the hands leave the floor,
 * with the phrase instants.
 *
 * Other laws plan the floor rolls, the cartwheel (`cartwheel`), the salto
 * (`salto`), the round-off (`roundOff`), the handspring (`handspring`) and the
 * vault (`vault`). Not drafted: bars and rings, which need swings about a bar
 * support.
 */
export namespace gymnastics {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "gymnastics";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [{ target: "stand", window: "fromRelax", blend: "smooth" }],
    });

  /*
   * The trunk's pitch when the hands touch down, degrees (provisional): the
   * hips above the shoulders, the legs still standing.
   */
  export const DOWN: number = 120;

  /*
   * The share of the straight leg's length from the ankle to the hip when the
   * hands touch down (provisional).
   */
  export const LEG: number = 0.95;

  /*
   * The share of the straight arm's length the shoulders stand above the wrists
   * (provisional): the elbows a little soft.
   */
  export const REACH: number = 0.98;

  /*
   * The entry's and the exit's seconds (provisional).
   */
  export const ENTER: number = 1.5;

  /*
   * The gymnastics's timetable: entered over `ENTER`, held `hold`, left over
   * `ENTER`, the manner's tempo and hold factor applied, with its own cues.
   * Parameter hold: The held seconds.
   * Parameter modifiers: The manner's timing.
   * Returns: The clock.
   */
  export function timetable(
    hold: number,
    modifiers: IAutoMovieMotionManner.IModifiers,
  ): IAutoMovieMotionClock {
    const timed: IAutoMovieMotionClock = motionMannerTime(
      motionClockPhrase({
        prepare: ENTER,
        attack: 0,
        hold,
        retract: ENTER,
      }),
      modifiers,
    );
    // The exit mirrors the entry: the legs swing down over the hands first,
    // the feet landing at `release` half way through, and the trunk unfolds
    // over the standing feet after it.
    const clock: IAutoMovieMotionClock = motionClock(timed.end, [
      ...timed.instants,
      { name: "handsDown", time: timed.time("ready") / 2 },
      { name: "inverted", time: timed.time("ready") },
      {
        name: "release",
        time: (timed.time("relax") + timed.end) / 2,
      },
    ]);
    return clock;
  }
  /*
   * Plan a handstand.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hold is negative.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymnastics.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanGymnastics.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const hold: number = p.hold ?? 2;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const clock: IAutoMovieMotionClock = timetable(hold, modifiers);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const frame = prepareHumanFrame({
      origin: { x: entry.root.x, y: 0, z: entry.root.z },
      yaw: entry.yaw,
    });
    const forward: IAutoMovieVector3 = frame.direction({ x: 0, y: 0, z: 1 });
    // The wrist of a palm laid flat on the floor, from the palm's point.
    const laid: IAutoMovieVector3 = prepareHumanPlacedWrist(
      body,
      "left",
    )({
      point: { x: 0, y: 0, z: 0 },
      facing: { x: 0, y: -1, z: 0 },
      forward,
    });
    const height: number = laid.y + REACH * (m.upperArm + m.forearm);
    const girdle: IAutoMovieVector3 = humanPlacedGirdle(body);
    const hipsRest: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex.hips]!;
    const hipFromGirdle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hipsRest,
      girdle,
    );
    const standing: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      entry.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(entry),
        hipsRest,
      ),
    );
    // The hips from the shoulders at the hands' touchdown, in the entry's frame.
    const carried: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading({ yaw: 0, pitch: DOWN, roll: 0 }),
      hipFromGirdle,
    );
    // The hips go as far ahead of the ankles as the planted legs reach at that height.
    const ankles: number =
      (frame.local(context.entry.feet.left.ankle).z +
        frame.local(context.entry.feet.right.ankle).z) /
      2;
    const drop: number = height + carried.y - m.ankleHeight;
    const leg: number = LEG * (m.thigh + m.shank);
    const ahead: number =
      ankles + Math.sqrt(Math.max(0, leg * leg - drop * drop)) - carried.z;
    const shoulders: IAutoMovieVector3 = frame.point({
      x: 0,
      y: height,
      z: ahead,
    });
    // The shoulders stand over the middle of the hand's base, between the wrist and the palm.
    const hands: IAutoMovieVector3 = frame.point({
      x: 0,
      y: 0,
      z: ahead - AutoMovieEngineVector3.dot(laid, forward) / 2,
    });
    const down: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulders,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({ yaw: entry.yaw, pitch: DOWN, roll: 0 }),
        hipFromGirdle,
      ),
    );
    // The pitch that stands the hips straight above the shoulders.
    const inverted: number = prepareHumanPlacedPitch(body)(-Infinity);
    const upperRoot = prepareHumanPlacedRoot(girdle);
    const lowered = AutoMovieEngineVector3.prepareLerp(standing, down);
    const rise: number = inverted - DOWN;
    // The share of the way into the inverted pose: the fold over the entry's
    // first half and the swing over its second, then the swing undone over
    // the exit's first half and the fold over its second, so at every
    // instant the hands or the feet bear.
    const fold: (t: number) => number = clock.envelope(
      ["start", "handsDown"],
      ["release", "end"],
    );
    const swing: (t: number) => number = clock.envelope(
      ["handsDown", "inverted"],
      ["relax", "release"],
    );
    const primitives: IAutoMovieMotionHumanPrimitive[] = [
      {
        channels: ["root", "trunk"],
        start: 0,
        end: clock.end,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          const folded: number = fold(t);
          const swung: number = swing(t);
          const pitched: IAutoMovieMotionHumanPosture = {
            ...posture,
            pitch: posture.pitch + DOWN * folded + rise * swung,
          };

          // The two places agree wherever the swing is nil and the fold full,
          // at `handsDown` and at `release`, so the change of support is
          // continuous.
          return {
            ...pitched,
            root:
              swung > 0
                ? upperRoot(pitched, shoulders)
                : AutoMovieEngineVector3.subtract(
                    lowered(folded),
                    AutoMovieEngineQuaternion.rotateVector(
                      humanPostureHeading(pitched),
                      hipsRest,
                    ),
                  ),
          };
        },
      },
    ];
    for (const side of ["left", "right"] as const) {
      const shoulder: IAutoMovieVector3 = {
        x: (side === "left" ? 1 : -1) * m.shoulderHalfWidth,
        y: 0,
        z: 0,
      };
      primitives.push(
        ...humanPlacedArm({
          body,
          side,
          start: 0,
          end: clock.end,
          rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
          weight: fold,
          place: (
            posture: IAutoMovieMotionHumanPosture,
          ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => ({
            point: prepareHumanFramePoint({ origin: hands, yaw: posture.yaw })(
              shoulder,
            ),
            facing: { x: 0, y: -1, z: 0 },
            forward,
          }),
          bend: "raised",
        }),
      );
      const stance: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: context.entry.feet[side].ankle,
        rotation: context.entry.feet[side].rotation,
      };
      const ankleRest: IAutoMovieVector3 =
        body.rest[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftFoot
            : AutoMovieEngineBoneIndex.rightFoot
        ]!;
      primitives.push(
        placeHumanLeg({
          body,
          side,
          start: 0,
          end: clock.end,
          placement: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieMotionHumanFoot.IPlacement => {
            // The straight leg's ankle and foot as the pitched body carries them.
            const turn: IAutoMovieQuaternion = humanPostureHeading(posture);
            const carried: IAutoMovieMotionHumanFoot.IPlacement = {
              ankle: AutoMovieEngineVector3.add(
                posture.root,
                AutoMovieEngineQuaternion.rotateVector(turn, ankleRest),
              ),
              rotation: turn,
            };
            return prepareHumanLegPhraseBetween(stance, carried)(swing(t));
          },
          planted: (t: number): boolean => swing(t) <= 0,
        }),
      );
    }
    return composeMotionHumanAction({
      base: humanBaseStill(clock.end, entry, [
        {
          part: "leftHand",
          kind: "plant",
          start: clock.time("handsDown") / clock.end,
          end: clock.time("release") / clock.end,
          support: { kind: "ground" },
        },
        {
          part: "rightHand",
          kind: "plant",
          start: clock.time("handsDown") / clock.end,
          end: clock.time("release") / clock.end,
          support: { kind: "ground" },
        },
      ]),
      clock,
      primitives,
      contact: "inverted",
    });
  }
}
