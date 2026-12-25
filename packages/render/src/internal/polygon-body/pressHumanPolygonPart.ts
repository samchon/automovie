import type { Object3D } from "three";

/**
 * Press a placed part of a figure together from its front, with its back kept where it is.
 *
 * Its depth along its own z axis shrinks from `depth` to `depth - compression`, and its
 * middle moves back by half of that.
 *
 * @param depth Depth of the part at rest, metres.
 * @param compression How far the front goes in, metres, from 0 to `depth`.
 */
export function pressHumanPolygonPart(
  part: Object3D,
  depth: number,
  compression: number,
): void {
  if (compression <= 0) return;
  const { x, y, z, w }: Object3D["quaternion"] = part.quaternion;
  const back: number = compression / 2;
  part.position.set(
    part.position.x - back * (2 * (x * z + w * y)),
    part.position.y - back * (2 * (y * z - w * x)),
    part.position.z - back * (1 - 2 * (x * x + y * y)),
  );
  part.scale.set(1, 1, (depth - compression) / depth);
}
