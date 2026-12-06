import {
  AutoMovieRenderInspection,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { InspectionScene } from "../../../../tooling/test-runner/src/support/render/InspectionScene";

/**
 * A mark whose anchor object the request hides, or whose anchor is invisible,
 * is not drawn, while a mark whose own path is selected keeps its anchor's
 * visibility out of `parts`.
 *
 * Scenarios:
 *
 * 1. A contact mark at `probe/contact` anchored to `hero` is drawn and selected
 *    when nothing is hidden.
 * 2. With `hide` naming `hero`, the mark is neither drawn nor selected, although
 *    its own path is not under `hero`.
 * 3. With `hide` naming a sibling quad instead, the mark is drawn again.
 * 4. With `hero` made invisible, the mark is not drawn.
 * 5. With `parts` naming only the mark's path, the mark is drawn although its
 *    anchor is not selected and is taken off every layer.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names selection of a mark separately from the visibility, request-hidden state and selection of its anchor.
 * @evidence contracts/development/testing.md#behavioral-verification Runs typed inspection requests with a contact mark anchored to one of two quads. Reads the drawn marks and selected paths with no hide, a hidden anchor, a hidden sibling, an invisible anchor and a mark-only selection.
 * @evidence contracts/development/testing.md#independent-expectations The contact's own path does not share the anchor prefix. Hiding or disabling the anchor still suppresses it. Hiding the sibling keeps it visible, and naming the mark alone draws it even while the anchor is outside the selected surface layers.
 */
export function test_render_scene_apply_inspection_mark_anchor_hidden(): void {
  const hero: THREE.Mesh = InspectionScene.quad("hero");
  const stage: THREE.Scene = InspectionScene.scene(
    hero,
    InspectionScene.quad("prop", 4),
  );
  const marks = [
    InspectionScene.mark(
      "probe/contact",
      "contact",
      0x00c2a8,
      { type: "points", points: [0, 0, 0] },
      { anchor: "hero" },
    ),
  ];
  function drawn(changes: Parameters<typeof InspectionScene.ask>[0]): {
    drawn: number;
    selected: string[];
    heroMask: number;
  } {
    const handle: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({ marks: ["contact"], ...changes }),
        marks,
      });
    const out: { drawn: number; selected: string[]; heroMask: number } = {
      drawn: InspectionScene.dots(stage).length,
      selected: [...handle.selected],
      heroMask: hero.layers.mask,
    };
    handle.restore();
    return out;
  }

  // 1. Nothing hidden.
  TestValidator.equals("the mark is drawn", drawn({}), {
    drawn: 1,
    selected: ["hero", "prop", "probe/contact"],
    heroMask: 1,
  });

  // 2. The anchor hidden.
  TestValidator.equals(
    "hiding the anchor hides the mark",
    drawn({ hide: ["hero"] }),
    {
      drawn: 0,
      selected: ["prop"],
      heroMask: 0,
    },
  );

  // 3. A sibling hidden.
  TestValidator.equals(
    "hiding a sibling leaves the mark",
    drawn({ hide: ["prop"] }),
    {
      drawn: 1,
      selected: ["hero", "probe/contact"],
      heroMask: 1,
    },
  );

  // 4. An invisible anchor.
  hero.visible = false;
  TestValidator.equals(
    "an invisible anchor hides the mark",
    drawn({}).drawn,
    0,
  );
  hero.visible = true;

  // 5. Parts naming the mark alone.
  TestValidator.equals(
    "parts naming the mark draws it without its anchor",
    drawn({ parts: ["probe/contact"] }),
    { drawn: 1, selected: ["probe/contact"], heroMask: 0 },
  );
}
