import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Read the rigid portion of an authored or posed hinge.
 */
export function readPoleVaultHingeFrame(
  site: IAutoMovieAffordance,
): IAutoMovieRigidTransform {
  return { position: site.frame.translation, rotation: site.frame.rotation };
}
