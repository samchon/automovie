import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";

import type { sdkTrot } from "./sdkTrot.ts";
import type { sessionRequests } from "./sessionRequests.ts";

/** Preserve the untouched choices, including shared nodes, when changing one declaration. */
export function editSession(
  staging: IAutoMovieStaging,
  scene: string,
  value: sessionRequests.Value,
  trot: typeof sdkTrot,
): IAutoMovieStaging {
  if (value === "a") return staging;
  if (value === "unpublished") return { ...staging, id: "unpublished" };
  if (value === "missing") return { ...staging, end: { type: "instant", id: "missing-end" } };
  if (scene.startsWith("person") && typeof value === "number") {
    const statements = [...staging.statements];
    for (let last = statements.length - 1; last >= 0; --last) {
      const original = statements[last]!;
      const edited = scaleFirstFraction(original, value);
      if (edited === original) continue;
      statements[last] = edited as IAutoMovieStagingStatement;
      return { ...staging, statements };
    }
    assert.fail("Missing person edit target");
  }
  let changed = 0;
  const statements = staging.statements.map((group): IAutoMovieStagingStatement => {
    if (group.type !== "group") return group;
    if (scene === "dog" && group.id === "dog-0Trots" && typeof value === "number") {
      ++changed;
      return trot.steps({ id: group.id, dog: "dog-0", strides: 5, clearance: value });
    }
    if (group.id !== "walk") return group;
    const steps = group.statements.map((one): IAutoMovieStagingStatement => {
      if (one.type === "instant" && one.id === "high3" && (value === "detached" || value === "moved"))
        return { ...one, at: { type: "second", second: 1.65 } };
      if (one.type !== "goal" || one.id !== "swing3") return one;
      ++changed;
      if (typeof value !== "number") {
        assert(one.when.type === "moment" && one.when.at.type === "instant" && one.when.at.id === "high3");
        return value === "first" ? one :
          { ...one, when: { type: "moment", at: { type: "instant", id: "otherHigh" } } };
      }
      const { aim } = one;
      assert(aim.type === "frame" && aim.hold?.y?.type === "held" && aim.hold.y.value === 0.14);
      return { ...one, aim: { ...aim, hold: { ...aim.hold, y: { ...aim.hold.y, value } } } };
    });
    // Both sources initially name the same instant. Move the discarded source first.
    if (typeof value !== "number")
      steps.push({ type: "instant", id: "otherHigh", at: { type: "second", second: value === "moved" ? 1.75 : 1.7 } });
    return { ...group, statements: steps };
  });
  assert.equal(changed, 1, "Expected one edited target");
  return { ...staging, statements };
}

/** Keep the original decimal target and copy only its path through the final matching statement. */
function scaleFirstFraction(node: unknown, ratio: number): unknown {
  if (node === null || typeof node !== "object" || ArrayBuffer.isView(node)) return node;
  for (const [key, item] of Object.entries(node)) {
    if (key === "value" && typeof item === "number" && String(item).startsWith("0."))
      return { ...node, value: item * ratio };
    const next = scaleFirstFraction(item, ratio);
    if (Object.is(next, item)) continue;
    if (!Array.isArray(node)) return { ...node, [key]: next };
    const copy = node.slice();
    copy[Number(key)] = next;
    return copy;
  }
  return node;
}
