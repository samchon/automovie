import type {
  IAutoMovieHelperPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * List every value a contact skin's displacement depends on besides its rest
 * shape. Two poses with equal lists displace the skin equally.
 *
 * @param resolved The pose's bones.
 * @param helpers The pose's helper joints.
 * @param weights One weight per source morph target.
 */
export function readContactPoseKey(
  resolved: readonly IAutoMovieResolvedBone[],
  helpers: readonly IAutoMovieHelperPose[] | undefined,
  weights: readonly (number | undefined)[],
): (string | number)[] {
  const key: (string | number)[] = [];
  for (const { bone, worldPosition, worldRotation, localRotation } of resolved) {
    key.push(bone, worldPosition.x, worldPosition.y, worldPosition.z);
    turn(worldRotation);
    turn(localRotation);
  }
  key.push(resolved.length);
  for (const helper of helpers ?? []) {
    key.push(
      helper.bone,
      helper.flexion ?? 0,
      helper.abduction ?? 0,
      helper.twist ?? 0,
    );
    vector(helper.translation, 0);
    vector(helper.scale, 1);
  }
  for (let i: number = 0; i < weights.length; ++i) key.push(weights[i] ?? 0);
  return key;

  function turn(q: IAutoMovieQuaternion): void {
    key.push(q.x, q.y, q.z, q.w);
  }

  function vector(
    value: IAutoMovieVector3 | null | undefined,
    neutral: number,
  ): void {
    key.push(value?.x ?? neutral, value?.y ?? neutral, value?.z ?? neutral);
  }
}
