import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { seated } from "../../everyday/internal/seated";
import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareFixedSeatFootSwing } from "./fixedSeatFootSwing";
import { prepareFixedSeatTrunk } from "./fixedSeatTrunk";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";

/*
 * Alternatives to an unsupported pelvic tilt on one working seat. Foot
 * placement is prepared once in the seat's actual frame. At a changing grip the
 * ordinary authoring remains first where the tilt is supported. Otherwise both
 * floor goals and the bearing stay fixed while the torso supplies the missing
 * excursion. The consumer admits each actual candidate independently.
 */
export function prepareFixedSeatWorkingPostures(
  body: IAutoMovieMotionHumanBody,
): (
  poseAt: Source,
  origin: IAutoMovieRigidTransform,
  requested: number,
  wrists: Points,
) => OptionalDesign {
  const swing: ReturnType<typeof prepareFixedSeatFootSwing> =
    prepareFixedSeatFootSwing(body);
  const trunk: ReturnType<typeof prepareFixedSeatTrunk> =
    prepareFixedSeatTrunk(body);
  const read: IHumanPoseBones = preparePoseBones(body, HUMAN_BONES_SHOULDERS);
  const limit: OptionalLimit =
    body.bones[AutoMovieEngineBoneIndex.neck]?.constraint ??
    AutoMovieEngineDefaultHumanoidRom.neck;
  return (
    poseAt: Source,
    origin: IAutoMovieRigidTransform,
    requested: number,
    wrists: Points,
  ): OptionalDesign => {
  if (requested <= 0) return undefined;
  const cap: ReturnType<ReturnType<typeof prepareFixedSeatFootSwing>> = swing(
    poseAt,
    requested,
  );
  if (cap === undefined || cap >= requested) return undefined;
  const supported: IAutoMovieMotionHumanPosture = poseAt(cap);
  const designs: readonly Joints[] = trunk(supported)(wrists);
  if (!designs.length) return undefined;
  const neutral: ReturnType<typeof AutoMovieEngineQuaternion.multiply> =
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(origin.rotation),
      humanPostureHeading(poseAt(0)),
    );
  return function* alternatives(
    raw: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieRigidTransform,
  ): Alternatives {
    const level: ReturnType<typeof AutoMovieEngineQuaternion.multiply> =
      AutoMovieEngineQuaternion.multiply(frame.rotation, neutral);
    const turn: ReturnType<typeof AutoMovieEngineQuaternion.multiply> =
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(level),
        humanPostureHeading(raw),
      );
    const sign: number = turn.w < 0 ? -1 : 1;
    const degrees: number =
      (2 * Math.atan2(sign * turn.x, sign * turn.w)) /
      AutoMovieEngineQuaternion.DEG2RAD;
    if (degrees <= cap) return;
    const angles: ReturnType<typeof humanPostureHeadingAngles> =
      humanPostureHeadingAngles(
        AutoMovieEngineQuaternion.multiply(
          level,
          AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, cap),
        ),
      );
    const base: IAutoMovieMotionHumanPosture = {
      ...raw,
      ...angles,
      root: seated.root(body, seated.socket(body, raw), angles),
    };
    const ratio: number = Math.min(1, (degrees - cap) / (requested - cap));
    for (const design of designs) yield prepareWithTrunk(base, design)(ratio);

    const before: ReturnType<typeof read> = read(
      resolveHumanPosture(body, { ...raw, limbs: {} }).pose,
    );
    const old: Points = {
      left: before[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
      right: before[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    };
    const fitted: ReturnType<ReturnType<typeof prepareFixedSeatTrunk>> =
      trunk(base);
    for (const aligned of fitted(old))
      yield prepareWithTrunk(base, aligned)(1);
    const left: IAutoMovieMotionHumanPosture["limbs"]["leftArm"] =
      raw.limbs.leftArm;
    const right: IAutoMovieMotionHumanPosture["limbs"]["rightArm"] =
      raw.limbs.rightArm;
    if (!left || !right) return;
    for (const branch of fitted({
      left: left.point,
      right: right.point,
    })) {
      const candidate: IAutoMovieMotionHumanPosture = prepareWithTrunk(
        base,
        branch,
      )(1);
      const feedback: Feedback = yield candidate;
      if (!feedback.neck) continue;
      if (!limit?.flexion) continue;
      const entry: Angles = candidate.joints.neck ?? ZERO;
      yield {
        ...candidate,
        joints: {
          ...candidate.joints,
          neck: [limit.flexion.min, entry[1], entry[2]],
        },
      };
    }
  };
  };
}
/*
 * A rejected candidate's actual obstruction, supplied by the native pair model.
 */
export namespace fixedSeatWorkingPostures {
  export interface IFeedback {
    /*
     * The failed static evaluation identified a neck or head surface inside an
     * arm.
     */
    neck: boolean;
  }
}

const ZERO: Angles = [0, 0, 0];
const BONES: readonly AutoMovieHumanoidBone[] = [
  "spine",
  "chest",
  "leftShoulder",
  "rightShoulder",
];
/*
 * Prepare the move of only the trunk coordinates that the closed bilateral fit
 * supplied: each one's entry angles and the turn from them to the fit.
 */
function prepareWithTrunk(
  base: IAutoMovieMotionHumanPosture,
  target: Joints,
): (ratio: number) => IAutoMovieMotionHumanPosture {
  const turns: ITrunkTurn[] = BONES.map((bone: AutoMovieHumanoidBone) => {
    const a: Angles = base.joints[bone] ?? ZERO;
    const b: Angles = target[bone] ?? a;
    return {
      bone,
      from: a,
      by: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const,
    };
  });
  return (ratio: number): IAutoMovieMotionHumanPosture => {
    const joints: Joints = { ...base.joints };
    for (const turn of turns)
      joints[turn.bone] = [
        turn.from[0] + ratio * turn.by[0],
        turn.from[1] + ratio * turn.by[1],
        turn.from[2] + ratio * turn.by[2],
      ];
    return { ...base, joints };
  };
}

/*
 * One trunk bone's entry angles and the turn that the fit adds to them.
 */
interface ITrunkTurn {
  bone: AutoMovieHumanoidBone;
  from: Angles;
  by: Angles;
}
type Joints = IAutoMovieMotionHumanPosture["joints"];
type Points = Parameters<ReturnType<ReturnType<typeof prepareFixedSeatTrunk>>>[0];
type Angles = readonly [number, number, number];
type Source = (degrees: number) => IAutoMovieMotionHumanPosture;

type Feedback = fixedSeatWorkingPostures.IFeedback;
type Alternatives = Generator<IAutoMovieMotionHumanPosture, void, Feedback>;

type Design = (
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieRigidTransform,
) => Alternatives;

type OptionalDesign = Design | undefined;

type OptionalLimit = IAutoMovieJointConstraint | undefined;
