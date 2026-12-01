import {
  AutoMovieEngineBoneIndex,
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
import { HUMAN_JACOBIAN_ZERO } from "./HUMAN_JACOBIAN_ZERO";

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
  bones: readonly (IAutoMovieChainBone | undefined)[],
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
  let clamp: ((joint: IAutoMovieJointPose) => IAutoMovieJointPose) | undefined =
    projection;
  let prepared: (IJointReading | undefined)[] | undefined;
  const clamped: (IAutoMovieJointPose | undefined)[] = [];
  function turning(
    axis: IAutoMovieVector3,
    pivot: IAutoMovieVector3,
    moves: readonly AutoMovieHumanoidBone[] | null,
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
          angular: HUMAN_JACOBIAN_ZERO,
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
      let reading: IJointReading | undefined =
        prepared?.[AutoMovieEngineBoneIndex[bone]];
      if (reading === undefined) {
        const def: IAutoMovieBone = body.bones[AutoMovieEngineBoneIndex[bone]]!;
        const basis: IAutoMovieJointAxes =
          AutoMovieEngineKinematics.normalizeJointAxes(
            body.poseResolution.jointAxes[bone] ??
              AutoMovieEngineDefaultJointAxes,
            bone,
          );
        const set: readonly [number, number, number] = posture.joints[bone] ?? [
          0, 0, 0,
        ];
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
            : bones[AutoMovieEngineBoneIndex[def.parent]]!.worldRotation;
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
        clamped[AutoMovieEngineBoneIndex[bone]] = joint;
        prepared ??= [];
        prepared[AutoMovieEngineBoneIndex[bone]] = reading;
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
        bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
        reading.carried,
      );
    },
  );
  return { motions, clamped };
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
  clamped: readonly (IAutoMovieJointPose | undefined)[];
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
  carried: readonly AutoMovieHumanoidBone[];
}

/*
 * The bones a bone carries, itself included, from the body's topology.
 */
function carriedBy(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): AutoMovieHumanoidBone[] {
  const out: AutoMovieHumanoidBone[] = [];
  const stack: AutoMovieHumanoidBone[] = [bone];
  while (stack.length !== 0) {
    const at: AutoMovieHumanoidBone = stack.pop()!;
    if (!out.includes(at)) out.push(at);
    for (const child of body.topology.children[AutoMovieEngineBoneIndex[at]] ??
      [])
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
