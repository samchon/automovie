import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The mid bone's world rotation below the limb's root, whose own rotation is
 * left out of `root`.
 */
export function preparePreparedLimbMiddle(
  body: IAutoMovieMotionHumanBody,
  constants: IAutoMoviePrepareChainConstants.IConstants,
): (
  root: IAutoMovieQuaternion,
  upper: IAutoMovieJointPose,
  lower: IAutoMovieJointPose,
) => IAutoMovieQuaternion {
  const { lowerRotation }: IAutoMoviePrepareChainConstants.IConstants =
    constants;
  const lrx: number = lowerRotation.x;
  const lry: number = lowerRotation.y;
  const lrz: number = lowerRotation.z;
  const lrw: number = lowerRotation.w;
  const jointAdmit: IAutoMovieMotionHumanBody["poseResolution"]["joint"] =
    body.poseResolution.joint;
  return (
    root: IAutoMovieQuaternion,
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMovieQuaternion => {
    const uq: IAutoMovieQuaternion = jointAdmit(upper);
    const ax: number = root.w * uq.x + root.x * uq.w + root.y * uq.z -
      root.z * uq.y;
    const ay: number = root.w * uq.y - root.x * uq.z +
      root.y * uq.w +
      root.z * uq.x;
    const az: number = root.w * uq.z + root.x * uq.y - root.y * uq.x +
      root.z * uq.w;
    const aw: number = root.w * uq.w -
      root.x * uq.x -
      root.y * uq.y -
      root.z * uq.z;
    const bx: number = aw * lrx + ax * lrw + ay * lrz - az * lry;
    const by: number = aw * lry - ax * lrz + ay * lrw + az * lrx;
    const bz: number = aw * lrz + ax * lry - ay * lrx + az * lrw;
    const bw: number = aw * lrw - ax * lrx - ay * lry - az * lrz;
    const lq: IAutoMovieQuaternion = jointAdmit(lower);
    return {
      x: bw * lq.x + bx * lq.w + by * lq.z - bz * lq.y,
      y: bw * lq.y - bx * lq.z + by * lq.w + bz * lq.x,
      z: bw * lq.z + bx * lq.y - by * lq.x + bz * lq.w,
      w: bw * lq.w - bx * lq.x - by * lq.y - bz * lq.z,
    };
  };
}
