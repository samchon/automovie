import type { IAutoMovieMotionHumanBody, AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import { preparePoseBones } from "./preparePoseBones";
import { humanMaterialContactPrepareBody } from "./humanMaterialContactPrepareBody";
import { resolveHumanPosture } from "./resolveHumanPosture";

/*
 * Bind a collider demand and the FK needed to read it on any given posture.
 */
export function humanMaterialContactPreparePosture(
  body: IAutoMovieMotionHumanBody,
  names: ReadonlySet<AutoMovieHumanoidBone> = body.colliders.bones,
): (
  posture: IAutoMovieMotionHumanPosture,
  face: IHumanMaterialContactFace,
) => IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
  const bones: IHumanPoseBones = preparePoseBones(
    body,
    names,
  );
  const material: ReturnType<typeof humanMaterialContactPrepareBody> = humanMaterialContactPrepareBody(body, names);
  return (posture, face) =>
    material(bones(resolveHumanPosture(body, posture).pose), face);
}
