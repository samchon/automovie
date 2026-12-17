import type { IPhotoFace } from "../../photo/runtime/structures/IPhotoFace";
import type { IPhotoFacePoint } from "../../photo/runtime/structures/IPhotoFacePoint";
import { PHOTO_FACE_POSE_BASIS } from "../photo-face/PHOTO_FACE_POSE_BASIS";
import type { IPhotoFaceFixture } from "./IPhotoFaceFixture";

/**
 * Project a mirror-symmetric face orthographically into a 1000-pixel photo.
 *
 * The pose landmarks are MediaPipe's canonical ones. The measured sites are
 * synthetic, in canonical centimetres with x toward the subject's left, y up
 * and z toward the camera, and each pair shares its depth: the cheek chord is
 * 14 cm, the gonial chord 11, the outer lip corners 5, the widest alar pair
 * (64, 294) 3.6, the lower vermilion 0.9, the right opening 0.6 and the left
 * opening 0.75. Lips are closed unless `lipGap` parts them.
 */
export function createPhotoFace(fixture: IPhotoFaceFixture = {}): IPhotoFace {
  const sites: Map<number, readonly [number, number, number]> = new Map();
  for (const [id, , x, y, z] of PHOTO_FACE_POSE_BASIS) sites.set(id, [x, y, z]);
  function pair(right: number, left: number, x: number, y: number, z: number): void {
    sites.set(right, [-x, y, z]);
    sites.set(left, [x, y, z]);
  }
  pair(234, 454, 7, 0.7, -2.4);
  pair(172, 397, 5.5, -6.2, -0.6);
  pair(61, 291, 2.5, -4.3, 4.3);
  pair(98, 327, 1.4, -1.7, 5.2);
  pair(64, 294, 1.8, -1.3, 5.4);
  pair(48, 278, 1.6, -0.9, 5.8);
  pair(115, 344, 1.3, -0.6, 6.4);
  pair(220, 440, 0.9, -0.3, 6.9);
  pair(45, 275, 0.5, -0.2, 7.3);
  sites.set(159, [-3.18, 2.96, 3.88]);
  sites.set(145, [-3.18, 2.36, 3.88]);
  sites.set(386, [3.18, 3, 3.88]);
  sites.set(374, [3.18, 2.25, 3.88]);
  sites.set(0, [0, -3.4, 6]);
  sites.set(17, [0, -4.9, 5.2]);
  sites.set(8, [0, 4, 5.3]);
  sites.set(2, [0, -2.1, 6.1]);
  const gap: number = fixture.lipGap ?? 0;
  const upper: number[] = [191, 80, 81, 82, 13, 312, 311, 310, 415];
  const lower: number[] = [95, 88, 178, 87, 14, 317, 402, 318, 324];
  for (const [i, id] of upper.entries()) {
    sites.set(id, [(i - 4) / 2, -4, 5.2]);
    sites.set(lower[i]!, [(i - 4) / 2, -4 - gap, 5.2]);
  }
  for (const [id, site] of Object.entries(fixture.sites ?? {})) sites.set(Number(id), site ?? [NaN, NaN, NaN]);

  const radians: number = Math.PI / 180;
  const yaw: number = (fixture.yaw ?? 0) * radians;
  const tilt: number = -(fixture.pitch ?? 0) * radians;
  const roll: number = (fixture.roll ?? 0) * radians;
  const scale: number = fixture.pixelsPerCentimetre ?? 30;
  const origin: IPhotoFacePoint = fixture.origin ?? { x: 500, y: 500 };
  // Rz(roll) Rx(tilt) Ry(yaw), then photo rows run down.
  function project([x, y, z]: readonly [number, number, number]): IPhotoFacePoint {
    const x1: number = x * Math.cos(yaw) + z * Math.sin(yaw);
    const z1: number = -x * Math.sin(yaw) + z * Math.cos(yaw);
    const y2: number = y * Math.cos(tilt) - z1 * Math.sin(tilt);
    const x3: number = x1 * Math.cos(roll) - y2 * Math.sin(roll);
    const y3: number = x1 * Math.sin(roll) + y2 * Math.cos(roll);
    return { x: origin.x + scale * x3, y: origin.y - scale * y3 };
  }
  const points: IPhotoFacePoint[] = Array.from({ length: 468 },
    (_: unknown, id: number): IPhotoFacePoint => project(sites.get(id) ?? [0, 0, 0]));
  return { region: { left: 0, top: 0, width: 1000, height: 1000 }, scaleX: 1, scaleY: 1, points };
}
