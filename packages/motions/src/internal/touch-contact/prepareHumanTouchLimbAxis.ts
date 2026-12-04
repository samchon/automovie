import { AutoMovieEngineVector3, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPerformerReader,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import type { HumanTouchLimbPersonTarget } from "./HumanTouchLimbPersonTarget";

/**
 * What a touch reads of the body it lays its hand on: the long axis of a
 * partner's touched limb, along which a flat hand lies (`limb`), and the other
 * parts of that body the hand must not sink into.
 */
/**
 * The long axis of a partner's touched segment where the touch starts: its
 * capsule collider's, which runs along the segment's local `+Y`. A segment
 * with no capsule (a box of the trunk) has none.
 */
export function prepareHumanTouchLimbAxis(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
): (target: HumanTouchLimbPersonTarget) => IAutoMovieVector3 | undefined {
  return (target: HumanTouchLimbPersonTarget): IAutoMovieVector3 | undefined => {
    const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
      target.subject,
    );
    const bone: AutoMovieHumanoidBone =
      partner.body.surfaces.regions[target.region].bone;
    const segment: IAutoMovieMotionHumanColliders.IPlaced | undefined =
      prepareHumanColliderPlacement(partner.body)(
        partner.prepareBones([bone])(context.offset),
      ).find(
        (s: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          s.bone === bone,
      );
    const capsule: Shape | undefined = segment?.shapes.find(
      (shape: Shape): boolean => shape.kind === "capsule",
    );
    if (segment === undefined || capsule === undefined) return undefined;
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          segment.pose.rotation,
          capsule.transform.rotation,
        ),
        { x: 0, y: 1, z: 0 },
      ),
    );
  };
}

/*
 * One collider shape of a placed segment.
 */
type Shape = IAutoMovieMotionHumanColliders.IPlaced["shapes"][number];
