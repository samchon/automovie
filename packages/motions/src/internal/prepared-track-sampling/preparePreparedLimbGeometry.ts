import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ranged } from "./prepare-prepared-limb-geometry/ranged";

/**
 * A limb as a hinged chain toward a target, its mid joint's twist laid on the
 * end's offset where the joint composes it distal of the hinge and on the mid
 * bone's rest where it composes it proximal, so a twist never moves the end.
 */
export function preparePreparedLimbGeometry(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
  preferred: number = 0,
): {
  (
    parent: IAutoMovieRigidTransform,
    target: IAutoMovieVector3,
    twist: number,
  ): IAutoMovieHingedChainGeometry;
  reference: Pick<IAutoMovieHingedChainGeometry, "midOffset" | "midRest" | "endOffset" | "hinge">;
} {
  const lower: AutoMovieHumanoidBone = constants.chain.lower;
  const axes: IAutoMovieJointAxes | undefined =
    body.poseResolution.jointAxes[lower];
  const distal: boolean =
    axes?.twistPlacement === "distal" ||
    axes?.rotationOrder === "flexion-abduction-twist";
  const upperTrans: IAutoMovieVector3 = constants.upperTranslation;
  const upperRot: IAutoMovieQuaternion = constants.upperRotation;
  const range: IAutoMovieHingedChainGeometry["range"] = ranged(body, constants);
  const jointAdmit: IAutoMovieMotionHumanBody["poseResolution"]["joint"] =
    body.poseResolution.joint;
  const preferredTurn: IAutoMovieQuaternion = jointAdmit({
    bone: lower,
    flexion: null,
    abduction: null,
    twist: preferred,
  });
  const preferredMidRest: IAutoMovieQuaternion = distal
    ? constants.lowerRotation
    : AutoMovieEngineQuaternion.multiply(constants.lowerRotation, preferredTurn);
  const preferredEndOffset: IAutoMovieVector3 = distal
    ? AutoMovieEngineQuaternion.rotateVector(preferredTurn, constants.effectorOffset)
    : constants.effectorOffset;
  const scratchTwist: IAutoMovieJointPose = {
    bone: lower,
    flexion: null,
    abduction: null,
    twist: 0,
  };
  let busy: boolean = false;

  function read(
    parent: IAutoMovieRigidTransform,
    target: IAutoMovieVector3,
    twist: number,
  ): IAutoMovieHingedChainGeometry {
    let midRest: IAutoMovieQuaternion;
    let endOffset: IAutoMovieVector3;
    if (Object.is(twist, preferred)) {
      midRest = preferredMidRest;
      endOffset = preferredEndOffset;
    } else {
      const ownScratch: boolean = !busy;
      if (ownScratch) busy = true;
      const input: IAutoMovieJointPose = ownScratch
        ? scratchTwist
        : { bone: lower, flexion: null, abduction: null, twist };
      let turn: IAutoMovieQuaternion;
      try {
        input.twist = twist;
        turn = jointAdmit(input);
      } finally {
        if (ownScratch) busy = false;
      }
      midRest = distal
        ? constants.lowerRotation
        : AutoMovieEngineQuaternion.multiply(constants.lowerRotation, turn);
      endOffset = distal
        ? AutoMovieEngineQuaternion.rotateVector(turn, constants.effectorOffset)
        : constants.effectorOffset;
    }

    // Inline `AutoMovieEngineRigidTransform.prepareCompose(parent)(upper)` with
    // bit-exact quaternion multiply, normalize, and vector rotation.
    const pr: IAutoMovieQuaternion = parent.rotation;
    const pp: IAutoMovieVector3 = parent.position;
    const pqx: number = pr.x;
    const pqy: number = pr.y;
    const pqz: number = pr.z;
    const pqw: number = pr.w;
    const ux: number = upperTrans.x;
    const uy: number = upperTrans.y;
    const uz: number = upperTrans.z;
    const tx: number = 2 * (pqy * uz - pqz * uy);
    const ty: number = 2 * (pqz * ux - pqx * uz);
    const tz: number = 2 * (pqx * uy - pqy * ux);
    const rpx: number = ux + pqw * tx + (pqy * tz - pqz * ty);
    const rpy: number = uy + pqw * ty + (pqz * tx - pqx * tz);
    const rpz: number = uz + pqw * tz + (pqx * ty - pqy * tx);
    let worldPosition: IAutoMovieVector3;
    if (
      Math.abs(rpx) < Infinity &&
      Math.abs(rpy) < Infinity &&
      Math.abs(rpz) < Infinity
    ) {
      worldPosition = { x: pp.x + rpx, y: pp.y + rpy, z: pp.z + rpz };
    } else {
      const rotated: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        pr,
        upperTrans,
      );
      worldPosition = {
        x: pp.x + rotated.x,
        y: pp.y + rotated.y,
        z: pp.z + rotated.z,
      };
    }
    const worldRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.normalize({
        x: pqw * upperRot.x + pqx * upperRot.w + pqy * upperRot.z - pqz * upperRot.y,
        y: pqw * upperRot.y - pqx * upperRot.z + pqy * upperRot.w + pqz * upperRot.x,
        z: pqw * upperRot.z + pqx * upperRot.y - pqy * upperRot.x + pqz * upperRot.w,
        w: pqw * upperRot.w - pqx * upperRot.x - pqy * upperRot.y - pqz * upperRot.z,
      });

    if (range === undefined)
      return {
        upper: { worldPosition, worldRotation },
        midOffset: constants.lowerOffset,
        midRest,
        endOffset,
        hinge: constants.hinge,
        target,
      };
    return {
      upper: { worldPosition, worldRotation },
      midOffset: constants.lowerOffset,
      midRest,
      endOffset,
      hinge: constants.hinge,
      target,
      range,
    };
  }
  return Object.assign(read, {
    reference: {
      midOffset: constants.lowerOffset,
      midRest: preferredMidRest,
      endOffset: preferredEndOffset,
      hinge: constants.hinge,
    },
  });
}
