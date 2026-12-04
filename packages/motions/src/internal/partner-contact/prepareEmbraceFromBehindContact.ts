import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IHumanAuditModelFrame } from "../../posture/internal/IHumanAuditModelFrame";
import { prepareHumanAuditModelFrame } from "../../posture/internal/prepareHumanAuditModelFrame";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/**
 * Prepare a contact's violation: the least signed distance from the audit's
 * probes of a body's parts (`humanAuditModelFrame`) to the surface they bear
 * on, with the surface's nearest bone.
 * Parameter body: The body.
 * Parameter parts: The parts that bear.
 * Parameter surface: The signed distance to the surface they bear on.
 * Returns: The reader of the violation by the body's posture.
 */
export function prepareEmbraceFromBehindContact(
  body: IAutoMovieMotionHumanBody,
  parts: readonly AutoMovieHumanoidBone[],
  surface: (
    point: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanColliders.IDistance,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanColliders.IDistance {
  const audit = prepareHumanAuditModelFrame(body);
  const bones = preparePoseBones(body);
  const resolve = prepareResolveHumanPosture(body);
  const supporting: number[] = [];
  body.tangle.parts.forEach((part, index) => {
    if (parts.includes(part.bone)) supporting.push(index);
  });
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanColliders.IDistance => {
    const frame: IHumanAuditModelFrame = audit(bones(resolve(posture).pose));
    let least: IAutoMovieMotionHumanColliders.IDistance | undefined;
    for (const i of supporting)
      for (const probe of frame.probes[i]!) {
        const near: IAutoMovieMotionHumanColliders.IDistance = surface(probe);
        if (least === undefined || near.distance < least.distance)
          least = near;
      }
    return least!;
  };
}
