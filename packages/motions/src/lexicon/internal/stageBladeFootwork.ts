import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStageBladeFootwork,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionIntervalPrepared } from "../../compose/internal/IMotionIntervalPrepared";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { StrikingStance } from "../../striking/internal/StrikingStance";
import { stageBladeFootworkSchedule } from "./stageBladeFootworkSchedule";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { humanPostureRawTranslated } from "../../posture/internal/humanPostureRawTranslated";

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
  const schedule: stageBladeFootworkSchedule.ISchedule =
    stageBladeFootworkSchedule(params, body.measure, entry.yaw, feet);
  const { profile, duration, first, travel, clock } = schedule;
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
  const leftFoot: (
    progress: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement = preparePlacement(
    feet.left,
    travel,
    lift,
  );
  const rightFoot: (
    progress: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement = preparePlacement(
    feet.right,
    travel,
    lift,
  );
  return {
    end: duration,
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
      const lower: IAutoMovieMotionHumanPosture = lowerHumanPosture(body, {
        ...entry,
        root,
        limbs: StrikingStance.legs(body, placed),
      });
      const upper: IAutoMovieMotionHumanPosture = humanPostureRawTranslated(
        entry,
        lower.root,
      );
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
          ...StrikingStance.legs(body, placed, {
            left: settled(left),
            right: settled(right),
          }),
        },
      };
    },
  };
}

/*
 * The lifted swing or low glide from a displayed entry footprint.
 */
function preparePlacement(
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  travel: IAutoMovieVector3,
  lift: number,
): (progress: number) => IAutoMovieMotionHumanFoot.IPlacement {
  return (progress: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      foot.ankle,
      AutoMovieEngineVector3.scale(travel, progress),
    );
    return {
      ankle: { ...ankle, y: ankle.y + lift * pulse(progress) },
      rotation: foot.rotation,
    };
  };
}

/*
 * A travel envelope that starts and settles at zero.
 */
function pulse(progress: number): number {
  return 4 * progress * (1 - progress);
}

/*
 * A clamped travel progress is at its plant before or after its moving phase.
 */
function settled(progress: number): boolean {
  return progress === 0 || progress === 1;
}
