import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRecoveryBoundaryNode } from "./IRecoveryBoundaryNode";
import { findRecoveryBoundaryNode } from "./findRecoveryBoundaryNode";

test.each([32, 64])("looks up one shared prefix without enumerating its %i siblings", (count): void => {
  let probes: number = 0;
  function node(): IRecoveryBoundaryNode<number> {
    const children = new Map<string, IRecoveryBoundaryNode<number>>();
    return {
      children: new Proxy(children, {
        get(target, key) {
          if (key === "get")
            return (id: string) => {
              ++probes;
              return target.get(id);
            };
          if (key === "set") return target.set.bind(target);
          if (key === "size") return target.size;
          return assert.fail(`unexpected boundary enumeration via ${String(key)}`);
        },
      }),
    };
  }
  const root = node();
  const common = node();
  root.children.set("start", common);
  for (let i: number = 0; i < count; ++i) {
    const branch = node();
    common.children.set(String(i), branch);
    branch.children.set("end", { children: new Map(), value: i });
  }
  for (let i: number = 0; i < count; ++i) {
    const word = ["start", String(i), "end"];
    assert.equal(findRecoveryBoundaryNode(root, word, false, false)?.value, i);
    assert.equal(findRecoveryBoundaryNode(root, word.reverse(), true, false)?.value, i);
  }
  assert.ok(probes <= 6 * count, `${probes} child lookups`);
  const missing = ["start", "new", "end"];
  assert.equal(findRecoveryBoundaryNode(root, missing, false, false), undefined);
  assert.equal(common.children.size, count);
  const inserted = findRecoveryBoundaryNode(root, missing, false, true);
  assert.ok(inserted);
  assert.equal(common.children.size, count + 1);
  assert.equal(findRecoveryBoundaryNode(root, missing, false, false), inserted);
});
