import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Place one collider probe in its owner's resolved world frame.
 *
 * @param chain The arm's resolved joint positions and segment rotations.
 * @param probe The probe in its owning segment's local frame.
 * @returns The probe's world position in metres.
 */
export function placeHumanArmSurfaceProbe(
  chain: Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">,
  probe: IAutoMovieMotionHumanArmGeometry.IFrameProbe,
): IAutoMovieVector3 {
  const { owner, point: offset }: IAutoMovieMotionHumanArmGeometry.IFrameProbe =
    probe;
  const origin: IAutoMovieVector3 =
    owner === "upper"
      ? chain.shoulder
      : owner === "lower"
        ? chain.elbow
        : chain.wrist;
  const rotation: IAutoMovieQuaternion =
    owner === "upper"
      ? chain.upper
      : owner === "lower"
        ? chain.lower
        : chain.hand;
  const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    offset,
  );
  point.x = origin.x + point.x;
  point.y = origin.y + point.y;
  point.z = origin.z + point.z;
  return point;
}
