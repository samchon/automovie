import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetLink,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBody,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { findHumanBodySurfaceFrame } from "./findHumanBodySurfaceFrame";
import { prepareHumanBoneSurfaceFrame } from "./prepareHumanBoneSurfaceFrame";
import { preparePointHumanLink } from "./preparePointHumanLink";

/** Bind the body feature independently of how many features share its pose. */
export function prepareHumanBoneSelector(
  entity: string,
  body: IAutoMovieMotionHumanBody | undefined,
  target:
    | IAutoMovieMotionFrameTargetSite
    | IAutoMovieMotionFrameTargetLink
    | IAutoMovieMotionFrameTargetSegment<IAutoMovieMotionFrameTargetSegment.Face>,
): IAutoMovieResult<ISelector, IAutoMovieMotionError, null> {
  if (target.type === "site") {
    const site: ReturnType<typeof findHumanBodySurfaceFrame> =
      findHumanBodySurfaceFrame(body!, target.site);
    if (!site.success) return site;
    const surface: ReturnType<typeof prepareHumanBoneSurfaceFrame> =
      prepareHumanBoneSurfaceFrame(site.value);
    return {
      success: true,
      value: {
        bone: site.value.bone,
        place: (bone: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
          surface({
            worldPosition: bone.position,
            worldRotation: bone.rotation,
          }),
      },
    };
  }
  const link: AutoMovieHumanoidBone = target.link as AutoMovieHumanoidBone;
  if (body === undefined || (target.type === "link" &&
      (!Object.hasOwn(AutoMovieCoreBoneIndex, link) ||
      body.bones[AutoMovieCoreBoneIndex[link]] === undefined)))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "target.link",
      value: link,
      reason: `${entity} has no rig link ${link}`,
      fix: "name an available bone on a performer, or a material site on a prop",
    });
  const point: ReturnType<ReturnType<typeof preparePointHumanLink>> | undefined =
    target.type === "segment"
      ? preparePointHumanLink(body, link)(target.share, target.face)
      : undefined;
  if (point?.success === false) return point;
  return {
    success: true,
    value: {
      bone: link,
      place: (bone: IAutoMovieRigidTransform): IAutoMovieRigidTransform =>
        point === undefined
          ? bone
          : AutoMovieCoreRigidTransform.prepareCompose(bone)(point.value),
    },
  };
}

interface ISelector {
  bone: AutoMovieHumanoidBone;
  place: (bone: IAutoMovieRigidTransform) => IAutoMovieRigidTransform;
}
