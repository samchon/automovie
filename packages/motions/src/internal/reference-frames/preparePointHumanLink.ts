import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineSweepRotation,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionFrameTargetSegment,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersCast } from "../collider-distance/prepareHumanCollidersCast";
import { POINT_LINK_OUTSIDE } from "./POINT_LINK_OUTSIDE";
import { POINT_LINK_STILL } from "./POINT_LINK_STILL";
import { pointLinkLongest } from "./pointLinkLongest";
import { pointLinkTip } from "./pointLinkTip";

/**
 * A point along a link in the link's own frame
 * (`IAutoMovieMotionFrameTargetSegment`): the link's colliders ride it, so it
 * is taken once for a body.
 *
 * The link runs from its joint to its child's joint, the child the link's
 * longest at rest (the forearm of an upper arm, the middle finger's base of a
 * hand); a terminal link runs to its tip, where a ray along its own direction
 * from its parent meets its colliders' far end. On the axis the frame is the
 * link's own. On a face the origin is where a ray from outside along the
 * face's axis of the link's frame (front +Z, back −Z, left +X, right −X) first
 * meets the link's own colliders, +Y their outward normal there, +Z the link's
 * axis made square to it.
 * @param body The body.
 * @param link The link.
 * @returns The reader of a share of the link's length and a face.
 */
export function preparePointHumanLink(
  body: IAutoMovieMotionHumanBody,
  link: AutoMovieHumanoidBone,
): (
  share: number,
  face: IAutoMovieMotionFrameTargetSegment["face"],
) => IAutoMovieRigidTransform {
  const index: number = AutoMovieEngineBoneIndex[link];
  const child: IAutoMovieBone | undefined = pointLinkLongest(
    body.topology.children[index] ?? [],
  );
  const own: IAutoMovieResolvedBone = {
    bone: link,
    localRotation: POINT_LINK_STILL,
    worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: POINT_LINK_STILL,
  };
  const only: (IAutoMovieResolvedBone | undefined)[] = [];
  only[index] = own;
  const cast: ReturnType<ReturnType<typeof prepareHumanCollidersCast>> =
    prepareHumanCollidersCast(body)(only);
  const end: IAutoMovieVector3 =
    child === undefined
      ? pointLinkTip(cast, link, body.bones[index]!.rest.translation)
      : child.rest.translation;
  return (
    share: number,
    face: IAutoMovieMotionFrameTargetSegment["face"],
  ): IAutoMovieRigidTransform => {
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.scale(end, share);
    if (face === undefined) return { position: point, rotation: POINT_LINK_STILL };
    const out: IAutoMovieVector3 =
      face === "front"
        ? { x: 0, y: 0, z: 1 }
        : face === "back"
          ? { x: 0, y: 0, z: -1 }
          : face === "left"
            ? { x: 1, y: 0, z: 0 }
            : { x: -1, y: 0, z: 0 };
    const hit: IAutoMovieMotionHumanColliders.IHit | undefined = cast(
      AutoMovieEngineVector3.add(
        point,
        AutoMovieEngineVector3.scale(out, POINT_LINK_OUTSIDE),
      ),
      AutoMovieEngineVector3.scale(out, -1),
      POINT_LINK_OUTSIDE,
    );
    if (hit === undefined)
      throw new Error(
        `The ${link}'s colliders have no ${face} face at ${share}`,
      );
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(hit.normal);
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        end,
        AutoMovieEngineVector3.scale(y, AutoMovieEngineVector3.dot(end, y)),
      ),
    );
    const x: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
    const rotation: number[] = [0, 0, 0, 1];
    AutoMovieEngineSweepRotation.fromBasis(
      [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z],
      0,
      3,
      6,
      rotation,
      0,
    );
    return {
      position: hit.point,
      rotation: {
        x: rotation[0]!,
        y: rotation[1]!,
        z: rotation[2]!,
        w: rotation[3]!,
      },
    };
  };
}
