import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";

export function projectionScale(row: ISeatedAnkleCrossShape): number {
  const { position } = row.pose;
  const origin = row.shape.transform.position;
  const { min, max } = row.bounds;
  return (
    1 +
    Math.abs(position.x) +
    Math.abs(position.y) +
    Math.abs(position.z) +
    Math.abs(origin.x) +
    Math.abs(origin.y) +
    Math.abs(origin.z) +
    Math.max(Math.abs(min.x - position.x), Math.abs(max.x - position.x)) +
    Math.max(Math.abs(min.y - position.y), Math.abs(max.y - position.y)) +
    Math.max(Math.abs(min.z - position.z), Math.abs(max.z - position.z))
  );
}
