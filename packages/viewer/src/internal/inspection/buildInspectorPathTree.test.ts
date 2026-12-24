import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieViewerInspectorPathNode } from "../../inspector/IAutoMovieViewerInspectorPathNode";

import { buildInspectorPathTree } from "./buildInspectorPathTree";

describe("buildInspectorPathTree", (): void => {
  function node(
    path: string,
    pattern: string,
    objects: number,
    children: IAutoMovieViewerInspectorPathNode[] = [],
  ): IAutoMovieViewerInspectorPathNode {
    return {
      name: path.slice(path.lastIndexOf("/") + 1),
      ...{ path, pattern, objects, children },
      drawn: objects !== 0,
    };
  }

  test("lists paths in first appearance order, counts their objects and selects each path itself", (): void => {
    assert.deepEqual(
      buildInspectorPathTree(["hero/torso", "hero/torso/arm", "pipe*2", "hero/torso", ""]),
      [
        node("hero", "!hero/**", 0, [
          node("hero/torso", "!hero/torso/**", 2, [
            node("hero/torso/arm", "!hero/torso/arm/**", 1),
          ]),
        ]),
        node("pipe*2", "!pipe%2A2/**", 1),
        node("", "!/**", 1),
      ],
    );
  });

  test("builds no tree from no paths", (): void => {
    assert.deepEqual(buildInspectorPathTree([]), []);
  });
});
