import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { assertNear } from "./assertNear";
import type { drawActs } from "./drawActs";

/**
 * Compare a missed positional relation with the separation in its first site's axes.
 * When supplied, the errors must give the worst distance for each missed relation.
 */
export function assertRelationGap(
  played: ReturnType<typeof drawActs>["played"],
  paths: readonly string[],
  first: (second: number, index: number, side: "left" | "right") => IAutoMovieRigidTransform,
  second: (second: number, index: number, side: "left" | "right") => IAutoMovieVector3,
  errors?: ReturnType<typeof drawActs>["errors"],
): void {
  let measured = 0;
  for (const { statement, answers } of played.report.statements) {
    const path = statement.path.join("/");
    const index = paths.indexOf(path);
    if (index === -1) continue;
    let largest = 0;
    for (const { outcome, part, worst } of answers) {
      if ((outcome.type !== "nearest" && outcome.type !== "impossible") || outcome.remains.unit !== "m") continue;
      assert.ok(worst !== null, path);
      const side = part === "meet" && worst > 0 ? "left" : "right";
      const { position: p, rotation: q } = first(worst, index, side);
      const b = second(worst, index, side);
      const gap = AutoMovieGeometryQuaternion.rotateVector(
        { x: -q.x, y: -q.y, z: -q.z, w: q.w },
        { x: b.x - p.x, y: b.y - p.y, z: b.z - p.z },
      );
      // At a failed meeting the first out-of-tolerance direction settles the conjunction.
      const axis = part === "meet" ? (["x", "y", "z"] as const).find((key) => Math.abs(gap[key]) > 0.001) : part;
      assert.ok(axis === "x" || axis === "y" || axis === "z", JSON.stringify({ path, part, gap }));
      const distance = Math.abs(gap[axis]);
      assertNear(outcome.remains.value, distance, `${path} ${part} at ${worst} ${JSON.stringify(gap)}`, 0.001);
      largest = Math.max(largest, outcome.remains.value);
      measured++;
    }
    if (errors && largest > 0) {
      const findings = errors.filter(({ kind, reason }) => kind === "missed" &&
        reason.startsWith(`The relation ${path} `) && / m(?: are missing)?\./.test(reason));
      assert.deepEqual(findings.map(({ severity, value }) => [severity, value]), [["error", largest]], path);
    }
  }
  assert.ok(measured > 0, paths.join(" or "));
}
