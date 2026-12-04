import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingBody,
  IAutoMovieMotionHumanStrikingContact,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import {
  prepareAlignHumanHandSurface,
} from "../../posture/internal/prepareAlignHumanHandSurface";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/*
 * The body facts striking laws read: where a posture puts the shoulders, hips
 * and head before any limb is solved, where a weapon socket sits relative to
 * its wrist or ankle under a hand or foot rotation, the closed fist's finger
 * angles, and another body's limbs as capsules for the contact sweep.
 *
 * Bone-local socket and region frames are read as the engine resolves them on
 * the canonical rig, whose rest rotations are the identity (the VRM normalized
 * T-pose), so a hand or foot posed by a world rotation `G` from its rest
 * carries a socket point `p` to `wrist + G p` (the convention `HumanFoot` uses
 * for the sole).
 */
export namespace StrikingBody {
  /*
   * Prepare a fixed genuine bone demand for repeated complete trunk queries: the
   * world bones of a posture's trunk, the posture without its limb goals, so
   * the shoulders and hips are where the root, the heading and the trunk joints
   * put them, the points every limb solve starts from. No posed result or FK
   * workspace is retained by the returned producer.
   * Parameter body: The unchanged canonical body and its existing rig producer.
   * Parameter requested: Optional real output demand, snapshotted once; all outputs
   * when absent. Every authored joint is still admitted and clamped.
   * Returns: A reader of each actual posture, optional synchronous FK source
   * and optional genuine same-body ROM projector, neither retained by the
   * producer.
   */
  export function prepareTrunk(
    body: IAutoMovieMotionHumanBody,
    requested?: readonly AutoMovieHumanoidBone[],
  ): (
    posture: IAutoMovieMotionHumanPosture,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieResolvedBones {
    const frames: IHumanPoseBones = preparePoseBones(body, requested);
    const resolveAt: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieResolvedBones => {
      // The exact original complete admission/digit path with only limb goals
      // cleared.
      const pose: IAutoMoviePose = resolveAt({ ...posture, limbs: {} }).pose;
      return frames(pose);
    };
  }

  /*
   * A region of a body at its resolved bones.
   * Parameter body: The body.
   * Parameter region: The region.
   * Parameter tangent: A point of the region's surface beside its own point, as an
   * offset on its tangent plane; absent or zero, the region's own point.
   * Returns: A reader of the world point and outward normal at the body's
   * resolved bones.
   * When an offset is asked of a region the engine does not
   * place by a ray.
   */
  export function prepareRegion(
    body: IAutoMovieMotionHumanBody,
    region: AutoMovieHumanoidRegion,
    tangent?: IAutoMovieHumanoidSurfaces.ITangent,
  ): (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanStrikingBody.IRegionResult {
    return prepareRegionFrame(frame(body, region, tangent));
  }

  /* Place a resolved region frame on the same bones a caller requests. */
  export function prepareRegionFrame(
    local: IAutoMovieHumanoidSurfaces.IFrame,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanStrikingBody.IRegionResult {
    const bone: number = AutoMovieEngineBoneIndex[local.bone];
    const place: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
        local,
      );
    return (
      bones: IAutoMovieResolvedBones,
    ): IAutoMovieMotionHumanStrikingBody.IRegionResult => place(bones[bone]!);
  }
  /*
   * A region's fixed bone-local frame, including an authored tangent offset.
   * Parameter body: The unchanged canonical body supplying the physical skin.
   * Parameter region: The named anatomical region.
   * Parameter tangent: Optional fixed offset on its tangent plane; absent or zero
   * keeps the prepared centre frame.
   * Returns: The actual engine frame in its owning bone's coordinates.
   */
  export function frame(
    body: IAutoMovieMotionHumanBody,
    region: AutoMovieHumanoidRegion,
    tangent?: IAutoMovieHumanoidSurfaces.ITangent,
  ): IAutoMovieHumanoidSurfaces.IFrame {
    return tangent === undefined || (tangent.up === 0 && tangent.out === 0)
      ? body.surfaces.regions[region]
      : AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
          body.skeleton,
          body.profile,
          region,
        )(tangent);
  }

  /*
   * A region's radius: the extent the body built for it with its surfaces
   * (`humanoidSurfaceExtents`), the disc about its point that is still
   * that region, so a strike aimed within it lands on that region.
   * Parameter body: The body.
   * Parameter region: The region.
   * Returns: The radius, metres.
   * When the body's surface table gives the region no extent, a
   * defect of the body's producer.
   */
  export function radius(
    body: IAutoMovieMotionHumanBody,
    region: AutoMovieHumanoidRegion,
  ): number {
    const extent: number | undefined = body.surfaces.regions[region].radius;
    if (extent === undefined)
      throw new Error(
        `The body's surface table gives the region ${region} no extent`,
      );
    return extent;
  }

  /*
   * A hand or foot socket's offset from its wrist or ankle under a world
   * rotation of that hand or foot.
   * Parameter body: The body.
   * Parameter socket: The socket.
   * Returns: A reader of the offset, world metres, at the hand's or foot's
   * world rotation from its rest.
   */
  export function prepareSocket(
    body: IAutoMovieMotionHumanBody,
    socket: AutoMovieHumanoidSocket,
  ): (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 {
    const point: IAutoMovieVector3 = body.surfaces.sockets[socket].point;
    return (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(rotation, point);
  }

  /*
   * The hand's world rotation that points the fist along a direction with the
   * palm facing a second direction: the rest finger axis (from the wrist to the
   * middle knuckle, along the arm in the T-pose) onto `knuckles` and the rest
   * palm normal (down) toward `palm`.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Returns: A reader of the rotation at where the fist's front faces, world
   * direction, and where the palm faces, world direction (not parallel to the
   * first).
   */
  export function prepareFist(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    knuckles: IAutoMovieVector3,
    palm: IAutoMovieVector3,
  ) => IAutoMovieQuaternion {
    const left: boolean = side === "left";
    const fingers: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      body.rest[
        left
          ? AutoMovieEngineBoneIndex.leftMiddleProximal
          : AutoMovieEngineBoneIndex.rightMiddleProximal
      ]!,
      body.rest[
        left
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!,
    );
    const align: ReturnType<typeof prepareAlignHumanHandSurface> =
      prepareAlignHumanHandSurface({
        normal: fingers,
        forward: { x: 0, y: -1, z: 0 },
      });
    return (
      knuckles: IAutoMovieVector3,
      palm: IAutoMovieVector3,
    ): IAutoMovieQuaternion => align({ normal: knuckles, forward: palm });
  }

  /*
   * The foot's world rotation that points the toes along a direction with the
   * top of the foot (the instep) facing a second direction: the rest toe axis
   * (+Z) onto `toes`, the rest instep normal (+Y) toward `instep`.
   * Returns: A reader of the rotation at where the toes point, world direction,
   * and where the instep faces, world direction (not parallel to `toes`).
   */
  export function prepareFoot(): (
    toes: IAutoMovieVector3,
    instep: IAutoMovieVector3,
  ) => IAutoMovieQuaternion {
    const align: ReturnType<typeof prepareAlignHumanHandSurface> =
      prepareAlignHumanHandSurface({
        normal: { x: 0, y: 0, z: 1 },
        forward: { x: 0, y: 1, z: 0 },
      });
    return (
      toes: IAutoMovieVector3,
      instep: IAutoMovieVector3,
    ): IAutoMovieQuaternion => align({ normal: toes, forward: instep });
  }

  /*
   * The closed fist's finger and thumb angles, clinical degrees: the
   * metacarpophalangeal, proximal and distal interphalangeal joints at 85, 100
   * and 70 degrees, inside their normal 90, 100 and 80 degree ranges (American
   * Academy of Orthopaedic Surgeons, Joint Motion, 1965), with the thumb folded
   * 40 degrees across the middle phalanges. A finger curl has no effector goal
   * the limb solver could express, so it is set as angles.
   * Parameter side: The hand.
   * Returns: Clinical angles by bone.
   */
  export function curl(
    side: AutoMovieHumanSide,
  ): Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>> {
    return side === "left"
      ? {
          leftIndexProximal: [85, 0, 0],
          leftIndexIntermediate: [100, 0, 0],
          leftIndexDistal: [70, 0, 0],
          leftMiddleProximal: [85, 0, 0],
          leftMiddleIntermediate: [100, 0, 0],
          leftMiddleDistal: [70, 0, 0],
          leftRingProximal: [85, 0, 0],
          leftRingIntermediate: [100, 0, 0],
          leftRingDistal: [70, 0, 0],
          leftLittleProximal: [85, 0, 0],
          leftLittleIntermediate: [100, 0, 0],
          leftLittleDistal: [70, 0, 0],
          leftThumbProximal: [40, 0, 0],
          leftThumbDistal: [40, 0, 0],
        }
      : {
          rightIndexProximal: [85, 0, 0],
          rightIndexIntermediate: [100, 0, 0],
          rightIndexDistal: [70, 0, 0],
          rightMiddleProximal: [85, 0, 0],
          rightMiddleIntermediate: [100, 0, 0],
          rightMiddleDistal: [70, 0, 0],
          rightRingProximal: [85, 0, 0],
          rightRingIntermediate: [100, 0, 0],
          rightRingDistal: [70, 0, 0],
          rightLittleProximal: [85, 0, 0],
          rightLittleIntermediate: [100, 0, 0],
          rightLittleDistal: [70, 0, 0],
          rightThumbProximal: [40, 0, 0],
          rightThumbDistal: [40, 0, 0],
        };
  }

  /*
   * Another body's collision shapes posed by its bones: every shape of every
   * physical-profile segment (the same shapes its regions are resolved on),
   * each with the posed frame of its segment as `HumanColliderPlacement`, the
   * single owner of collider placement, gives it.
   * Parameter body: The other body.
   * Returns: A reader of the colliders, named by bone, at its resolved bones.
   */
  export function prepareColliders(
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
}
