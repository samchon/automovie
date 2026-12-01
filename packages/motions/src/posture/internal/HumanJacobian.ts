import {
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "./humanPostureHeading";

/*
 * The motions of variables on a posed body.
 * Parameter body: The body.
 * Parameter posture: The posture posed, written by its joint angles alone.
 * Parameter bones: Its resolved bones.
 * Parameter variables: The variables.
 * Returns: One motion per variable, in their order.
 */
export function HumanJacobian(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieChainBone>,
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
): IAutoMovieMotionHumanJacobian.IMotion[] {
  return readHumanJacobian(body, posture, bones, variables).motions;
}

/*
 * Read variable motions and the exact joints clamped while forming them. The
 * posture, body and resolved bones must describe the same current candidate
 * and remain unchanged until this synchronous read returns. Repeated
 * variables share only that candidate's completed joint preparation; another
 * finite-difference or optimization candidate needs another read. An
 * operation may lend its actual canonical engine clamp factory for this same
 * unchanged skeleton; this shares metadata, not projected answers.
 * Parameter body: The unchanged body described by its established rig snapshot.
 * Parameter posture: The current clinical angles and root heading.
 * Parameter bones: The same candidate's actual resolved bone frames.
 * Parameter variables: Requested variables, including duplicates, in output
 * order.
 * Parameter projection: Only AutoMovieEngineKinematics.prepareClampJointToSkeleton for this same unchanged
 * skeleton and canonical axes, borrowed from the current synchronous
 * operation; omitted, angle demand prepares it locally.
 * Returns: Fresh motions and a map of the actual clamped joints used for
 * angle variables.
 */
export function readHumanJacobian(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieChainBone>,
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  projection?: (joint: IAutoMovieJointPose) => IAutoMovieJointPose,
): IReading {
  const yawed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    posture.yaw,
  );
  const pitched: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    yawed,
    AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 1, y: 0, z: 0 },
      posture.pitch,
    ),
  );
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  let clamp:
    | ((joint: IAutoMovieJointPose) => IAutoMovieJointPose)
    | undefined = projection;
  let prepared: Map<AutoMovieHumanoidBone, IJointReading> | undefined;
  const clamped: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map();
  function turning(
    axis: IAutoMovieVector3,
    pivot: IAutoMovieVector3,
    moves: ReadonlySet<AutoMovieHumanoidBone> | null,
  ): IAutoMovieMotionHumanJacobian.IMotion {
    return {
      angular: axis,
      linear: AutoMovieEngineVector3.cross(
        axis,
        AutoMovieEngineVector3.scale(pivot, -1),
      ),
      moves,
    };
  }
  const motions: IAutoMovieMotionHumanJacobian.IMotion[] = variables.map(
    (
      variable: IAutoMovieMotionHumanJacobian.IVariable,
    ): IAutoMovieMotionHumanJacobian.IMotion => {
      if (variable.kind === "place")
        return {
          angular: ZERO,
          linear: {
            x: variable.axis === "x" ? 1 : 0,
            y: variable.axis === "y" ? 1 : 0,
            z: variable.axis === "z" ? 1 : 0,
          },
          moves: null,
        };
      if (variable.kind === "heading")
        return turning(
          AutoMovieEngineVector3.scale(
            variable.axis === "yaw"
              ? { x: 0, y: 1, z: 0 }
              : variable.axis === "pitch"
                ? AutoMovieEngineQuaternion.rotateVector(yawed, {
                    x: 1,
                    y: 0,
                    z: 0,
                  })
                : AutoMovieEngineQuaternion.rotateVector(pitched, {
                    x: 0,
                    y: 0,
                    z: 1,
                  }),
            RADIAN,
          ),
          posture.root,
          null,
        );
      const bone: AutoMovieHumanoidBone = variable.bone;
      let reading: IJointReading | undefined = prepared?.get(bone);
      if (reading === undefined) {
        const def: IAutoMovieBone = body.bones.get(bone)!;
        const basis: IAutoMovieJointAxes =
          AutoMovieEngineKinematics.normalizeJointAxes(
            body.poseResolution.jointAxes[bone] ??
              AutoMovieEngineDefaultJointAxes,
            bone,
          );
        const set: readonly [number, number, number] = posture.joints[
          bone
        ] ?? [0, 0, 0];
        clamp ??= AutoMovieEngineKinematics.prepareClampJointToSkeleton(
          body.skeleton,
        );
        const joint: IAutoMovieJointPose = clamp({
          bone,
          flexion: set[0],
          abduction: set[1],
          twist: set[2],
        });
        const frame: IAutoMovieRestFrame | undefined =
          AutoMovieEngineHumanoidRestFrame[bone];
        const parent: IAutoMovieQuaternion =
          def.parent === null
            ? heading
            : bones.get(def.parent)!.worldRotation;
        const order: readonly Name[] =
          basis.rotationOrder === "flexion-abduction-twist"
            ? ["flexion", "abduction", "twist"]
            : basis.twistPlacement === "distal"
              ? ["abduction", "flexion", "twist"]
              : ["twist", "abduction", "flexion"];
        reading = {
          joint,
          basis,
          frame,
          order,
          prefix: [
            AutoMovieEngineQuaternion.multiply(parent, def.rest.rotation),
          ],
          carried: carriedBy(body, bone),
        };
        clamped.set(bone, joint);
        prepared ??= new Map();
        prepared.set(bone, reading);
      }
      const name: Name = NAMES[variable.axis];
      const depth: number = reading.order.indexOf(name);

      // Extend only the factors this requested axis has before it. A later
      // variable on this unchanged joint reuses the completed same prefix.
      while (reading.prefix.length <= depth) {
        const earlier: Name = reading.order[reading.prefix.length - 1]!;
        const factor: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.fromAxisAngle(
            reading.basis[earlier],
            ((reading.joint[earlier] ?? 0) -
              (reading.frame?.[earlier]?.neutral ?? 0)) /
              (reading.frame?.[earlier]?.sign ?? 1),
          );
        reading.prefix.push(
          AutoMovieEngineQuaternion.multiply(
            reading.prefix[reading.prefix.length - 1]!,
            factor,
          ),
        );
      }
      return turning(
        AutoMovieEngineVector3.scale(
          AutoMovieEngineQuaternion.rotateVector(
            reading.prefix[depth]!,
            reading.basis[name],
          ),
          RADIAN / (reading.frame?.[name]?.sign ?? 1),
        ),
        bones.get(bone)!.worldPosition,
        reading.carried,
      );
    },
  );
  return { motions, clamped };
}

/*
 * A segment's twist under a motion.
 * Parameter motion: The motion.
 * Parameter bone: The segment's bone.
 * Parameter origin: The bone's origin, world metres.
 * Returns: The segment's angular velocity and its origin's linear velocity;
 * nought when the motion does not move the bone.
 */
export function humanJacobianTwist(
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  bone: AutoMovieHumanoidBone,
  origin: IAutoMovieVector3,
): IAutoMovieMotionHumanJacobian.ITwist {
  if (motion.moves !== null && !motion.moves.has(bone))
    return { angular: ZERO, linear: ZERO };
  return {
    angular: motion.angular,
    linear: AutoMovieEngineVector3.add(
      motion.linear,
      AutoMovieEngineVector3.cross(motion.angular, origin),
    ),
  };
}

/*
 * A point's velocity under a motion: a column of its point Jacobian.
 * Parameter motion: The motion.
 * Parameter bone: The bone the point rides on.
 * Parameter point: The point, world metres.
 * Returns: Metres per the variable's unit; nought when the motion does not
 * move the bone.
 */
export function humanJacobianVelocity(
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  bone: AutoMovieHumanoidBone,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (motion.moves !== null && !motion.moves.has(bone)) return ZERO;
  return AutoMovieEngineVector3.add(
    motion.linear,
    AutoMovieEngineVector3.cross(motion.angular, point),
  );
}

/*
 * A joint's clinical axis.
 */
type Name = "flexion" | "abduction" | "twist";

/*
 * One candidate's result, without retaining the temporary prefix/clamp
 * preparation.
 */
interface IReading {
  /*
   * Fresh motions in the requested variable order.
   */
  motions: IAutoMovieMotionHumanJacobian.IMotion[];

  /*
   * Exact actual projections already used while forming joint variables.
   */
  clamped: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieJointPose>;
}

/*
 * Lazy fixed-joint preparation for one read's requested axes.
 */
interface IJointReading {
  /*
   * The same candidate's actual clamped articulation.
   */
  joint: IAutoMovieJointPose;

  /*
   * The existing rig snapshot's admitted joint basis.
   */
  basis: IAutoMovieJointAxes;

  /*
   * Canonical clinical affine map, absent when identity applies.
   */
  frame: IAutoMovieRestFrame | undefined;

  /*
   * Intrinsic composition order from the explicit chart or legacy twist
   * placement.
   */
  order: readonly Name[];

  /*
   * Parent/rest base followed by only the earlier factors actually requested.
   */
  prefix: IAutoMovieQuaternion[];

  /*
   * The bones the joint carries, its own included.
   */
  carried: ReadonlySet<AutoMovieHumanoidBone>;
}

/*
 * The bones a bone carries, itself included, from the body's topology.
 */
function carriedBy(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): Set<AutoMovieHumanoidBone> {
  const out: Set<AutoMovieHumanoidBone> = new Set();
  const stack: AutoMovieHumanoidBone[] = [bone];
  while (stack.length !== 0) {
    const at: AutoMovieHumanoidBone = stack.pop()!;
    out.add(at);
    for (const child of body.topology.childrenByParent.get(at) ?? [])
      stack.push(child.bone);
  }
  return out;
}

/*
 * Radians per degree.
 */
const RADIAN: number = Math.PI / 180;

/*
 * A joint's axes by the angle's index.
 */
const NAMES: readonly [Name, Name, Name] = ["flexion", "abduction", "twist"];

/*
 * No motion.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
