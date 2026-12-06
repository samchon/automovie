import { IAutoMovieScript } from "@automovie/interface";
import { AutoMovieRenderScreenplay } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";

import { TREE_SCRIPT } from "../../../../tooling/test-runner/src/support/engine/TREE_SCRIPT";
import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { screenplayNode } from "../../../../tooling/test-runner/src/support/engine/screenplayNode";

/**
 * The treeless fallback and the guards: flat scripts stay exportable, ghost
 * references degrade to the raw id, an empty tree renders only the terminator,
 * and a script with no beats refuses to render.
 *
 * Scenarios:
 *
 * 1. A treeless script renders the flat fallback: header from the flat
 *    logline/theme, each beat as name over summary.
 * 2. A beat node naming a ghost flat beat falls back to the raw beat id; commit
 *    validation separately owns its rejection.
 * 3. `tree: []` renders an empty document body with one newline.
 * 4. Zero beats throw: there is no screenplay to render.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Renders flat scripts and raw unknown beat references, and distinguishes an empty tree from an absent screenplay.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the renderer with treeless, ghost-reference, explicitly empty and zero-beat fixtures.
 * @evidence contracts/development/testing.md#independent-expectations Literal headers, beat fragments and one terminal newline distinguish the fallbacks. The zero-beat fixture must refuse the document.
 */
export function test_render_screenplay_render_screenplay_fallback(): void {
  const flat: IAutoMovieScript = { ...TREE_SCRIPT, tree: null };
  const text: string = AutoMovieRenderScreenplay.render(flat);
  TestValidator.equals(
    "flat header from the script fields",
    namedFacts([
      [
        "textIncludesLOGLINE",
        (): boolean =>
          text.includes("LOGLINE: flat logline (ignored when a tree exists)"),
      ],
      ["textIncludesTHEME", (): boolean => text.includes("THEME: flat theme")],
    ]),
    { textIncludesLOGLINE: true, textIncludesTHEME: true },
  );
  TestValidator.equals(
    "flat beats render name over summary",
    namedFacts([
      [
        "textIncludesBEAT",
        (): boolean => text.includes("BEAT, The duel\nThe duel summary"),
      ],
      [
        "textIncludesBEAT2",
        (): boolean =>
          text.includes("BEAT, The aftermath\nThe aftermath summary"),
      ],
    ]),
    { textIncludesBEAT: true, textIncludesBEAT2: true },
  );

  const ghost: IAutoMovieScript = {
    ...TREE_SCRIPT,
    tree: [
      screenplayNode({
        id: "root",
        parent: null,
        kind: "intent",
        payload: { logline: "l", theme: "t" },
      }),
      screenplayNode({
        id: "b1",
        parent: "root",
        kind: "beat",
        payload: { beat: "ghost", direction: "d", dialogue: [], caption: null },
      }),
    ],
  };
  TestValidator.predicate(
    "ghost beat id passes through",
    AutoMovieRenderScreenplay.render(ghost).includes("BEAT, ghost"),
  );

  TestValidator.equals(
    "empty tree renders empty body",
    AutoMovieRenderScreenplay.render({ ...TREE_SCRIPT, tree: [] }),
    "\n",
  );

  TestValidator.predicate(
    "zero beats throw",
    throwsError(
      (): string =>
        AutoMovieRenderScreenplay.render({ ...TREE_SCRIPT, beats: [] }),
      "no beats",
    ),
  );
}
