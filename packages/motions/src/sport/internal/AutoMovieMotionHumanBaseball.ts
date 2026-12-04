import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionManner,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanArmPlannedTogether } from "../../compose/internal/humanArmPlannedTogether";
import { humanBasePlants } from "../../compose/internal/humanBasePlants";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanHandShape } from "../../compose/internal/humanHandShape";
import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { humanTrunkPoseCrouch } from "../../internal/trunk-pose/humanTrunkPoseCrouch";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { motionManner } from "../../compose/internal/motionManner";
import { motionMannerTime } from "../../internal/phase-clock/motionMannerTime";
import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanLegArc } from "../../compose/internal/prepareHumanLegArc";
import { prepareHumanPlacedJoint } from "../../compose/internal/prepareHumanPlacedJoint";
import { exerciseDrop } from "../../internal/workout-planning/exerciseDrop";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import {
  prepareAlignHumanHandSurface,
} from "../../posture/internal/prepareAlignHumanHandSurface";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { baseballGroundBall } from "./baseballGroundBall";

/*
 * Baseball and softball positions without the bat's swing or the pitch : the
 * catcher's crouch, fielding a ground ball, and the batting stance with its
 * load. The glove hand is the left; no glove or bat is held.
 *
 * - Catcher's crouch: the hips sink to a half squat (`exercise.drop`, provisional
 *   for a catcher) with the trunk pitched 20 degrees, the glove presented palm
 *   forward 0.6 of the arm ahead of the crouched chest and the protected
 *   throwing fist behind the right leg (Baseball Canada, Playing Catcher, part
 *   1, https://baseball.ca/?alias=playing-catcher-part-1&lang=english).
 * - Ground ball: a squat to parallel thighs with the trunk inclined, the spine
 *   taking what the folded hips leave the pelvis
 *   (`humanTrunkPoseSunk`), until the shoulders stand where the
 *   reaching arm takes the glove, which stands on its fingertips on the floor
 *   0.3 of the arm ahead of them, open forward and up, the throwing hand above
 *   it to cover the ball (provisional places).
 * - Batting stance: the left foot steps out to two shoulder widths, the knees
 *   give 3 % of the stature, both fists stacked on the implied bat's handle
 *   `HANDS` of the arm ahead of the right shoulder; the load at the stroke
 *   draws the hands a tenth of the arm back (provisional; the load precedes the
 *   stride, Welch et al. 1995).
 *
 * Each is a phrase: into the position in 0.8 s, held, and back to standing in
 * 0.8 s (provisional).
 *
 * Not drafted: the swing, the bunt and the check swing (the implement strike
 * owner's, whose file does not exist yet), the pitch (a row of the throw law),
 * the windmill pitch, the catcher's throw and base running slides.
 */
export namespace AutoMovieMotionHumanBaseball {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "baseball";

  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "throwObject", window: "fromRelax", blend: "quick" },
        { target: "run", window: "fromRelax", blend: "quick" },
      ],
    });

  /*
   * How far ahead of the chest the catcher presents the glove, arm lengths
   * (provisional).
   */
  export const PRESENT: number = 0.6;

  /*
   * How far ahead of the shoulders the fielder's glove meets the floor, arm
   * lengths (provisional).
   */
  export const AHEAD: number = 0.3;

  /*
   * The share of the straight arm's length from the fielder's shoulder to the
   * glove's wrist (provisional): the elbow a little soft.
   */
  export const REACH: number = 0.95;

  /*
   * The most a fielder's trunk inclines, degrees: the top of the search for the
   * ground ball's inclination.
   */
  export const INCLINED: number = 130;

  /*
   * How far ahead of the right shoulder the batter's fists hold the handle, arm
   * lengths (provisional): the elbows fold no closer than their flexion range.
   */
  export const HANDS: number = 0.45;

  /*
   * A baseball action's timetable: 0.8 s to get ready, a 0.3 s attack, the hold
   * and a 0.8 s return, the manner's timing applied.
   * Parameter hold: The held seconds.
   * Parameter modifiers: The manner's timing.
   * Returns: The clock.
   */
  export function timetable(
    hold: number,
    modifiers: IAutoMovieMotionManner.IModifiers,
  ): IAutoMovieMotionClock {
    const clock: IAutoMovieMotionClock = motionMannerTime(
      motionClockPhrase({
        prepare: 0.8,
        attack: 0.3,
        hold,
        retract: 0.8,
      }),
      modifiers,
    );
    return clock;
  }
  /*
   * Plan a baseball position.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the hold is negative.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanBaseball.IParams = context.params;
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
      body.measure;
    const hold: number = p.hold ?? 1;
    AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
    const modifiers: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      p.manner,
    );
    const clock: IAutoMovieMotionClock = timetable(hold, modifiers);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const into: (t: number) => number = clock.envelope(
      ["start", "ready"],
      ["relax", "end"],
    );
    const stroke: (t: number) => number = clock.ratio("strokeStart", "stroke");
    // The span the arms are planned over: the reach to the place, the hold and the return.
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: clock.time("start"),
      ready: clock.time("ready"),
      relax: clock.time("relax"),
      end: clock.time("end"),
    };
    function local(
      posture: IAutoMovieMotionHumanPosture,
      v: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return prepareHumanFramePoint({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(v);
    }
    const rests: Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles> = {
      left: prepareHumanArmAnglesAngles("left")(context.entry.pose),
      right: prepareHumanArmAnglesAngles("right")(context.entry.pose),
    };
    function crouch(
      depth: number,
      pitch: number,
      legs?: readonly AutoMovieHumanSide[],
    ): IAutoMovieMotionHumanPrimitive {
      return humanTrunkPoseCrouch({
        body,
        standing: entry,
        clock,
        rise: ["start", "ready"],
        fall: ["relax", "end"],
        depth: depth * modifiers.extent,
        pitch,
        ...(legs === undefined ? {} : { legs }),
      });
    }
    /*
     * Build a placed arm over the prepared baseball clock.
     */
    function placed(
      side: AutoMovieHumanSide,
      place: IAutoMovieMotionHumanPlaced.IArm["place"],
      shape: IAutoMovieMotionHumanHand.Shape,
      bend: IAutoMovieMotionHumanPlaced.IArm["bend"],
      together?: IAutoMovieMotionHumanArmPlanned.ITogether,
    ): IAutoMovieMotionHumanPrimitive[] {
      return humanPlacedArm({
        body,
        side,
        start: 0,
        end: clock.end,
        rest: rests[side],
        weight: into,
        span,
        // The clock is the law's own, lengthened by a slower tempo: an arm
        // planned alone takes a group of its own that says so.
        together:
          together ??
          humanArmPlannedTogether(
            context.handover,
            true,
            context.tempo,
          ),
        place,
        surface: shape === "fist" ? "grip" : "palm",
        shape,
        bend,
      });
    }
    const primitives: IAutoMovieMotionHumanPrimitive[] = [];
    let contacts: IAutoMovieMotionHumanContactWindow[] =
      humanBasePlants();
    const arm: number = m.upperArm + m.forearm;

    switch (p.kind) {
      case "catcherCrouch": {
        // Keep the hand guarded at the proximal edge of the thigh. The
        // thigh and forearm radii give a passage around its outer side as
        // the thigh swings forward under the catcher.
        const thigh: IAutoMovieMotionHumanActionContext["body"]["surfaces"]["regions"]["thighOuterRight"] =
          body.surfaces.regions.thighOuterRight;
        const target: IAutoMovieVector3 = {
          x: thigh.point.x - m.forearmRadius,
          y: 0,
          z: -m.thighRadius - m.forearmRadius,
        };
        const grip: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
          body,
          "right",
          "grip",
          "fist",
        )();
        const rotation: IAutoMovieQuaternion = prepareAlignHumanHandSurface(grip)(
          {
            normal: { x: 0, y: 0, z: -1 },
            forward: { x: 0, y: 1, z: 0 },
          },
        );
        const wrist: IAutoMovieMotionHumanHand.IWrist = HumanHand.preparePlace(
          body,
          "right",
          "grip",
          "fist",
        )(target, rotation);
        const chest = prepareHumanPlacedJoint(body, "chest");
        const gloveOffset: IAutoMovieVector3 = { x: 0, y: 0, z: PRESENT * arm };
        const guard: IAutoMovieHumanLimbGoal = {
          point: wrist.point,
          rotation,
          contact: grip.point,
          bend: { ...wrist.point, x: wrist.point.x - m.upperArm },
          on: thigh.bone,
        };
        primitives.push(
          crouch(exerciseDrop(m, "half"), 20),
          ...placed(
            "left",
            (
              posture: IAutoMovieMotionHumanPosture,
              _t: number,
            ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => ({
              // Ahead of the crouched chest, not of the standing one.
              point: AutoMovieEngineVector3.add(
                chest(posture),
                local(posture, gloveOffset),
              ),
              facing: local(posture, { x: 0, y: 0, z: 1 }),
              forward: { x: 0, y: 1, z: 0 },
            }),
            "flat",
            "forward",
          ),
          humanArmCarryCarried({
            body,
            side: "right",
            start: 0,
            end: clock.end,
            rest: rests.right,
            weight: into,
            span,
            together: humanArmPlannedTogether(
              context.handover,
              true,
              context.tempo,
            ),
            goal: (): IAutoMovieHumanLimbGoal => guard,
          }),
          humanHandShape({
            side: "right",
            shape: "fist",
            start: 0,
            end: clock.end,
            weight: into,
          }),
        );
        break;
      }
      case "groundBall": {
        primitives.push(
          ...baseballGroundBall({
            local: prepareHumanFramePoint({
              origin: { x: 0, y: 0, z: 0 },
              yaw: entry.yaw,
            }),
            entry,
            arm,
            body,
            m,
            modifiers,
            context,
            crouch,
            placed,
            ahead: AHEAD,
            reach: REACH,
            maximumPitch: INCLINED,
          }),
        );
        break;
      }
      case "battingStance": {
        const leftward: IAutoMovieVector3 = local(entry, { x: 1, y: 0, z: 0 });
        const apart: number = AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(
            context.entry.feet.left.ankle,
            context.entry.feet.right.ankle,
          ),
          leftward,
        );
        const out: number = Math.max(0, 4 * m.shoulderHalfWidth - apart);
        const from: IAutoMovieMotionHumanFoot.IPlacement = {
          ankle: context.entry.feet.left.ankle,
          rotation: context.entry.feet.left.rotation,
        };
        const stepped: IAutoMovieMotionHumanFoot.IPlacement = {
          ankle: AutoMovieEngineVector3.add(
            from.ankle,
            AutoMovieEngineVector3.scale(leftward, out),
          ),
          rotation: from.rotation,
        };

        const stepping: ReturnType<typeof prepareHumanLegArc> =
          prepareHumanLegArc(from, stepped, 0.03 * m.stature);

        // The crouch plants the right foot; the left steps out on its own.
        primitives.push(
          crouch(0.03 * m.stature, 10, ["right"]),
          placeHumanLeg({
            body,
            side: "left",
            start: 0,
            end: clock.end,
            placement: (
              _: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieMotionHumanFoot.IPlacement =>
              stepping(into(t)),
            planted: (t: number): boolean => into(t) <= 0 || into(t) >= 1,
          }),
        );
        const shoulder = prepareHumanPlacedJoint(body, "rightUpperArm");
        for (const side of ["left", "right"] as const) {
          const drop: number = side === "left" ? m.hand / 2 : 0;
          const facing: IAutoMovieVector3 = {
            x: side === "left" ? 1 : -1,
            y: 0,
            z: 0,
          };
          primitives.push(
            ...placed(
              side,
              (posture: IAutoMovieMotionHumanPosture, t: number) => {
                // Ahead of the right shoulder's joint, far enough that the folded elbows reach it.
                const handle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
                  shoulder(posture),
                  local(posture, {
                    x: 0,
                    y: 0,
                    z:
                      (HANDS - 0.1 * stroke(t)) * arm,
                  }),
                );
                return {
                  point: {
                    ...handle,
                    y: handle.y - drop,
                  },
                  facing: local(posture, facing),
                  forward: { x: 0, y: 1, z: 0 },
                };
              },
              "fist",
              "folded",
            ),
          );
        }
        // The right foot stands throughout; the left bears between its step
        // out and its step back.
        contacts = [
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
        break;
      }
    }
    return composeMotionHumanAction({
      base: humanBaseStill(clock.end, entry, contacts),
      clock,
      primitives,
      contact: "stroke",
    });
  }
}
