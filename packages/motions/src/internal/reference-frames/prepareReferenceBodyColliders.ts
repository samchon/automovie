import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { prepareReferencePlacedBody } from "./prepareReferencePlacedBody";

/** Prepare the selected subject's body colliders for action-local reads. */
export function prepareReferenceBodyColliders(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    entity?: string;
    before?: (t: number) => IAutoMovieMotionHumanPosture;
    delay?: number;
    without?: readonly AutoMovieHumanoidBone[];
  },
): (t: number) => IAutoMovieCurlChainUntilContact.ICollider[] {
  const { body, bones } = prepareReferencePlacedBody(context, props);
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (t: number): IAutoMovieCurlChainUntilContact.ICollider[] =>
    place(bones(t))
      .filter(
        (part: IHumanColliderPlacementPlaced): boolean =>
          props.without?.includes(part.bone) !== true,
      )
      .flatMap((part: IHumanColliderPlacementPlaced) =>
        part.shapes.map(
          (
            shape: IAutoMoviePhysicalShape,
          ): IAutoMovieCurlChainUntilContact.ICollider => ({
            shape,
            frame: part.pose,
          }),
        ),
      );
}
