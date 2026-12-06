import type { IAutoMovieScript, IAutoMovieScriptNode } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildBeatCaptions } from "./buildBeatCaptions";

function script(tree: IAutoMovieScriptNode[] | null | undefined): IAutoMovieScript {
  return { logline: "", theme: "", cast: [], beats: [], tree };
}

const base = { temporal: null, interactsWith: [] };

function beat(id: string, parent: string, caption: string | null): IAutoMovieScriptNode {
  return {
    ...base,
    id,
    parent,
    kind: "beat",
    payload: { beat: `beat-${id}`, direction: "", dialogue: [], caption },
  };
}

describe("buildBeatCaptions", (): void => {
  test("yields an empty map without a tree", (): void => {
    assert.equal(buildBeatCaptions(script(undefined)).size, 0);
    assert.equal(buildBeatCaptions(script(null)).size, 0);
  });

  test("gives each beat the slug of its nearest scene ancestor", (): void => {
    const tree: IAutoMovieScriptNode[] = [
      { ...base, id: "i", parent: null, kind: "intent", payload: { logline: "", theme: "" } },
      beat("orphan", "i", "before any scene"),
      {
        ...base,
        id: "s1",
        parent: "i",
        kind: "scene",
        payload: { interiorExterior: "INT", location: "Kitchen", timeOfDay: "night", description: null },
      },
      { ...base, id: "g", parent: "s1", kind: "group", payload: { rationale: "" } },
      beat("deep", "g", null),
      {
        ...base,
        id: "s2",
        parent: "g",
        kind: "scene",
        payload: { interiorExterior: "EXT", location: "Yard", timeOfDay: "Dawn", description: null },
      },
      beat("inner", "s2", "Birds."),
    ];
    assert.deepEqual(
      [...buildBeatCaptions(script(tree))],
      [
        ["beat-orphan", { caption: "before any scene", slug: null }],
        ["beat-deep", { caption: null, slug: "INT. KITCHEN - NIGHT" }],
        ["beat-inner", { caption: "Birds.", slug: "EXT. YARD - DAWN" }],
      ],
    );
  });

  test("walks children in tree order, independent of declaration order", (): void => {
    // A child listed before its parent is still reached through the parent.
    const tree: IAutoMovieScriptNode[] = [
      beat("late", "s", "x"),
      {
        ...base,
        id: "s",
        parent: null,
        kind: "scene",
        payload: { interiorExterior: "INT", location: "a", timeOfDay: "b", description: null },
      },
    ];
    assert.deepEqual(buildBeatCaptions(script(tree)).get("beat-late"), {
      caption: "x",
      slug: "INT. A - B",
    });
  });
});
