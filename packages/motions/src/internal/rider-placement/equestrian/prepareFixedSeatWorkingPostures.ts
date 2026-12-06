import { AutoMovieEngineBoneIndex, AutoMovieEngineDefaultHumanoidRom, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform } from "@automovie/interface";
import { HUMAN_BONES_SHOULDERS } from "../../body-kinematics/HUMAN_BONES_SHOULDERS";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareFixedSeatFootSwing } from "./prepareFixedSeatFootSwing";
import { prepareFixedSeatTrunk } from "./prepareFixedSeatTrunk";
import { prepareSocket as seatedPrepareSocket } from "../../seated-placement/seated/prepareSocket";
import { prepareRoot as seatedPrepareRoot } from "../../seated-placement/seated/prepareRoot";
import { ZERO } from "./prepareFixedSeatWorkingPostures-operations/ZERO";
import { prepareWithTrunk } from "./prepareFixedSeatWorkingPostures-operations/prepareWithTrunk";
import type { Joints } from "./prepareFixedSeatWorkingPostures-operations/Joints";
import type { Points } from "./prepareFixedSeatWorkingPostures-operations/Points";
import type { Angles } from "./prepareFixedSeatWorkingPostures-operations/Angles";
import type { Source } from "./prepareFixedSeatWorkingPostures-operations/Source";
import type { Feedback } from "./prepareFixedSeatWorkingPostures-operations/Feedback";
import type { Alternatives } from "./prepareFixedSeatWorkingPostures-operations/Alternatives";
import type { OptionalDesign } from "./prepareFixedSeatWorkingPostures-operations/OptionalDesign";
import type { OptionalLimit } from "./prepareFixedSeatWorkingPostures-operations/OptionalLimit";

/**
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
  const socketOf: ReturnType<typeof seatedPrepareSocket> =
    seatedPrepareSocket(body);
  const rooted: ReturnType<typeof seatedPrepareRoot> =
    seatedPrepareRoot(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const tiltAbout: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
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
    const tilt: ReturnType<typeof tiltAbout> = tiltAbout(cap);
    const placing: readonly ReturnType<typeof prepareWithTrunk>[] = designs.map(
      (design: Joints): ReturnType<typeof prepareWithTrunk> =>
        prepareWithTrunk(design),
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
        AutoMovieEngineQuaternion.multiply(level, tilt),
      );
      const base: IAutoMovieMotionHumanPosture = {
        ...raw,
        ...angles,
        root: rooted(socketOf(raw), angles),
      };
      const ratio: number = Math.min(1, (degrees - cap) / (requested - cap));
      for (const place of placing) yield place(base, ratio);

      const before: ReturnType<typeof read> = read(
        resolve({ ...raw, limbs: {} }).pose,
      );
      const old: Points = {
        left: before[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
        right: before[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
      };
      const fitted: ReturnType<ReturnType<typeof prepareFixedSeatTrunk>> =
      trunk(base);
      for (const aligned of fitted(old)) yield prepareWithTrunk(aligned)(base, 1);
      const left: IAutoMovieMotionHumanPosture["limbs"]["leftArm"] =
      raw.limbs.leftArm;
      const right: IAutoMovieMotionHumanPosture["limbs"]["rightArm"] =
      raw.limbs.rightArm;
      if (!left || !right) return;
      for (const branch of fitted({
        left: left.point,
        right: right.point,
      })) {
        const candidate: IAutoMovieMotionHumanPosture = prepareWithTrunk(branch)(
          base,
          1,
        );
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
