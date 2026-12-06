import type { IAutoMovieViewerInspectorPathNode } from "../../inspector/IAutoMovieViewerInspectorPathNode";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildInspectorPathTree } from "./buildInspectorPathTree";

describe("buildInspectorPathTree", (): void => {
  function node(
    name: string,
    path: string,
    pattern: string | null,
    drawn: boolean,
    children: IAutoMovieViewerInspectorPathNode[] = [],
  ): IAutoMovieViewerInspectorPathNode {
    return { name, path, pattern, drawn, children };
  }

  test("lists paths in first appearance order and distinguishes prefixes", (): void => {
    assert.deepEqual(buildInspectorPathTree(["hero/torso", "hero/torso/arm", "prop", "hero/torso", ""]), [
      node("hero", "hero", "hero/**", false, [
        node("torso", "hero/torso", "hero/torso", true, [node("arm", "hero/torso/arm", "hero/torso/arm", true)]),
      ]),
      node("prop", "prop", "prop/**", true),
      node("", "", null, true),
    ]);
  });

  test("builds no tree from no paths", (): void => {
    assert.deepEqual(buildInspectorPathTree([]), []);
  });
});
