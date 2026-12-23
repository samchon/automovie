import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IInspectorReportStore } from "../inspection/IInspectorReportStore";
import { createInspectorReportStore } from "../inspection/createInspectorReportStore";
import { createPanelContext } from "../test/viewer/createPanelContext";
import type { IInspectorHeading } from "./IInspectorHeading";
import { readInspectorHeading } from "./readInspectorHeading";

describe("readInspectorHeading", (): void => {
  const pressure: IAutoMovieViewerInspectorReports.IKind<number | null> = {
    id: "boiler.pressure",
    initial: null,
  };
  const boiler: IAutoMovieViewerInspectorPanel = {
    id: "boiler",
    title: "Boiler",
    order: 650,
    applies: ({ reports }): boolean => reports.read(pressure) !== null,
    note: ({ reports }): string => `${reports.read(pressure)} bar`,
    open: (): boolean => true,
    Component: (): null => null,
  };

  test("reads a panel's heading from the subject's reports and names what it read", (): void => {
    const store: IInspectorReportStore = createInspectorReportStore();
    const before: IInspectorHeading = readInspectorHeading(
      boiler,
      createPanelContext(store),
    );
    assert.equal(before.applies, false);
    assert.equal(before.note, null);
    // It is asked again once the kind it looked for is reported.
    assert.deepEqual(before.reads, [{ kind: pressure, value: null }]);
    store.publish(pressure, 7);
    const { applies, note, open }: IInspectorHeading = readInspectorHeading(
      boiler,
      createPanelContext(store),
    );
    assert.deepEqual({ applies, note, open }, {
      applies: true,
      note: "7 bar",
      open: true,
    });
  });

  test("shows a panel that throws with its error", (): void => {
    const heading: IInspectorHeading = readInspectorHeading(
      {
        ...boiler,
        applies: (): boolean => {
          throw new Error("no gauge");
        },
      },
      createPanelContext(createInspectorReportStore()),
    );
    assert.equal(heading.applies, true);
    assert.equal(heading.error, "no gauge");
  });
});
