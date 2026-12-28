import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import { AutoMovieRenderInspectionPath } from "@automovie/render";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, test } from "vitest";

import { createInspectorReportStore } from "../../inspection/createInspectorReportStore";
import { createCaptureRequest } from "../../test/viewer/createCaptureRequest";
import { createPanelContext } from "../../test/viewer/createPanelContext";
import { InspectorSelectionPanel } from "./InspectorSelectionPanel";

describe("InspectorSelectionPanel", (): void => {
  test("precomputes direct color override ownership and switch indexes once per request", (): void => {
    const reports = createInspectorReportStore();
    const paths: string[] = Array.from({ length: 20 }, (_, i) => `prop${i}`);
    const p0: string = AutoMovieRenderInspectionPath.select("prop0", true);
    const p1: string = AutoMovieRenderInspectionPath.select("prop1", false);
    const p2: string = AutoMovieRenderInspectionPath.select("prop2", true);
    const p3: string = AutoMovieRenderInspectionPath.select("prop3", true);
    let colorPatternReads: number = 0;
    const colorOverrides = [
      {
        get pattern(): string {
          ++colorPatternReads;
          return p0;
        },
        color: 0xff0000,
      },
      {
        get pattern(): string {
          ++colorPatternReads;
          return p1;
        },
        color: 0x00ff00,
      },
    ];
    const request: IAutoMovieCapturePlanRequest = createCaptureRequest(
      {},
      { hide: [p2], color: colorOverrides },
    );
    const baseContext = createPanelContext(reports);
    const html: string = renderToStaticMarkup(
      createElement(InspectorSelectionPanel, {
        context: {
          ...baseContext,
          request,
          facts: {
            fps: 24,
            paths,
            colorsOf: () => ({ colors: [0x888888], textured: false }),
          } as unknown as NonNullable<typeof baseContext.facts>,
        },
      }),
    );
    // Reset buttons must appear ONLY for prop0 and prop1 (2 reset buttons).
    const resetButtons: number = (html.match(/back to its own colour/gu) ?? []).length;
    assert.equal(resetButtons, 2);
    // Precomputation reads each pattern once (2) + reverse lookup per row (<= 20 * 2 - 1),
    // saving 20 * 2 = 40 extra reads that InspectorPathColorReset previously performed.
    assert.ok(colorPatternReads <= 42, `colorPatternReads=${colorPatternReads}`);

    // Positive control: adding a third color override renders 3 reset buttons.
    const expanded: IAutoMovieCapturePlanRequest = createCaptureRequest(
      {},
      {
        hide: [p2],
        color: [
          { pattern: p0, color: 0xff0000 },
          { pattern: p1, color: 0x00ff00 },
          { pattern: p3, color: 0x0000ff },
        ],
      },
    );
    const expandedHtml: string = renderToStaticMarkup(
      createElement(InspectorSelectionPanel, {
        context: {
          ...baseContext,
          request: expanded,
          facts: {
            fps: 24,
            paths,
            colorsOf: () => ({ colors: [0x888888], textured: false }),
          } as unknown as NonNullable<typeof baseContext.facts>,
        },
      }),
    );
    assert.equal(
      (expandedHtml.match(/back to its own colour/gu) ?? []).length,
      3,
    );
  });
});
