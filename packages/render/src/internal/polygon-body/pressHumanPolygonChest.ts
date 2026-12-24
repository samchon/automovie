import type { Object3D } from "three";

/**
 * Press the placed chest of a figure together from its front, with its back kept where it is.
 *
 * Its depth along its own z axis shrinks from `depth` to `depth - compression`, and its
 * middle moves back by half of that.
 *
 * @param depth Depth of the chest at rest, metres.
 * @param compression How far the front goes in, metres, from 0 to `depth`.
 */
export function pressHumanPolygonChest(
  chest: Object3D,
  depth: number,
  compression: number,
): void {
  if (compression <= 0) return;
  const { x, y, z, w }: Object3D["quaternion"] = chest.quaternion;
  const back: number = compression / 2;
  chest.position.set(
    chest.position.x - back * (2 * (x * z + w * y)),
    chest.position.y - back * (2 * (y * z - w * x)),
    chest.position.z - back * (1 - 2 * (x * x + y * y)),
  );
  chest.scale.set(1, 1, (depth - compression) / depth);
}