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
 * posture, body and resolved bones must describe the same current candidate.
 * Repeated variables of one joint read that candidate's one clamped joint and
 * prefix. An operation may lend its actual canonical engine clamp for this
 * same unchanged skeleton.
 * Parameter body: The unchanged body described by its established rig snapshot.
 * Parameter variables: Requested variables, including duplicates, in output
 * order.
 * Parameter projection: Only AutoMovieEngineKinematics.prepareClampJointToSkeleton for this same unchanged
 * skeleton and canonical axes; omitted, an angle variable prepares it here.
 * Returns: The bones each variable moves, in output order, and the reader of
 * fresh motions and the actual clamped joints used for angle variables, from
 * the current clinical angles and root heading and the same candidate's actual
 * resolved bone frames.
 */
export function prepareReadHumanJacobian(
  body: IAutoMovieMotionHumanBody,
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  projection?: (joint: IAutoMovieJointPose) => IAutoMovieJointPose,
): IPrepared {
  const clamp =
    projection ??
    (variables.some((variable): boolean => variable.kind === "angle")
      ? AutoMovieEngineKinematics.prepareClampJointToSkeleton(body.skeleton)
      : undefined);
  const joints: IJoint[] = [];
  const reads: (readonly [
    IAutoMovieMotionHumanJacobian.IMotion["moves"],
    ReadMotion,
  ])[] = variables.map((variable) => {
    if (variable.kind === "place") {
      const linear: IAutoMovieVector3 = {
        x: variable.axis === "x" ? 1 : 0,
        y: variable.axis === "y" ? 1 : 0,
        z: variable.axis === "z" ? 1 : 0,
      };
      return [
        null,
        (): IAutoMovieMotionHumanJacobian.IMotion => ({
          angular: HUMAN_JACOBIAN_ZERO,
          linear: { ...linear },
          moves: null,
        }),
      ];
    }
    const turning = prepareTurning(
      variable.kind === "heading" ? null : carriedBy(body, variable.bone),
    );
    if (variable.kind === "heading") {
      const axis: "yaw" | "pitch" | "roll" = variable.axis;
      return [
        turning.moves,
        ({ posture, yawed, pitched }: IMoment) =>
          turning.read(
            AutoMovieEngineVector3.scale(
              axis === "yaw"
                ? { x: 0, y: 1, z: 0 }
                : axis === "pitch"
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
          ),
      ];
    }
    const bone: AutoMovieHumanoidBone = variable.bone;
    const known: number = joints.findIndex(
      (joint: IJoint): boolean => joint.bone === bone,
    );
    const at: number = known === -1 ? joints.length : known;
    const joint: IJoint =
      known === -1 ? prepareJoint(body, bone) : joints[known]!;
    if (known === -1) joints.push(joint);
    const name: Name = NAMES[variable.axis];
    const depth: number = joint.order.indexOf(name);
    joint.depth = Math.max(joint.depth, depth);
    const axis: IAutoMovieVector3 = joint.basis[name];
    const rate: number = RADIAN / (joint.frame?.[name]?.sign ?? 1);
    return [
      turning.moves,
      ({ bones, prefixes }: IMoment) =>
        turning.read(
          AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(
              prefixes[at]![depth]!,
              axis,
            ),
            rate,
          ),
          bones[joint.index]!.worldPosition,
        ),
    ];
  });
  const readers: IJointReader[] = joints.map((joint) =>
    prepareJointReader(joint, clamp!),
  );
  return {
    moves: reads.map(([moves]) => moves),
    read: (
      posture: IAutoMovieMotionHumanPosture,
      bones: readonly (IAutoMovieChainBone | undefined)[],
    ): IReading => {
      const yawed: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.fromAxisAngle(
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
      const clamped: (IAutoMovieJointPose | undefined)[] = [];
      const prefixes: IAutoMovieQuaternion[][] = readers.map((reader) => {
        const joint: IAutoMovieJointPose = reader.joint(posture);
        clamped[reader.index] = joint;
        return reader.prefix(joint, heading, bones);
      });
      const moment: IMoment = { posture, bones, yawed, pitched, prefixes };
      return { motions: reads.map(([, read]) => read(moment)), clamped };
    },
  };
}

/*
 * A rotation about a pivot, and the bones it moves.
 */
function prepareTurning(
  moves: readonly AutoMovieHumanoidBone[] | null,
): ITurning {
  return {
    moves,
    read: (
      axis: IAutoMovieVector3,
      pivot: IAutoMovieVector3,
    ): IAutoMovieMotionHumanJacobian.IMotion => ({
      angular: axis,
      linear: AutoMovieEngineVector3.cross(
        axis,
        AutoMovieEngineVector3.scale(pivot, -1),
      ),
      moves,
    }),
  };
}

/*
 * A joint's fixed chart.
 */
function prepareJoint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): IJoint {
  const index: number = AutoMovieEngineBoneIndex[bone];
  const def: IAutoMovieBone = body.bones[index]!;
  const basis: IAutoMovieJointAxes =
    AutoMovieEngineKinematics.normalizeJointAxes(
      body.poseResolution.jointAxes[bone] ?? AutoMovieEngineDefaultJointAxes,
      bone,
    );
  return {
    bone,
    index,
    parent:
      def.parent === null ? null : AutoMovieEngineBoneIndex[def.parent],
    rest: def.rest.rotation,
    basis,
    frame: AutoMovieEngineHumanoidRestFrame[bone],
    order:
      basis.rotationOrder === "flexion-abduction-twist"
        ? ["flexion", "abduction", "twist"]
        : basis.twistPlacement === "distal"
          ? ["abduction", "flexion", "twist"]
          : ["twist", "abduction", "flexion"],
    depth: 0,
  };
}

/*
 * A joint's clamped articulation, and its parent/rest base followed by the
 * factors before the deepest axis a variable names.
 */
function prepareJointReader(
  joint: IJoint,
  clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose,
): IJointReader {
  const { bone, index, parent, rest, basis, frame }: IJoint = joint;
  const factors = joint.order.slice(0, joint.depth).map((name: Name) => ({
    name,
    axis: basis[name],
    neutral: frame?.[name]?.neutral ?? 0,
    sign: frame?.[name]?.sign ?? 1,
  }));
  return {
    index,
    joint: (posture: IAutoMovieMotionHumanPosture): IAutoMovieJointPose => {
      const set: readonly [number, number, number] = posture.joints[bone] ?? [
        0, 0, 0,
      ];
      return clamp({
        bone,
        flexion: set[0],
        abduction: set[1],
        twist: set[2],
      });
    },
    prefix: (
      joint: IAutoMovieJointPose,
      heading: IAutoMovieQuaternion,
      bones: readonly (IAutoMovieChainBone | undefined)[],
    ): IAutoMovieQuaternion[] => {
      const prefix: IAutoMovieQuaternion[] = [
        AutoMovieEngineQuaternion.multiply(
          parent === null ? heading : bones[parent]!.worldRotation,
          rest,
        ),
      ];
      for (const { name, axis, neutral, sign } of factors)
        prefix.push(
          AutoMovieEngineQuaternion.multiply(
            prefix[prefix.length - 1]!,
            AutoMovieEngineQuaternion.fromAxisAngle(
              axis,
              ((joint[name] ?? 0) - neutral) / sign,
            ),
          ),
        );
      return prefix;
    },
  };
}

/*
 * A joint's clinical axis.
 */
type Name = "flexion" | "abduction" | "twist";

/*
 * The candidate every variable's motion is read at.
 */
interface IMoment {
  posture: IAutoMovieMotionHumanPosture;
  bones: readonly (IAutoMovieChainBone | undefined)[];
  yawed: IAutoMovieQuaternion;
  pitched: IAutoMovieQuaternion;
  prefixes: readonly (readonly IAutoMovieQuaternion[])[];
}

type ReadMotion = (moment: IMoment) => IAutoMovieMotionHumanJacobian.IMotion;

/*
 * A rotation about a pivot, and the bones it moves.
 */
interface ITurning {
  moves: readonly AutoMovieHumanoidBone[] | null;
  read: (
    axis: IAutoMovieVector3,
    pivot: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanJacobian.IMotion;
}

/*
 * The variables' preparation.
 */
interface IPrepared {
  /*
   * The bones each variable moves, null for every bone.
   */
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][];

  /*
   * The motions of one candidate.
   */
  read: (
    posture: IAutoMovieMotionHumanPosture,
    bones: readonly (IAutoMovieChainBone | undefined)[],
  ) => IReading;
}

/*
 * One candidate's result.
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
 * A joint's readers at one candidate.
 */
interface IJointReader {
  index: number;
  joint: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieJointPose;
  prefix: (
    joint: IAutoMovieJointPose,
    heading: IAutoMovieQuaternion,
    bones: readonly (IAutoMovieChainBone | undefined)[],
  ) => IAutoMovieQuaternion[];
}

/*
 * A joint the variables turn.
 */
interface IJoint {
  bone: AutoMovieHumanoidBone;

  /*
   * The bone's and its parent's places in the posed list, null at the root.
   */
  index: number;
  parent: number | null;

  /*
   * The bone's rest rotation in its parent.
   */
  rest: IAutoMovieQuaternion;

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
   * How many factors stand before the deepest axis a variable names.
   */
  depth: number;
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
    out.push(at);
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
