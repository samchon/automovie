import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/** Check the played +Z axis of a pointer against the direction to a mark. */
export function assertTipAim(
  played: Required<IPlayedActs>,
  pointer: string,
  mark: string,
  seconds: readonly number[],
  goal: string,
  requested: number,
): void {
  const row = played.report.statements.find(({ statement }) => statement.path.join("/") === goal);
  assert.ok(row, goal);
  for (const second of seconds) {
    assert.ok(row.answers.some(({ outcome, interval }) => outcome.type === "met" && interval.start <= second && second <= interval.end), goal + " at " + second);
    const sample = played.reader.read({ second });
    const { position, rotation: { x, y, z, w } } = played.pose(pointer, sample)("tip");
    const target = played.pose(mark, sample)("middle").position;
    const dx = target.x - position.x;
    const dy = target.y - position.y;
    const dz = target.z - position.z;
    const dot = 2 * (x * z + y * w) * dx + 2 * (y * z - x * w) * dy + (1 - 2 * (x * x + y * y)) * dz;
    const cosine = dot / AutoMovieGeometryMath.hypot(dx, dy, dz);
    const limit = 2;
    assert.ok(cosine >= AutoMovieGeometryMath.cos(limit * Math.PI / 180), JSON.stringify({ pointer, mark, second, cosine, requested, limit }));
  }
}
