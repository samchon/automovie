import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/**
 * List every value a contact skin's displacement depends on besides its rest
 * shape. Two poses with equal lists displace the skin equally.
 *
 * @param resolved The pose's bones.
 * @param weights One weight per source morph target.
 */
export function readContactPoseKey(
  resolved: readonly IAutoMovieResolvedBone[],
  weights: readonly (number | undefined)[],
): (string | number)[] {
  const key: (string | number)[] = [];
  for (const { bone, worldPosition, worldRotation, localRotation } of resolved) {
    key.push(bone, worldPosition.x, worldPosition.y, worldPosition.z);
    turn(worldRotation);
    turn(localRotation);
  }
  key.push(resolved.length);
  for (let i: number = 0; i < weights.length; ++i) key.push(weights[i] ?? 0);
  return key;

  function turn(q: IAutoMovieQuaternion): void {
    key.push(q.x, q.y, q.z, q.w);
  }
}
