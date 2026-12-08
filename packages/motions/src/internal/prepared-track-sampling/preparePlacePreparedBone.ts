import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

type PlacePreparedBone = (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieRigidTransform;

interface IChainLink {
  readonly bone: AutoMovieHumanoidBone;
  readonly restRot: IAutoMovieQuaternion;
  readonly restTrans: IAutoMovieVector3;
  readonly zeroTurn: IAutoMovieQuaternion;
}

interface IBodyPlaceBoneCache {
  readonly poseResolution: IAutoMovieMotionHumanBody["poseResolution"];
  readonly joint: IAutoMovieMotionHumanBody["poseResolution"]["joint"];
  readonly bones: IAutoMovieMotionHumanBody["bones"];
  readonly readers: Partial<Record<AutoMovieHumanoidBone, PlacePreparedBone>>;
}

const BODY_PLACE_BONE_CACHE: WeakMap<
  IAutoMovieMotionHumanBody,
  IBodyPlaceBoneCache
> = new WeakMap();

/**
 * One bone's world frame in a posture whose limbs' joints are written: its own
 * ancestors composed in closed form, so no other bone is placed.
 *
 * Ported from ozz-animation `744eb9d`, MIT,
 * `src/animation/runtime/local_to_model_job.cc`, along one bone's ancestors. A
 * bone's local rotation is its rest times its articulation.
 */
export function preparePlacePreparedBone(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): PlacePreparedBone {
  let cache: IBodyPlaceBoneCache | undefined = BODY_PLACE_BONE_CACHE.get(body);
  if (
    cache === undefined ||
    cache.poseResolution !== body.poseResolution ||
    cache.joint !== body.poseResolution.joint ||
    cache.bones !== body.bones
  ) {
    cache = {
      poseResolution: body.poseResolution,
      joint: body.poseResolution.joint,
      bones: body.bones,
      readers: {},
    };
    BODY_PLACE_BONE_CACHE.set(body, cache);
  }
  const existing: PlacePreparedBone | undefined = cache.readers[bone];
  if (existing !== undefined) return existing;

  const jointAdmit: IAutoMovieMotionHumanBody["poseResolution"]["joint"] =
    body.poseResolution.joint;
  const links: IChainLink[] = [];
  for (
    let next: AutoMovieHumanoidBone | null = bone;
    next !== null;
    next = body.bones[AutoMovieEngineBoneIndex[next]]!.parent
  ) {
    const entry: IAutoMovieBone = body.bones[AutoMovieEngineBoneIndex[next]]!;
    const zeroTurn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      entry.rest.rotation,
      jointAdmit({ bone: entry.bone, flexion: 0, abduction: 0, twist: 0 }),
    );
    links.push({
      bone: entry.bone,
      restRot: entry.rest.rotation,
      restTrans: entry.rest.translation,
      zeroTurn,
    });
  }
  const linkCount: number = links.length;
  const scratchJoint: IAutoMovieJointPose = {
    bone,
    flexion: 0,
    abduction: 0,
    twist: 0,
  };
  let busy: boolean = false;

  const reader: PlacePreparedBone = (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform => {
    const ownScratch: boolean = !busy;
    if (ownScratch) busy = true;
    const jointInput: IAutoMovieJointPose = ownScratch
      ? scratchJoint
      : { bone, flexion: 0, abduction: 0, twist: 0 };
    try {
      let px: number = 0;
      let py: number = 0;
      let pz: number = 0;
      let rx: number = 0;
      let ry: number = 0;
      let rz: number = 0;
      let rw: number = 1;
      const joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
      for (let i: number = 0; i < linkCount; ++i) {
        const link: IChainLink = links[i]!;
        const tuple: readonly [number, number, number] | undefined =
          joints[link.bone];
        let qx: number;
        let qy: number;
        let qz: number;
        let qw: number;
        if (
          tuple === undefined ||
          (Object.is(tuple[0], 0) &&
            Object.is(tuple[1], 0) &&
            Object.is(tuple[2], 0))
        ) {
          const zt: IAutoMovieQuaternion = link.zeroTurn;
          qx = zt.x;
          qy = zt.y;
          qz = zt.z;
          qw = zt.w;
        } else {
          jointInput.bone = link.bone;
          jointInput.flexion = tuple[0];
          jointInput.abduction = tuple[1];
          jointInput.twist = tuple[2];
          const art: IAutoMovieQuaternion = jointAdmit(jointInput);
          const rr: IAutoMovieQuaternion = link.restRot;
          qx = rr.w * art.x + rr.x * art.w + rr.y * art.z - rr.z * art.y;
          qy = rr.w * art.y - rr.x * art.z + rr.y * art.w + rr.z * art.x;
          qz = rr.w * art.z + rr.x * art.y - rr.y * art.x + rr.z * art.w;
          qw = rr.w * art.w - rr.x * art.x - rr.y * art.y - rr.z * art.z;
        }
        const nrx: number = qw * rx + qx * rw + qy * rz - qz * ry;
        const nry: number = qw * ry - qx * rz + qy * rw + qz * rx;
        const nrz: number = qw * rz + qx * ry - qy * rx + qz * rw;
        const nrw: number = qw * rw - qx * rx - qy * ry - qz * rz;
        rx = nrx;
        ry = nry;
        rz = nrz;
        rw = nrw;
        const tx: number = 2 * (qy * pz - qz * py);
        const ty: number = 2 * (qz * px - qx * pz);
        const tz: number = 2 * (qx * py - qy * px);
        const rpx: number = px + qw * tx + (qy * tz - qz * ty);
        const rpy: number = py + qw * ty + (qz * tx - qx * tz);
        const rpz: number = pz + qw * tz + (qx * ty - qy * tx);
        if (
          Math.abs(rpx) < Infinity &&
          Math.abs(rpy) < Infinity &&
          Math.abs(rpz) < Infinity
        ) {
          px = rpx + link.restTrans.x;
          py = rpy + link.restTrans.y;
          pz = rpz + link.restTrans.z;
        } else {
          const recovered: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(
              { x: qx, y: qy, z: qz, w: qw },
              { x: px, y: py, z: pz },
            );
          px = recovered.x + link.restTrans.x;
          py = recovered.y + link.restTrans.y;
          pz = recovered.z + link.restTrans.z;
        }
      }
      const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
      const hx: number = heading.x;
      const hy: number = heading.y;
      const hz: number = heading.z;
      const hw: number = heading.w;
      const frx: number = hw * rx + hx * rw + hy * rz - hz * ry;
      const fry: number = hw * ry - hx * rz + hy * rw + hz * rx;
      const frz: number = hw * rz + hx * ry - hy * rx + hz * rw;
      const frw: number = hw * rw - hx * rx - hy * ry - hz * rz;
      const htx: number = 2 * (hy * pz - hz * py);
      const hty: number = 2 * (hz * px - hx * pz);
      const htz: number = 2 * (hx * py - hy * px);
      const wpx: number = px + hw * htx + (hy * htz - hz * hty);
      const wpy: number = py + hw * hty + (hz * htx - hx * htz);
      const wpz: number = pz + hw * htz + (hx * hty - hy * htx);
      if (
        Math.abs(wpx) < Infinity &&
        Math.abs(wpy) < Infinity &&
        Math.abs(wpz) < Infinity
      ) {
        return {
          position: {
            x: wpx + posture.root.x,
            y: wpy + posture.root.y,
            z: wpz + posture.root.z,
          },
          rotation: { x: frx, y: fry, z: frz, w: frw },
        };
      }
      const recovered: IAutoMovieVector3 =
        AutoMovieEngineQuaternion.rotateVector(heading, {
          x: px,
          y: py,
          z: pz,
        });
      return {
        position: {
          x: recovered.x + posture.root.x,
          y: recovered.y + posture.root.y,
          z: recovered.z + posture.root.z,
        },
        rotation: { x: frx, y: fry, z: frz, w: frw },
      };
    } finally {
      if (ownScratch) busy = false;
    }
  };
  cache.readers[bone] = reader;
  return reader;
}
