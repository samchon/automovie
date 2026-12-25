import type { IPhotoInstance } from "../../../photo/runtime/structures/IPhotoInstance";

/**
 * The best instance of one detector: the highest score, the first of equal
 * ones. A detector without scores ranks its instances by order.
 */
export function selectPhotoInstance(
  instances: readonly IPhotoInstance[],
  detector: string,
): IPhotoInstance | null {
  let best: IPhotoInstance | null = null;
  for (const instance of instances)
    if (
      instance.detector === detector &&
      (best === null ||
        (instance.score ??
        -Infinity) > (best.score ??
        -Infinity))
    )
      best = instance;
  return best;
}
