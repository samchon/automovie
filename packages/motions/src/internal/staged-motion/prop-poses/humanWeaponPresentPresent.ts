import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionHumanWeaponHeld,
  IAutoMovieMotionHumanWeaponPresent,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { humanArmPlannedTogether } from "../../arm-pose-planning/humanArmPlannedTogether";
import { motionClockPhrase } from "../partner-sequences/motionClockPhrase";
import { motionManner } from "../../phase-clock/motionManner";
import { motionMannerTime } from "../../phase-clock/motionMannerTime";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { planStrikingBlade } from "../../striking-blade/planStrikingBlade";
import { prepareReachableStrikingRoll } from "../../striking-held/prepareReachableStrikingRoll";
import { readStrikingHeldInterrupts } from "../../striking-held/readStrikingHeldInterrupts";
import { STRIKING_ROLL_LIMITS } from "../../striking-held/STRIKING_ROLL_LIMITS";
import {
  humanWeaponHeldSetup,
  humanWeaponHeldHeld,
  prepareHumanWeaponHeldSupported,
  humanWeaponHeldCarried,
  humanWeaponHeldHand,
} from "./HumanWeaponHeld";
import { HumanWeaponPose } from "./HumanWeaponPose";
import { prepareHumanWeaponTrackPath } from "./HumanWeaponTrack";
import type { IHumanWeaponPosePosed } from "./IHumanWeaponPosePosed";
import { prepareHumanWeaponPresentPlacedElbows } from "./prepareHumanWeaponPresentPlacedElbows";
import { HUMAN_WEAPON_PRESENT_PRESENT } from "./HUMAN_WEAPON_PRESENT_PRESENT";
import { HUMAN_WEAPON_PRESENT_READY } from "./HUMAN_WEAPON_PRESENT_READY";
import { HUMAN_WEAPON_PRESENT_TURN } from "./HUMAN_WEAPON_PRESENT_TURN";
import { prepareJitter as humanSkillPrepareJitter } from "../../striking-timing/human-skill/prepareJitter";
import { quantity as humanSkillQuantity } from "../../striking-timing/human-skill/quantity";

/**
 * Present the weapon: bring the muzzle onto the line from the eye to the
 * target, or to a ready position, by `stroke`, and hold it. A target more
 * than `TURN` degrees off the heading is refused on `target`, a long gun in
 * one hand on `hands`, a fore-end the support arm cannot reach on `gun`.
 *
 * A grip a pick up weighs for the presentation is judged at the pose the plan
 * strokes to (`demands`).
 */
export const humanWeaponPresentPresent: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWeaponPresent.IPresent> =
  {
    name: "presentWeapon",
    interrupts: readStrikingHeldInterrupts("stroke"),
    overlay: true,
    plan: (
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWeaponPresent.IPresent>,
    ): IAutoMovieMotionHumanActionPlan => {
      const p: IAutoMovieMotionHumanWeaponPresent.IPresent = context.params;
      const s: IAutoMovieMotionHumanWeaponHeld.ISetup = humanWeaponHeldSetup(
        context,
        humanWeaponHeldHeld(context),
      );
      const duration: number = p.hold ?? 1;
      AutoMovieMotionHumanRefusal.Bound.least("hold", duration, 0, "s");
      // Over a carrier the weapon is presented from the carrier's posture
      // where the presentation begins (a stance raised onto a cart's bed),
      // not from the state before the carrier began.
      const {
        turn,
        bladed,
        eye,
        target,
        line,
        carriage,
        pose,
        tool,
        back,
      }: IHumanWeaponPosePosed = HumanWeaponPose(
        context,
        context.carrier?.posture(0) ?? context.entry.posture,
        context.offset,
        s,
        context.entry.base.kind === "seated",
      );
      prepareReachableStrikingRoll(
        context,
        tool,
        carriage === "aim" ? tool.length : back,
        "face the target, or present the weapon at a ready position",
      )(pose, bladed);
      const set: number = humanSkillPrepareJitter(context.skill)(
        context.random("present"),
        humanSkillQuantity(context.skill, "speed", HUMAN_WEAPON_PRESENT_PRESENT[0], HUMAN_WEAPON_PRESENT_PRESENT[1]),
      );
      const aimed: ReturnType<typeof prepareHumanWeaponTrackPath> =
        prepareHumanWeaponTrackPath(
          context,
          pose,
          eye,
          carriage === "aim" ? target : null,
        );
      // In the saddle a weapon drawn at the hip comes up through a ready
      // station before the chest on the line to the target, then onto the
      // aim, so the hand does not skim the trunk the seat keeps square to
      // the horse; on foot the presentation goes straight to the pose.
      const reach: number =
        context.body.measure.upperArm +
        context.body.measure.forearm +
        0.5 * context.body.measure.hand;
      const ready: IAutoMovieMotionHumanStrikingHeld.IHandFrame | undefined =
        context.entry.base.kind === "seated" && carriage === "aim"
          ? {
              point: AutoMovieEngineVector3.add(eye, {
                x: HUMAN_WEAPON_PRESENT_READY.ahead * reach * line.x,
                y: -HUMAN_WEAPON_PRESENT_READY.below * context.body.measure.stature,
                z: HUMAN_WEAPON_PRESENT_READY.ahead * reach * line.z,
              }),
              rotation: pose.rotation,
            }
          : undefined;
      // At the recover the left hand holds the firelock above the lock.
      const support: IAutoMovieMotionHumanStrikingBlade.ISupport | null =
        carriage === "recover" && s.lock !== undefined
          ? s.lock
          : prepareHumanWeaponHeldSupported(context, s)(pose, bladed);
      const presented: IAutoMovieMotionHumanActionPlan =
        humanWeaponHeldCarried(
          context,
          s,
          planStrikingBlade(context, {
            tool,
            clock: motionMannerTime(
              motionClockPhrase({
                prepare: ready === undefined ? set : set / 2,
                attack: ready === undefined ? 0 : set / 2,
                hold: duration,
                retract: 0,
              }),
              motionManner(context, p.manner),
            ),
            path:
              ready === undefined
                ? aimed
                : (
                    ratio: number,
                    t: number,
                  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame => {
                    const to: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
                      aimed(ratio, t);
                    return {
                      point: AutoMovieEngineVector3.prepareLerp(
                        ready.point,
                        to.point,
                      )(ratio),
                      rotation: AutoMovieEngineQuaternion.prepareSlerp(
                        ready.rotation,
                        to.rotation,
                      )(ratio),
                    };
                  },
            back,
            support,
            turn,
            advance: "none",
            line,
            stay: true,
            stop: 1,
          }),
          // An aimed weapon keeps its line on the target from a moving support.
          carriage === "aim" ? { target, pivot: eye, arms: HUMAN_WEAPON_PRESENT_TURN } : undefined,
        );
      if (support === null) return presented;
      // Two hands on one weapon are laid in one trajectory, the hands on it
      // excused from each other, so neither arm is fitted afresh at each
      // instant and both stay rigid on the weapon where both reach it.
      const other: AutoMovieHumanSide =
        tool.side === "left" ? "right" : "left";
      const raised: number =
        (presented.events.find(
          (e: IAutoMovieMotionEvent): boolean => e.name === "ready",
        )?.time ?? 0);
      return trajectoryArmGoal({
        context,
        plan: prepareHumanWeaponPresentPlacedElbows(
          context.body,
          presented,
          tool.side,
        ),
        side: tool.side,
        grasp: ["hand"],
        span: {
          start: 0,
          ready: Math.max(raised, Math.min(set, presented.end)),
          relax: presented.end,
          end: presented.end,
        },
        // The clock is the law's own, lengthened by a slower tempo.
        together: humanArmPlannedTogether(
          context.handover,
          true,
          context.tempo,
        ),
        with: [
          {
            side: other,
            grasp: ["hand"],
          },
        ],
      });
    },
    // A grip a pick up weighs for this presentation is judged at the pose
    // the plan strokes to, with that grip's weapon, by the bound the plan
    // refuses it by (`prepareReachableStrikingRoll`); a presentation the plan
    // refuses whatever the grip (a target past `TURN`) asks nothing of it.
    demands: (
      ahead: IAutoMovieMotionHumanActionLaw.IAhead<IAutoMovieMotionHumanWeaponPresent.IPresent>,
    ): readonly IAutoMovieMotionHumanActionLaw.IDemand[] => {
      const p: IAutoMovieMotionHumanWeaponPresent.IPresent = ahead.params;
      const grip: IAutoMovieMotionHumanActionLaw.IGrip = ahead.grip;
      if (
        p.gun === undefined ||
        grip.prop !== p.gun ||
        grip.side !== humanWeaponHeldHand(p)
      )
        return [];
      const s: IAutoMovieMotionHumanWeaponHeld.ISetup = humanWeaponHeldSetup(
        ahead,
        (
          points: IAutoMovieMotionHumanStrikingHeld.IPoints,
        ): IAutoMovieMotionHumanStrikingHeld.ITool => grip.tool(points),
      );
      try {
        const { bladed, pose, tool, back }: IHumanWeaponPosePosed =
          HumanWeaponPose(
            ahead,
            grip.posture,
            ahead.time,
            s,
            // A weighed grip reads no base: a seated rearward target is
            // refused here and so asks nothing of the grip.
            false,
          );
        return [
          {
            posture: bladed,
            tool,
            frame: pose,
            back,
            bound: STRIKING_ROLL_LIMITS.MISS,
          },
        ];
      } catch (error) {
        if (error instanceof AutoMovieMotionHumanRefusal) {
          if (
            error.axis === "target" &&
            error.feasible?.kind === "range" &&
            error.feasible.unit === "deg"
          )
            return [];

          // A pose impossible for this grip is an infeasibility certificate,
          // not an absence of requirements on the grip. The candidate's
          // entry frame supplies a finite key; least forbids accepting it.
          const lying: IAutoMovieRigidTransform = ahead
            .prop(p.gun)
            .frame(ahead.time);
          const frame: IAutoMovieRigidTransform =
            AutoMovieEngineRigidTransform.prepareParent(s.tool.held!.frame)(
              lying,
            );
          return [
            {
              posture: grip.posture,
              tool: s.tool,
              frame: {
                point: frame.position,
                rotation: frame.rotation,
              },
              back: s.tool.length,
              bound: STRIKING_ROLL_LIMITS.MISS,
              least: Infinity,
            },
          ];
        }
        throw error;
      }
    },
  };
