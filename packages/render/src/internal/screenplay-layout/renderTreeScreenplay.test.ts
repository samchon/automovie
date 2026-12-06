import type { IAutoMovieScriptNode } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renderTreeScreenplay } from "./renderTreeScreenplay";

describe("renderTreeScreenplay", (): void => {
  const BEATS = [
    { id: "b1", name: "Arrive", summary: "unused", durationHint: 1 },
    { id: "b2", name: "Depart", summary: "unused", durationHint: 1 },
  ];

  test("walks each subtree before the next sibling, in declared order", (): void => {
    // Siblings are declared apart and after their children; the walk still
    // follows parent links depth-first in declaration order.
    const tree: IAutoMovieScriptNode[] = [
      { id: "x2", parent: "a2", kind: "beat", temporal: null, interactsWith: [], payload: { beat: "b2", direction: "He goes.", dialogue: [], caption: null } },
      { id: "a1", parent: "i", kind: "act", temporal: null, interactsWith: [], payload: { purpose: "One" } },
      { id: "x1", parent: "a1", kind: "beat", temporal: null, interactsWith: [], payload: { beat: "b1", direction: "He comes.", dialogue: [{ speaker: "Jo", text: "Hi.", anchor: null }], caption: "Close" } },
      { id: "i", parent: null, kind: "intent", temporal: null, interactsWith: [], payload: { logline: "Arrivals.", theme: "Return" } },
      { id: "a2", parent: "i", kind: "act", temporal: null, interactsWith: [], payload: { purpose: "Two" } },
    ];
    assert.equal(
      renderTreeScreenplay({ beats: BEATS }, tree),
      [
        "LOGLINE: Arrivals.",
        "THEME: Return",
        "",
        "ACT, One",
        "",
        "BEAT, Arrive",
        "He comes.",
        "                JO",
        "        Hi.",
        "[Shot: Close]",
        "",
        "ACT, Two",
        "",
        "BEAT, Depart",
        "He goes.",
        "",
      ].join("\n"),
    );
  });

  test("writes a scene slug with its description and a bracketed group", (): void => {
    const tree: IAutoMovieScriptNode[] = [
      { id: "s", parent: null, kind: "scene", temporal: null, interactsWith: [], payload: { interiorExterior: "EXT", location: "Pier", timeOfDay: "dusk", description: "Gulls." } },
      { id: "g", parent: "s", kind: "group", temporal: null, interactsWith: [], payload: { rationale: "Waiting" } },
    ];
    assert.equal(
      renderTreeScreenplay({ beats: BEATS }, tree),
      "\nEXT. PIER - DUSK\nGulls.\n\n[Waiting]\n",
    );
  });

  test("names an unjoined beat by its own id and skips orphaned nodes", (): void => {
    const tree: IAutoMovieScriptNode[] = [
      { id: "x", parent: null, kind: "beat", temporal: null, interactsWith: [], payload: { beat: "b9", direction: "Wait.", dialogue: [], caption: null } },
      { id: "o", parent: "missing", kind: "act", temporal: null, interactsWith: [], payload: { purpose: "Lost" } },
    ];
    assert.equal(renderTreeScreenplay({ beats: BEATS }, tree), "\nBEAT, b9\nWait.\n");
  });
});
