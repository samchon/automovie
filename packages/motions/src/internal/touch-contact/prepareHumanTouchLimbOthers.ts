import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
  IAutoMovieResolvedBones,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieMotionHumanPerformerReader,
  AutoMovieHumanoidBone,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { HumanTouchLimbPersonTarget } from "./HumanTouchLimbPersonTarget";

/**
 * The parts of the touched body a laid hand must not sink into: on the
 * performer's own body every part but the touched one and the touching arm;
 * on a partner every part but the touched one, where the touch starts.
 */
export function prepareHumanTouchLimbOthers(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  bones: IAutoMovieResolvedBones,
  side: AutoMovieHumanSide,
): (target: BodyTarget) => IAutoMovieMotionHumanColliders.IPlaced[] {
  // The bones but the touching arm's, read from the regex once.
  const arm: RegExp = new RegExp(
    `^${side}(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)`,
  );
  const apart: IAutoMovieResolvedBones = bones.map(
    (bone: IAutoMovieResolvedBone | undefined): IAutoMovieResolvedBone | undefined =>
      bone !== undefined && !arm.test(bone.bone) ? bone : undefined,
  );
  const place = prepareHumanColliderPlacement(context.body);
  return (target: BodyTarget): IAutoMovieMotionHumanColliders.IPlaced[] => {
    if (target.kind === "person") {
      const partner: IAutoMovieMotionHumanPerformerReader = context.performer(
        target.subject,
      );
      const own: AutoMovieHumanoidBone =
        partner.body.surfaces.regions[target.region].bone;
      return prepareHumanColliderPlacement(partner.body)(
        partner.prepareBones(partner.body.colliders.bones)(context.offset),
      ).filter(
        (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          segment.bone !== own,
      );
    }
    const own: AutoMovieHumanoidBone =
      context.body.surfaces.regions[target.region].bone;
    return place(
      apart.map(
        (
          bone: IAutoMovieResolvedBone | undefined,
        ): IAutoMovieResolvedBone | undefined =>
          bone !== undefined && bone.bone !== own ? bone : undefined,
      ),
    );
  };
}

/**
 * The record of `ISelfTarget`'s site.
 */
type ISelfTarget = { kind: "self" };

/**
 * A target on the performer's own body.
 */
type SelfTarget = Extract<IAutoMovieMotionTarget, ISelfTarget>;

/**
 * A target a touch lays its hand on: the performer's own region or another's.
 */
type BodyTarget = SelfTarget | HumanTouchLimbPersonTarget;
