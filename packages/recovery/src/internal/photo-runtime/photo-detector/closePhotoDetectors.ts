import type { IPhotoDetectors } from "./IPhotoDetectors";

/**
 * Close every open detector, even when one of them throws.
 *
 * @throws The first error of a detector, after all were closed.
 */
export function closePhotoDetectors(detectors: IPhotoDetectors): void {
  const errors: unknown[] = [];
  for (const { session } of detectors.open.splice(0))
    try {
      session.close();
    } catch (error: unknown) {
      errors.push(error);
    }
  if (errors.length > 0) throw errors[0];
}
