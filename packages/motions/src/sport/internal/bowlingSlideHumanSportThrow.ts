import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBowlingSlide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { prepareHumanTrunkPoseFooting } from "../../internal/trunk-pose/prepareHumanTrunkPoseFooting";
import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";
import { HUMAN_FOOT_SOCKETS } from "../../posture/internal/HUMAN_FOOT_SOCKETS";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanFootRotation } from "../../posture/internal/prepareHumanFootRotation";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { BowlingSlideData } from "./BowlingSlideData";
import { bowlingSlideSchedule } from "./bowlingSlideSchedule";

/*
 * Carry the body on the sliding foot opposite the delivery hand.
 *
 * Seiferheld et al. (2023), section 1 and Figure 2, place the final slide after
 * the dominant foot's push and the ball release after its braking. The authored
 * interval controls that glide. A throw can overlay the base without changing
 * the foot clock. The trailing leg sweeps behind as the body glides and lowers
 * over it, nearly straight, its toe dragging on the approach (a declared
 * bearing contact) and the foot pitched with the leg's lean so its ankle keeps
 * the angle it stood with, then steps up clear of the floor in the recovery and
 * comes down flat over its landing place. The lowering, short trailing step and
 * clip-length reach bound are provisional animation parameters.
 */
export const bowlingSlideHumanSportThrow: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBowlingSlide.IParams> =
  {
    name: "bowlingSlide",
    interrupts: {
      stand: [
        {
          window: { start: "recoveryPlant", end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("smooth"),
        },
      ],
    },
    yields: ["leftArm", "leftHand", "rightArm", "rightHand", "trunk", "head"],
    plan,
  };

/*
 * Prepare the slide and the distinct recovery step without changing entry
 * posture or fixed foot ownership outside the moving intervals.
 * Parameter context: The actual entry feet, body and authored film-local times.
 * Returns: Timed leg targets and the supporting foot windows.
 * When the timing or the body-scaled distance cannot be
 * used.
 */
function plan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowlingSlide.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const { body, params } = context;
  const { distance, duration, start: from, end: to } = params;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const leg: number = body.measure.thigh + body.measure.shank;
  const schedule: bowlingSlideSchedule.ISchedule = bowlingSlideSchedule(
    params,
    leg,
  );
  const { lead, trail, settle } = schedule;
  const slideSpan: number = to - from;
  const recoverySpan: number = settle - to;
  const trailSpan: number = settle - from;
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();

  const feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    prepareHumanTrunkPoseFooting(body)(entry);
  const direction: IAutoMovieVector3 = prepareHumanFramePoint({
    yaw: entry.yaw,
    origin: { x: 0, y: 0, z: 0 },
  })({ x: 0, y: 0, z: 1 });
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    direction,
    distance,
  );
  // The shank's tilt forward of the line from the hip down to an ankle as the
  // knee bends to fit the leg to it, degrees (law of cosines).
  const { thigh, shank } = body.measure;
  function tilt(top: IAutoMovieVector3, ankle: IAutoMovieVector3): number {
    const d: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(top, ankle),
    );
    return (
      (Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (d * d + shank * shank - thigh * thigh) / (2 * d * shank),
          ),
        ),
      ) *
        180) /
      Math.PI
    );
  }
  // The trailing ankle's height where the slide stops.
  const stoppedHeight: number =
    feet[trail].ankle.y +
    0.07 * leg * Math.sin((Math.PI * slideSpan) / trailSpan) ** 2;
  const heading: ReturnType<typeof humanFrameTurn> = humanFrameTurn(entry.yaw);
  const hips = prepareHipJoints(body);
  // The trailing hip where the slide stops it.
  const stopped: IAutoMovieVector3 = hips(
    {
      ...AutoMovieEngineVector3.add(
        entry.root,
        AutoMovieEngineVector3.scale(shift, 0.65),
      ),
      y: entry.root.y - 0.11 * leg,
    },
    heading,
  )[trail];
  const rest: IAutoMovieVector3 = hips(entry.root, heading)[trail];
  // How far the line from an ankle up to the root leans forward along the
  // delivery, degrees.
  function lean(top: IAutoMovieVector3, ankle: IAutoMovieVector3): number {
    return (
      (Math.atan2(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(top, ankle),
          direction,
        ),
        top.y - ankle.y,
      ) *
        180) /
      Math.PI
    );
  }
  // The lowest point of the trailing sole.
  const soles: ReturnType<ReturnType<typeof prepareHumanFootPoint>>[] =
    HUMAN_FOOT_SOCKETS.map((point: IAutoMovieMotionHumanFoot.Socket) =>
      prepareHumanFootPoint(body, trail, point)(),
    );
  function lowest(foot: IAutoMovieMotionHumanFoot.IPlacement): number {
    return Math.min(
      ...soles.map((sole: (typeof soles)[number]): number => sole(foot).y),
    );
  }
  const toeAt = prepareHumanFootPoint(body, trail, "toe")();
  // What the foot stood with: its heading, its pitch and the lean and tilt of
  // its leg at the entry; and the lowest point of its sole there.
  const heading0: number = humanFootHeading(feet[trail].rotation);
  const pitch0: number = humanFootPitch(feet[trail].rotation);
  const rotate = prepareHumanFootRotation(heading0, 0);
  const flatRotation = rotate(pitch0);
  const reachSquared: number = (BowlingSlideData.REACH * leg) ** 2;
  const stepSpan: number = 1 - 2 * bowlingSlideSchedule.TERMINAL;
  const stood: number =
    lean(rest, feet[trail].ankle) + tilt(rest, feet[trail].ankle);
  const floor: number = lowest(feet[trail]);
  const slidingGoal: ReturnType<typeof prepareHumanLegGoal> =
    prepareHumanLegGoal(body, lead);
  const trailedGoal: ReturnType<typeof prepareHumanLegGoal> =
    prepareHumanLegGoal(body, trail);
  return {
    end: duration,
    events: schedule.events,
    contacts: schedule.contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      if (t <= from) return entry;
      const travel: number = share(Math.min(1, (t - from) / slideSpan));
      const recovering: number = (t - to) / recoverySpan;
      const recovery: number = share(Math.min(1, Math.max(0, recovering)));
      const trailing: number = Math.min(1, (t - from) / trailSpan);
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        entry.root,
        AutoMovieEngineVector3.scale(shift, 0.65 * travel),
      );
      root.y -= 0.11 * leg * travel * (1 - recovery);
      const posture: IAutoMovieMotionHumanPosture = { ...entry, root };
      const slidingAnkle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        feet[lead].ankle,
        AutoMovieEngineVector3.scale(shift, travel),
      );
      // The step lifts the foot off in the first third of the recovery,
      // travels in the middle third and only sets it down in the last.
      const step: number = share(
        Math.min(
          1,
          Math.max(0, (recovering - bowlingSlideSchedule.TERMINAL) / stepSpan),
        ),
      );
      const swing: number = Math.sin(Math.PI * Math.min(1, trailing)) ** 2;
      const stepped: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        feet[trail].ankle,
        AutoMovieEngineVector3.scale(shift, 0.35 * step),
      );
      // As the body glides and lowers the trailing leg sweeps out behind,
      // nearly straight (`REACH`), rather than folding over a foot left in
      // place; the recovery brings it back to its step.
      const height: number = feet[trail].ankle.y + 0.07 * leg * swing;
      // Once the slide stops the leg's place behind is the one it reached
      // there, at the slide's last height, so the foot leaves the floor
      // before it travels.
      const reached: IAutoMovieVector3 =
        t <= to ? hips(root, heading)[trail] : stopped;
      const back: number = Math.sqrt(
        Math.max(
          0,
          reachSquared - (reached.y - (t <= to ? height : stoppedHeight)) ** 2,
        ),
      );
      const behind: IAutoMovieVector3 = {
        ...AutoMovieEngineVector3.subtract(
          reached,
          AutoMovieEngineVector3.scale(direction, back),
        ),
        y: height,
      };
      const sweep: number = travel * (1 - step);
      const trailingAnkle: IAutoMovieVector3 = {
        ...AutoMovieEngineVector3.add(
          stepped,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(behind, stepped),
            sweep,
          ),
        ),
        y: height,
      };
      // The foot pitches toes down by its shank's forward lean over it, the
      // line from the hip leaning and the bent knee tilting the shank on
      // from that line (law of cosines over the thigh and the shank), so the
      // unloaded ankle keeps the angle it stood with until the step has
      // travelled; as it sets down in the last third the pitch fades about
      // its toe, which stays where it is over the floor while the heel comes
      // down, and the foot is raised until its toe clears the floor while it
      // swings.
      const leaned: number =
        lean(reached, trailingAnkle) + tilt(reached, trailingAnkle) - stood;
      const landing: number = share(
        Math.min(
          1,
          Math.max(
            0,
            (recovering - (1 - bowlingSlideSchedule.TERMINAL)) /
              bowlingSlideSchedule.TERMINAL,
          ),
        ),
      );
      // The toe is placed where the flat foot's toe lands, so the foot turns
      // about it and stands flat on its step at the end.
      const flat: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: trailingAnkle,
        rotation: flatRotation,
      };
      const flattened: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: trailingAnkle,
        rotation: rotate(pitch0 - leaned * (1 - landing)),
      };
      const toe: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        toeAt(flat),
        toeAt(flattened),
      );
      const pitched: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: AutoMovieEngineVector3.add(trailingAnkle, {
          x: toe.x,
          y: 0,
          z: toe.z,
        }),
        rotation: flattened.rotation,
      }; // In the slide the toe drags on the approach (its declared bearing
      // contact) and is only kept out of the floor; in the recovery step it
      // swings clear of it.
      const lifted: number =
        Math.sin(Math.PI * Math.min(1, Math.max(0, recovering))) ** 2;
      const under: number =
        floor + BowlingSlideData.TOE_CLEARANCE * lifted - lowest(pitched);
      const trailingFoot: IAutoMovieMotionHumanFoot.IPlacement =
        under <= 0
          ? pitched
          : {
              ankle: { ...pitched.ankle, y: pitched.ankle.y + under },
              rotation: pitched.rotation,
            };
      const sliding: IAutoMovieHumanLimbGoal = slidingGoal(
        posture,
        { ...feet[lead], ankle: slidingAnkle },
        t >= to,
      );
      const trailed: IAutoMovieHumanLimbGoal = trailedGoal(
        posture,
        trailingFoot,
        t >= settle,
      );
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          ...(lead === "left"
            ? { leftLeg: sliding, rightLeg: trailed }
            : { rightLeg: sliding, leftLeg: trailed }),
        },
      };
    },
  };
}
