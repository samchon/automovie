import type { IAutoMovieInspectionTrail } from "@automovie/interface";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, test } from "vitest";

import { INSPECTOR_REPORTS } from "../../inspection/INSPECTOR_REPORTS";
import type { IInspectorReportStore } from "../../inspection/IInspectorReportStore";
import { createInspectorReportStore } from "../../inspection/createInspectorReportStore";
import { createPanelContext } from "../../test/viewer/createPanelContext";
import { InspectorMotionTrailPanel } from "./InspectorMotionTrailPanel";

describe("InspectorMotionTrailPanel", (): void => {
  const seconds: number = 10 / 24;

  /** The panel of one trail whose drawn sample projects as given. */
  function page(
    projection: IAutoMovieInspectionTrail.IProjection,
    fps: number | null,
  ): string {
    const reports: IInspectorReportStore = createInspectorReportStore();
    reports.publish(INSPECTOR_REPORTS.trails, {
      seconds,
      trails: [
        {
          path: "horse",
          times: [0, seconds],
          positions: [0, 0, 0, 1.5, 0, -2],
          stationary: false,
          samples: [0, seconds].map((filmTime: number) => ({
            time: {
              filmTime,
              outputFrame: filmTime * 24,
              shot: { path: "ride", time: filmTime / 3 },
            },
            entry: null,
            projection,
          })),
          channels: [],
        },
      ],
    });
    return renderToStaticMarkup(
      createElement(InspectorMotionTrailPanel, {
        context: { ...createPanelContext(reports), fps },
      }),
    ).replaceAll("<!-- -->", "");
  }

  test("tells the drawn sample's seconds to half a frame, or a millisecond without a rate", (): void => {
    const projection: IAutoMovieInspectionTrail.IProjection = {
      status: "in-frame",
      ndc: { x: 0.25, y: 0, z: 0.5 },
    };
    assert.ok(page(projection, 24).includes("Film 0.42 s (frame 10) · ride at 0.14 s"));
    assert.ok(page(projection, null).includes("Film 0.417 s (frame 10) · ride at 0.139 s"));
    assert.ok(page(projection, 24).includes("World origin (1.5 m, 0 m, -2 m)"));
    assert.ok(page(projection, 24).includes("in-frame · NDC (0.25, 0, 0.5)"));
  });

  test("shows a place in the picture only for a point that has one", (): void => {
    const text: string = page({ status: "behind" }, 24);
    assert.ok(text.includes("Delivery projection behind"));
    assert.ok(!text.includes("NDC"));
  });
});
