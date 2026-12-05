import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanStrikingContact,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";

/** Read the canonical body shapes in their posed segment frames. */
export function prepareStrikingBodyColliders(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieMotionHumanStrikingContact.ICollider[] {
  const placement: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieMotionHumanStrikingContact.ICollider[] =>
    placement(bones).flatMap(
      (
        segment: IAutoMovieMotionHumanColliders.IPlaced,
      ): IAutoMovieMotionHumanStrikingContact.ICollider[] =>
        segment.shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieMotionHumanStrikingContact.ICollider => ({
            name: segment.bone,
            pose: segment.pose,
            shape,
          }),
        ),
    );
}
