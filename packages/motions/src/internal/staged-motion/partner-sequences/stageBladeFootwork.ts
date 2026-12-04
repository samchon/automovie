import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStageBladeFootwork,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionIntervalPrepared } from "../../../compose/internal/IMotionIntervalPrepared";
import { prepareMotionClock } from "../../../compose/internal/prepareMotionClock";
import { prepareHumanFootOffset } from "../../../posture/internal/prepareHumanFootOffset";
import { prepareHumanPostureRawTranslated } from "../../../posture/internal/prepareHumanPostureRawTranslated";
import { prepareLowerHumanPosture } from "../../../posture/internal/prepareLowerHumanPosture";
import { prepareStrikingLegGoal } from "../../striking-legs/prepareStrikingLegGoal";
import { readStrikingLegBend } from "../../striking-legs/readStrikingLegBend";
import {
  stageBladeFootworkSchedule,
  type IStageBladeFootworkScheduleSchedule,
} from "./stageBladeFootworkSchedule";

/*
 * Shift a performer's stance between two floor marks on a blade set. A fenced
 * stage uses lifted steps, the kendo profile moves the travelling foot along
 * the floor, and an armoured cast can use a deliberate cadence. These are
 * screen-blocking profiles. A prop cue belongs to the editor's clock
 * independently of footholds. Props remain attached by the normal grip owner.
 */
export const stageBladeFootwork: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanStageBladeFootwork.IParams> =
  {
    name: "stageBladeFootwork",
    interrupts: {
      any: [
        {
          window: { start: 0.92, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: 0.12,
        },
      ],
    },
    plan,
  };

/*
 * Resolve the parameters once and transport the carried upper posture over the
 * same floor frame as the two foot paths.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageBladeFootwork.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const params: IAutoMovieMotionHumanStageBladeFootwork.IParams =
    context.params;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const feet: typeof context.entry.feet = context.entry.feet;
  const stature: number = body.measure.stature;
  const schedule: IStageBladeFootworkScheduleSchedule =
    stageBladeFootworkSchedule(params, body.measure, entry.yaw, feet);
  const { profile, first, travel, clock } = schedule;
  const firstPath: IMotionIntervalPrepared = prepareMotionClock(
    clock,
    "firstLift",
    "firstSettle",
  );
  const followingPath: IMotionIntervalPrepared = prepareMotionClock(
    clock,
    "followLift",
    "followSettle",
  );
  const lift: number = profile.lift * stature;
  const lowerPosture = prepareLowerHumanPosture(body)();
  const translatePosture = prepareHumanPostureRawTranslated(entry);
  const leftLeg = prepareLeg(body, "left", feet.left);
  const rightLeg = prepareLeg(body, "right", feet.right);
  const leftFoot: (
    ratio: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement = preparePlacement(
    feet.left,
    travel,
    lift,
  );
  const rightFoot: (
    ratio: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement = preparePlacement(
    feet.right,
    travel,
    lift,
  );
  return {
    end: clock.end,
    events: clock.events(),
    contacts: schedule.contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const initial: number = firstPath.progress(t);
      const next: number = followingPath.progress(t);
      const left: number = first === "left" ? initial : next;
      const right: number = first === "right" ? initial : next;
      const placed: Record<
        AutoMovieHumanSide,
        IAutoMovieMotionHumanFoot.IPlacement
      > = {
        left: leftFoot(left),
        right: rightFoot(right),
      };
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        entry.root,
        AutoMovieEngineVector3.scale(travel, (left + right) / 2),
      );

      // Fit the root height against both placements to keep their reach
      // limit continuous as a travelling foot becomes a plant.
      const lower: IAutoMovieMotionHumanPosture = lowerPosture({
        ...entry,
        root,
        limbs: {
          leftLeg: leftLeg(placed.left.ankle, true),
          rightLeg: rightLeg(placed.right.ankle, true),
        },
      });
      const upper: IAutoMovieMotionHumanPosture = translatePosture(lower.root);
      const [flexion, abduction, twist] = upper.joints.spine ?? [0, 0, 0];
      const travelFlexion: number =
        profile.follow * (pulse(initial) + pulse(next));
      return {
        ...upper,
        joints: {
          ...upper.joints,
          spine: [flexion + travelFlexion, abduction, twist],
        },
        limbs: {
          ...upper.limbs,
          leftLeg: leftLeg(placed.left.ankle, settled(left)),
          rightLeg: rightLeg(placed.right.ankle, settled(right)),
        },
      };
    },
  };
}

/* The knee offset, foot rotation and bearing socket stay fixed as the foot travels. */
function prepareLeg(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
): (ankle: IAutoMovieVector3, planted: boolean) => IAutoMovieHumanLimbGoal {
  const rotation = { ...foot.rotation };
  const bend: IAutoMovieVector3 = readStrikingLegBend(body, {
    ankle: { x: 0, y: 0, z: 0 },
    rotation,
  });
  const contact = prepareHumanFootOffset(body, side, "mtp")();
  return (ankle: IAutoMovieVector3, planted: boolean): IAutoMovieHumanLimbGoal =>
    prepareStrikingLegGoal(
      { ...ankle },
      AutoMovieEngineVector3.add(ankle, bend),
      { ...rotation },
      planted,
      planted ? { ...contact } : undefined,
    );
}

/*
 * The lifted swing or low glide from a displayed entry footprint.
 */
function preparePlacement(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  travel: IAutoMovieVector3,
  lift: number,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      foot.ankle,
      AutoMovieEngineVector3.scale(travel, ratio),
    );
    return {
      ankle: { ...ankle, y: ankle.y + lift * pulse(ratio) },
      rotation: foot.rotation,
    };
  };
}

/*
 * A travel envelope that starts and settles at zero.
 */
function pulse(ratio: number): number {
  return 4 * ratio * (1 - ratio);
}

/*
 * A clamped travel ratio is at its plant before or after its moving phase.
 */
function settled(ratio: number): boolean {
  return ratio === 0 || ratio === 1;
}
