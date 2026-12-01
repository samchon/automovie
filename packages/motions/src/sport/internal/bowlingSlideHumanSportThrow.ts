import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBowlingSlide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { humanLegGoal } from "../../compose/internal/humanLegGoal";
import { hipJoints } from "../../posture/internal/hipJoints";
import { BowlingSlideData } from "./BowlingSlideData";
import { bowlingSlideSchedule } from "./bowlingSlideSchedule";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanTrunkPoseFooting } from "../../compose/internal/humanTrunkPoseFooting";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { HUMAN_FOOT_SOCKETS } from "../../posture/internal/HUMAN_FOOT_SOCKETS";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";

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
  const { distance, duration: seconds, from, to } = params;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const leg: number = body.measure.thigh + body.measure.shank;
  const schedule: bowlingSlideSchedule.ISchedule = bowlingSlideSchedule(
    params,
    leg,
  );
  const { lead, trail, settle } = schedule;

  const feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> =
    humanTrunkPoseFooting(body, entry);
  const direction: IAutoMovieVector3 = humanFramePoint(
    { yaw: entry.yaw, origin: { x: 0, y: 0, z: 0 } },
    { x: 0, y: 0, z: 1 },
  );
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    direction,
    distance,
  );
  // The shank's tilt forward of the line from the hip down to an ankle as the
  // knee bends to fit the leg to it, degrees (law of cosines).
  function tilt(top: IAutoMovieVector3, ankle: IAutoMovieVector3): number {
    const d: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(top, ankle),
    );
    const thigh: number = body.measure.thigh;
    const shank: number = body.measure.shank;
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
    0.07 * leg * Math.sin((Math.PI * (to - from)) / (settle - from)) ** 2;
  // The trailing hip where the slide stops it.
  const stopped: IAutoMovieVector3 = hipJoints(
    body,
    {
      ...AutoMovieEngineVector3.add(
        entry.root,
        AutoMovieEngineVector3.scale(shift, 0.65),
      ),
      y: entry.root.y - 0.11 * leg,
    },
    humanFrameTurn(entry.yaw),
  )[trail];
  const rest: IAutoMovieVector3 = hipJoints(
    body,
    entry.root,
    humanFrameTurn(entry.yaw),
  )[trail];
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
  function lowest(foot: IAutoMovieMotionHumanFoot.IPlacement): number {
    return Math.min(
      ...HUMAN_FOOT_SOCKETS.map(
        (point: IAutoMovieMotionHumanFoot.Socket): number =>
          prepareHumanFootPoint(body, trail, point)(foot).y,
      ),
    );
  }
  return {
    duration: seconds,
    events: schedule.events,
    contacts: schedule.contacts,
    posture: (time: number): IAutoMovieMotionHumanPosture => {
      if (time <= from) return entry;
      const travel: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(1, (time - from) / (to - from)),
      );
      const recovery: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(1, Math.max(0, (time - to) / (settle - to))),
      );
      const trailing: number = Math.min(1, (time - from) / (settle - from));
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
      const step: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(
          1,
          Math.max(
            0,
            ((time - to) / (settle - to) - bowlingSlideSchedule.TERMINAL) /
              (1 - 2 * bowlingSlideSchedule.TERMINAL),
          ),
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
      const hip: IAutoMovieVector3 = hipJoints(
        body,
        root,
        humanFrameTurn(entry.yaw),
      )[trail];
      const height: number = feet[trail].ankle.y + 0.07 * leg * swing;
      // Once the slide stops the leg's place behind is the one it reached
      // there, at the slide's last height, so the foot leaves the floor
      // before it travels.
      const reached: IAutoMovieVector3 = time <= to ? hip : stopped;
      const back: number = Math.sqrt(
        Math.max(
          0,
          (BowlingSlideData.REACH * leg) ** 2 -
            (reached.y - (time <= to ? height : stoppedHeight)) ** 2,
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
      function turn(share: number): IAutoMovieMotionHumanFoot.IPlacement {
        return {
          ankle: trailingAnkle,
          rotation: HumanFootRotation(
            humanFootHeading(feet[trail].rotation),
            humanFootPitch(feet[trail].rotation) -
              (lean(reached, trailingAnkle) +
                tilt(reached, trailingAnkle) -
                lean(rest, feet[trail].ankle) -
                tilt(rest, feet[trail].ankle)) *
                share,
          ),
        };
      }
      const landing: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(
          1,
          Math.max(
            0,
            ((time - to) / (settle - to) -
              (1 - bowlingSlideSchedule.TERMINAL)) /
              bowlingSlideSchedule.TERMINAL,
          ),
        ),
      );
      // The toe is placed where the flat foot's toe lands, so the foot turns
      // about it and stands flat on its step at the end.
      const flat: IAutoMovieMotionHumanFoot.IPlacement = turn(0);
      const flattened: IAutoMovieMotionHumanFoot.IPlacement = turn(1 - landing);
      const toe: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        prepareHumanFootPoint(body, trail, "toe")(flat),
        prepareHumanFootPoint(body, trail, "toe")(flattened),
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
        Math.sin(
          Math.PI * Math.min(1, Math.max(0, (time - to) / (settle - to))),
        ) ** 2;
      const under: number =
        lowest(feet[trail]) +
        BowlingSlideData.TOE_CLEARANCE * lifted -
        lowest(pitched);
      const trailingFoot: IAutoMovieMotionHumanFoot.IPlacement =
        under <= 0
          ? pitched
          : {
              ankle: { ...pitched.ankle, y: pitched.ankle.y + under },
              rotation: pitched.rotation,
            };
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          [`${lead}Leg`]: humanLegGoal(
            body,
            posture,
            lead,
            { ...feet[lead], ankle: slidingAnkle },
            time >= to,
          ),
          [`${trail}Leg`]: humanLegGoal(
            body,
            posture,
            trail,
            trailingFoot,
            time >= settle,
          ),
        },
      };
    },
  };
}
