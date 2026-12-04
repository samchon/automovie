import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineJacobian,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";

/** Bind the separable pinch coordinates to the pad each one carries. */
export function prepareHumanPinchJacobian(
  body: IAutoMovieMotionHumanBody,
  bones: readonly AutoMovieHumanoidBone[],
  constraints: readonly (IAutoMovieJointConstraint | null)[],
  variables: readonly prepareHumanPinchJacobian.IVariable[],
  thumbPad: AutoMovieHumanoidBone,
  indexPad: AutoMovieHumanoidBone,
  lever: number,
  couplingRow: readonly number[],
): IPrepared | undefined {
  const thumbChain: ReadonlySet<AutoMovieHumanoidBone> | undefined =
    ancestors(body, thumbPad);
  const indexChain: ReadonlySet<AutoMovieHumanoidBone> | undefined =
    ancestors(body, indexPad);
  if (thumbChain === undefined || indexChain === undefined) return undefined;
  const thumb: IVariableAxis[] = [];
  const index: IVariableAxis[] = [];
  variables.forEach(({ digit, axis }, column: number): void => {
    const bone: AutoMovieHumanoidBone = bones[digit]!;
    const constraint: IAutoMovieJointConstraint | null = constraints[digit]!;
    const range: IAutoMovieJointConstraint[AutoMovieClinicalAxis] | undefined =
      constraint?.[axis];
    if (
      hasLimit(constraint?.swingDeg) ||
      hasLimit(constraint?.swingTwist) ||
      hasLimit(constraint?.abductionFlexed) ||
      (hasLimit(range) && range.min === range.max)
    )
      return;
    const movesThumb: boolean = thumbChain.has(bone);
    if (movesThumb === indexChain.has(bone)) return;
    (movesThumb ? thumb : index).push({
      column,
      digit,
      read: prepareAxis(body, bone, axis, constraint),
    });
  });
  if (thumb.length + index.length === 0) return undefined;
  const requested: readonly AutoMovieHumanoidBone[] = [
    ...new Set(
      [...thumb, ...index].map(
        ({ digit }: IVariableAxis): AutoMovieHumanoidBone => bones[digit]!,
      ),
    ),
  ];
  const count: number = variables.length;
  const pointColumns: ReturnType<typeof AutoMovieEngineJacobian.preparePoint> =
    AutoMovieEngineJacobian.preparePoint({});
  const directionColumns: ReturnType<
    typeof AutoMovieEngineJacobian.prepareDirection
  > = AutoMovieEngineJacobian.prepareDirection({});
  function read(
    joints: readonly IAutoMovieJointPose[],
    frames: IAutoMovieResolvedBones,
    at: prepareHumanPinchJacobian.IFrame,
  ): (number[] | undefined)[] {
    const columns: (number[] | undefined)[] = new Array<
      number[] | undefined
    >(count).fill(undefined);
    function place(
      moving: readonly IVariableAxis[],
      pad: prepareHumanPinchJacobian.IPad,
      movesThumb: boolean,
    ): void {
      if (moving.length === 0) return;
      const axes: AutoMovieEngineJacobian.IVariable[] = moving.map(
        ({ digit, read }: IVariableAxis): AutoMovieEngineJacobian.IVariable =>
          read(joints[digit]!, frames),
      );
      const points: IAutoMovieVector3[] = pointColumns(axes, pad.point);
      const normals: IAutoMovieVector3[] = directionColumns(axes, pad.normal);
      for (let i: number = 0; i < moving.length; ++i) {
        const dNormal: IAutoMovieVector3 = normals[i]!;
        const dBetween: IAutoMovieVector3 = movesThumb
          ? points[i]!
          : AutoMovieEngineVector3.scale(points[i]!, -1);
        // Differentiate along = between · index.normal and
        // across = between - along * index.normal by the product rule.
        const dAlong: number =
          AutoMovieEngineVector3.dot(dBetween, at.index.normal) +
          (movesThumb ? 0 : AutoMovieEngineVector3.dot(at.between, dNormal));
        let dAcross: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          dBetween,
          at.index.normal,
          -dAlong,
        );
        if (!movesThumb)
          dAcross = AutoMovieEngineVector3.addScaled(
            dAcross,
            dNormal,
            -at.along,
          );
        const column: number = moving[i]!.column;
        columns[column] = [
          dNormal.x * lever,
          dNormal.y * lever,
          dNormal.z * lever,
          dAcross.x,
          dAcross.y,
          dAcross.z,
          dAlong,
          couplingRow[column]!,
        ];
      }
    }
    place(thumb, at.thumb, true);
    place(index, at.index, false);
    return columns;
  }
  return { requested, read };
}

export namespace prepareHumanPinchJacobian {
  /** A coordinate in the pinch descent, ordered by its joint slot. */
  export interface IVariable {
    digit: number;
    axis: AutoMovieClinicalAxis;
  }

  /** A pad's world point and unit normal. */
  export interface IPad {
    point: IAutoMovieVector3;
    normal: IAutoMovieVector3;
  }

  /** The posed pads and their offset resolved along the index normal. */
  export interface IFrame {
    thumb: IPad;
    index: IPad;
    between: IAutoMovieVector3;
    along: number;
  }
}

/** The bones whose rotations can move the pad, including its carrier. */
function ancestors(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): ReadonlySet<AutoMovieHumanoidBone> | undefined {
  if (!body.topology.reachableBones.includes(bone)) return undefined;
  const chain: Set<AutoMovieHumanoidBone> = new Set();
  let name: AutoMovieHumanoidBone | null = bone;
  while (name !== null) {
    const record: IAutoMovieBone | undefined = readHumanBone(body, name);
    if (record === undefined || chain.has(name)) return undefined;
    chain.add(name);
    name = record.parent;
  }
  return chain;
}

/** Recover one clinical axis in the frame immediately before its rotation. */
function prepareAxis(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  axis: AutoMovieClinicalAxis,
  constraint: IAutoMovieJointConstraint | null,
): IAxis {
  const rig: IAutoMovieMotionHumanBody["poseResolution"] = body.poseResolution;
  const basis: IAutoMovieJointAxes =
    rig.jointAxes[bone] ?? AutoMovieEngineDefaultJointAxes;
  const order: readonly AutoMovieClinicalAxis[] =
    basis.rotationOrder === "flexion-abduction-twist"
      ? ["flexion", "abduction", "twist"]
      : basis.twistPlacement === "distal"
        ? ["abduction", "flexion", "twist"]
        : ["twist", "abduction", "flexion"];
  const suffix: readonly AutoMovieClinicalAxis[] = order
    .slice(order.indexOf(axis) + 1)
    .filter(
      (next: AutoMovieClinicalAxis): boolean =>
        constraint === null || constraint[next] !== null,
    );
  const rest: IAutoMovieJointPose = {
    bone,
    flexion: null,
    abduction: null,
    twist: null,
  };
  // The rig's isolated quarter-turn gives the signed axis of a clinical
  // degree. The relative rotation cancels the rig's neutral angle.
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    rig.joint({ ...rest, [axis]: 90 }),
    AutoMovieEngineQuaternion.inverse(rig.joint({ ...rest, [axis]: 0 })),
  );
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(turn);
  const boneIndex: number = AutoMovieEngineBoneIndex[bone];
  return (
    joint: IAutoMovieJointPose,
    frames: IAutoMovieResolvedBones,
  ): AutoMovieEngineJacobian.IVariable => {
    const shown: IAutoMovieResolvedBone = frames[boneIndex]!;
    // Remove the trailing factors of the displayed rotation. The remaining
    // current coordinate rotation leaves its own axis unchanged.
    let rotation: IAutoMovieQuaternion = shown.worldRotation;
    if (suffix.length !== 0) {
      const trailing: IAutoMovieJointPose = { ...rest };
      for (const next of suffix) trailing[next] = joint[next];
      rotation = AutoMovieEngineQuaternion.multiply(
        rotation,
        AutoMovieEngineQuaternion.inverse(rig.joint(trailing)),
      );
    }
    return {
      axis: AutoMovieEngineQuaternion.rotateVector(rotation, direction),
      origin: shown.worldPosition,
    };
  };
}

interface IPrepared {
  requested: readonly AutoMovieHumanoidBone[];
  read: (
    joints: readonly IAutoMovieJointPose[],
    frames: IAutoMovieResolvedBones,
    at: prepareHumanPinchJacobian.IFrame,
  ) => (number[] | undefined)[];
}

type IAxis = (
  joint: IAutoMovieJointPose,
  frames: IAutoMovieResolvedBones,
) => AutoMovieEngineJacobian.IVariable;

interface IVariableAxis {
  column: number;
  digit: number;
  read: IAxis;
}

function hasLimit<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}
