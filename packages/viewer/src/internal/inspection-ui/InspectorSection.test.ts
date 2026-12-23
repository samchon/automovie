import assert from "node:assert/strict";
import { createElement, type JSX } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, test } from "vitest";

import { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IInspectorReportStore } from "../inspection/IInspectorReportStore";
import { createInspectorReportStore } from "../inspection/createInspectorReportStore";
import { createPanelContext } from "../test/viewer/createPanelContext";
import { InspectorPanelBoundary } from "./InspectorPanelBoundary";
import { InspectorSection } from "./InspectorSection";

describe("InspectorSection", (): void => {
  const pressure: IAutoMovieViewerInspectorReports.IKind<number> = {
    id: "boiler.pressure",
    initial: 0,
  };
  const boiler: IAutoMovieViewerInspectorPanel = {
    id: "boiler",
    title: "Boiler",
    order: 650,
    applies: (): boolean => true,
    Component: ({ context }): JSX.Element =>
      createElement(
        "output",
        null,
        `${AutoMovieViewerInspector.useReport(context.reports, pressure)} bar`,
      ),
  };

  test("draws a host's panel with the newest report of its kind", (): void => {
    const store: IInspectorReportStore = createInspectorReportStore();
    store.publish(pressure, 7);
    const page: string = renderToStaticMarkup(
      createElement(InspectorSection, {
        panel: boiler,
        context: createPanelContext(store),
      }),
    );
    assert.match(page, /<summary>Boiler<\/summary>/);
    assert.match(page, /<output>7 bar<\/output>/);
  });

  test("draws nothing of a panel that does not apply and the error of one that cannot tell", (): void => {
    const context: IAutoMovieViewerInspectorPanel.IContext = createPanelContext(
      createInspectorReportStore(),
    );
    assert.equal(
      renderToStaticMarkup(
        createElement(InspectorSection, {
          panel: { ...boiler, applies: (): boolean => false },
          context,
        }),
      ),
      "",
    );
    assert.match(
      renderToStaticMarkup(
        createElement(InspectorSection, {
          panel: {
            ...boiler,
            applies: (): boolean => {
              throw new Error("no gauge");
            },
          },
          context,
        }),
      ),
      /Boiler” failed: no gauge/,
    );
  });

  test("keeps the message of a panel that throws while it is drawn", (): void => {
    assert.deepEqual(
      InspectorPanelBoundary.getDerivedStateFromError(new Error("no gauge")),
      { error: "no gauge" },
    );
  });
});
