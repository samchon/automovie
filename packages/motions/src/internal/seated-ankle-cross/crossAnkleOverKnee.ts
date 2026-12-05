import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrossAnkleOverKnee,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { crossAnkleEntry } from "./crossAnkleEntry";
import { fitSeatedAnkleCross } from "./fitSeatedAnkleCross";
import { prepareSeatedAnkleCrossInterpolation } from "./prepareSeatedAnkleCrossInterpolation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { TRAVEL as CROSS_ANKLE_OVER_KNEE_DATA_TRAVEL } from "./cross-ankle-over-knee-data/TRAVEL";
import { FIT_GAP as CROSS_ANKLE_OVER_KNEE_DATA_FIT_GAP } from "./cross-ankle-over-knee-data/FIT_GAP";
import { continueContact } from "./cross-ankle-over-knee-data/continueContact";

/**
 * Cross one ankle over the other knee while seated, hold, and put the foot
 * back. Register under `crossAnkleOverKnee` and perform after a completed chair
 * `sit`. The same seat, carrying leg and other active supports continue through
 * the action.
 *
 * Jeong et al. (2008), Leg Crossing-Induced Asymmetrical Trunk Muscle Activity
 * During Seated Computer Work, distinguish ankle-on-knee from upper-leg
 * crossing
 * (https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART001291962).
 * Yu and An (2015), https://pmc.ncbi.nlm.nih.gov/articles/PMC4483391/, studied
 * the latter. Turley et al. (2013),
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC3589629/, identify coupled hip range
 * limits during activities such as chair leg crossing. Ganokroj et al. (2021),
 * https://doi.org/10.1186/s12891-021-04487-z, distinguish the chair figure-four
 * by its hip flexion, abduction and external rotation. The moving hip needs a
 * calibrated thigh-axis rotation order. The planner fits the seated leg's
 * actual bearing surface and checks the sweep outside and above the carrying
 * leg before settling the ankle. The return retraces that fit.
 */
export const crossAnkleOverKnee: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanCrossAnkleOverKnee> =
  {
    name: "crossAnkleOverKnee",
    interrupts: {
      rise: [
        {
          window: { start: "footDown", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
      crossAnkleOverKnee: [
        {
          window: { start: "footDown", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    accepts: {
      sit: [
        { window: { start: "seated", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: planCrossAnkleOverKnee,
  };
/**
 * Cross one ankle over the other knee while seated, hold, and put the foot
 * back. Register under `crossAnkleOverKnee` and perform after a completed chair
 * `sit`. The same seat, carrying leg and other active supports continue through
 * the action.
 *
 * Jeong et al. (2008), Leg Crossing-Induced Asymmetrical Trunk Muscle Activity
 * During Seated Computer Work, distinguish ankle-on-knee from upper-leg
 * crossing
 * (https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART001291962).
 * Yu and An (2015), https://pmc.ncbi.nlm.nih.gov/articles/PMC4483391/, studied
 * the latter. Turley et al. (2013),
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC3589629/, identify coupled hip range
 * limits during activities such as chair leg crossing. Ganokroj et al. (2021),
 * https://doi.org/10.1186/s12891-021-04487-z, distinguish the chair figure-four
 * by its hip flexion, abduction and external rotation. The moving hip needs a
 * calibrated thigh-axis rotation order. The planner fits the seated leg's
 * actual bearing surface and checks the sweep outside and above the carrying
 * leg before settling the ankle. The return retraces that fit.
 */
function planCrossAnkleOverKnee(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrossAnkleOverKnee>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry } = context;
  const side: AutoMovieHumanSide = context.params.side ?? "right";

  const carried: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const lifted: PlanCrossAnkleOverKneeLifted = `${side}Foot`;
  const swing: PlanCrossAnkleOverKneeSwing = `${side}Leg`;
  const knee: PlanCrossAnkleOverKneeKnee = `${carried}LowerLeg`;
  const ground: readonly IAutoMovieMotionHumanEntryState.ISupport[] =
    crossAnkleEntry(context, side);

  const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
    "seconds",
    context.params.hold ?? 1,
    0,
    "s",
  );
  const travel: number = CROSS_ANKLE_OVER_KNEE_DATA_TRAVEL * (context.tempo ?? 1);
  const release: number = travel + hold;
  const duration: number = release + travel;
  if (travel <= 0 || release >= duration)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "hold",
      value: hold,
      feasible: null,
      reason: "the hold and travel must yield distinct times",
      fix: "specify a hold that leaves time to return the foot",
    });
  const posture: IAutoMovieMotionHumanPosture = entry.posture;
  const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      posture.yaw,
    ),
    { x: side === "left" ? 1 : -1, y: 0, z: 0 },
  );
  const path = fitSeatedAnkleCross(
    body,
    entry,
    side,
    outward,
    CROSS_ANKLE_OVER_KNEE_DATA_FIT_GAP,
  );
  if (path === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "side",
      value: side,
      feasible: null,
      reason:
        "the raised leg needs a calibrated hip and must clear the carrying leg before resting on its knee",
      fix: "use a seated stance and calibrated hip range that reach the other knee, or choose the other raised leg",
    });
  // The fitted segments' readers, made once beside the path they follow.
  const between: ReturnType<typeof prepareSeatedAnkleCrossInterpolation>[] =
    path
      .slice(0, -1)
      .map(
        (
          a: (typeof path)[number],
          i: number,
        ): ReturnType<typeof prepareSeatedAnkleCrossInterpolation> =>
          prepareSeatedAnkleCrossInterpolation(a, path[i + 1]!),
      );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const limbs = { ...posture.limbs };
  delete limbs[swing];
  const joints = { ...posture.joints };
  for (const joint of entry.pose.joints)
    if (joint.bone === lifted || joint.bone === `${side}Toes`)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];

  const contacts: IAutoMovieMotionHumanContactWindow[] = entry.supports
    .filter((item) => item.part !== lifted)
    .map(continueContact);
  const foot: IAutoMovieMotionHumanEntryState.ISupport = ground.find(
    (item) => item.part === lifted,
  )!;
  contacts.push(
    { ...foot, start: 0, end: 0 },
    {
      part: lifted,
      kind: "bear",
      load: 0,
      start: travel / duration,
      end: release / duration,
      support: { kind: "person", subject: context.subject, bone: knee },
    },
    { ...foot, start: 1, end: 1 },
  );
  return {
    base: entry.base,
    end: duration,
    events: [
      { name: "ankleContact", time: travel },
      { name: "ankleRelease", time: release },
      { name: "footDown", time: duration },
    ],
    contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const ratio = Math.max(0, Math.min(t, duration - t) / travel);
      if (ratio === 0) return posture;
      const segment = Math.min(
        path.length - 2,
        Math.floor(ratio * (path.length - 1)),
      );
      const u = share(ratio * (path.length - 1) - segment);
      const posed = between[segment]!(u);
      return {
        ...posture,
        limbs,
        joints: {
          ...joints,
          [posed.hip.bone]: [
            posed.hip.flexion ?? 0,
            posed.hip.abduction ?? 0,
            posed.hip.twist ?? 0,
          ],
          [posed.knee.bone]: [
            posed.knee.flexion ?? 0,
            posed.knee.abduction ?? 0,
            posed.knee.twist ?? 0,
          ],
        },
      };
    },
  };
}

/**
 * The alternatives of `PlanCrossAnkleOverKneeKnee`'s site.
 */
type PlanCrossAnkleOverKneeKnee = "leftLowerLeg" | "rightLowerLeg";

/**
 * The alternatives of `PlanCrossAnkleOverKneeSwing`'s site.
 */
type PlanCrossAnkleOverKneeSwing = "leftLeg" | "rightLeg";

/**
 * The alternatives of `PlanCrossAnkleOverKneeLifted`'s site.
 */
type PlanCrossAnkleOverKneeLifted = "leftFoot" | "rightFoot";
