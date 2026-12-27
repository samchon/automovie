import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieScript, IAutoMovieScriptNode } from "@automovie/interface";

import { renderScreenplay } from "./renderScreenplay";

const base = { temporal: null, interactsWith: [] };

function script(tree?: IAutoMovieScriptNode[] | null): IAutoMovieScript {
  return {
    logline: "A cook loses a knife.",
    theme: "Loss",
    beats: [
      { id: "b1", name: "Search", summary: "She looks.", durationHint: 1 },
      { id: "b2", name: "Find", summary: "She finds it.", durationHint: 1 },
    ],
    tree,
  };
}

describe("renderScreenplay", (): void => {
  test("writes the flat logline, theme and beat summaries without a tree", (): void => {
    assert.equal(
      renderScreenplay(script(null)),
      "LOGLINE: A cook loses a knife.\nTHEME: Loss\n\nBEAT, Search\nShe looks.\n\nBEAT, Find\nShe finds it.\n",
    );
    assert.equal(renderScreenplay(script()), renderScreenplay(script(null)));
  });

  test("walks the tree depth-first in declared child order, and skips a node without its parent", (): void => {
    // A parent may be declared after its children, and siblings apart.
    const tree: IAutoMovieScriptNode[] = [
      {
        ...base,
        id: "s",
        parent: "a",
        kind: "scene",
        payload: { interiorExterior: "INT", location: "Kitchen", timeOfDay: "night", description: "Steam." },
      },
      { ...base, id: "o", parent: "missing", kind: "act", payload: { purpose: "Lost" } },
      {
        ...base,
        id: "x",
        parent: "g",
        kind: "beat",
        payload: {
          beat: "b1",
          direction: "She opens drawers.",
          dialogue: [
            { speaker: "Ana", text: "Where is it?", anchor: null },
            { speaker: "Ben", text: "Look  there.", anchor: 1.5 },
          ],
          caption: "Wide",
        },
      },
      { ...base, id: "i", parent: null, kind: "intent", payload: { logline: "Tree logline", theme: "Tree theme" } },
      { ...base, id: "a", parent: "i", kind: "act", payload: { purpose: "Setup" } },
      { ...base, id: "g", parent: "s", kind: "group", payload: { rationale: "The search" } },
      {
        ...base,
        id: "y",
        parent: "g",
        kind: "beat",
        payload: { beat: "unknown-beat", direction: "", dialogue: [], caption: null },
      },
      {
        ...base,
        id: "s2",
        parent: "a",
        kind: "scene",
        payload: { interiorExterior: "EXT", location: "Yard", timeOfDay: "Day", description: null },
      },
    ];
    assert.equal(
      renderScreenplay(script(tree)),
      [
        "LOGLINE: Tree logline",
        "THEME: Tree theme",
        "",
        "ACT, Setup",
        "",
        "INT. KITCHEN - NIGHT",
        "Steam.",
        "",
        "[The search]",
        "",
        "BEAT, Search",
        "She opens drawers.",
        `${" ".repeat(16)}ANA`,
        `${" ".repeat(8)}Where is it?`,
        `${" ".repeat(16)}BEN`,
        `${" ".repeat(8)}[t=1.5s] Look  there.`,
        "[Shot: Wide]",
        "",
        // An unjoined beat falls back to its own id as the name.
        "BEAT, unknown-beat",
        "",
        "",
        "EXT. YARD - DAY",
        "",
      ].join("\n"),
    );
  });

  test("finishes the first act even when the second act's beat is declared first", (): void => {
    const tree: IAutoMovieScriptNode[] = [
      { ...base, id: "y", parent: "b", kind: "beat", payload: { beat: "b2", direction: "She stops.", dialogue: [], caption: null } },
      { ...base, id: "a", parent: "i", kind: "act", payload: { purpose: "One" } },
      { ...base, id: "x", parent: "a", kind: "beat", payload: { beat: "b1", direction: "She looks.", dialogue: [], caption: null } },
      { ...base, id: "i", parent: null, kind: "intent", payload: { logline: "Gone.", theme: "Loss" } },
      { ...base, id: "b", parent: "i", kind: "act", payload: { purpose: "Two" } },
    ];
    assert.equal(
      renderScreenplay(script(tree)),
      "LOGLINE: Gone.\nTHEME: Loss\n\nACT, One\n\nBEAT, Search\nShe looks.\n\nACT, Two\n\nBEAT, Find\nShe stops.\n",
    );
  });

  test("writes the header alone of a script without beats", (): void => {
    assert.equal(
      renderScreenplay({ ...script(null), beats: [] }),
      "LOGLINE: A cook loses a knife.\nTHEME: Loss\n",
    );
  });
});
