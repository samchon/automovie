import type { Object3D } from "three";

/**
 * Press the placed chest of a figure together from its front, with its back kept where it is.
 *
 * Its depth along its own x axis shrinks from `depth` to `depth - compression`, and its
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
    chest.position.x - back * (1 - 2 * (y * y + z * z)),
    chest.position.y - back * (2 * (x * y + w * z)),
    chest.position.z - back * (2 * (x * z - w * y)),
  );
  chest.scale.set((depth - compression) / depth, 1, 1);
}