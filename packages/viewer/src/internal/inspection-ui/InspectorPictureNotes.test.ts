import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "vitest";

import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import type { IInspectorReportStore } from "../inspection/IInspectorReportStore";
import { createInspectorReportStore } from "../inspection/createInspectorReportStore";
import { InspectorPictureNotes } from "./InspectorPictureNotes";

test("says which shot of a transition stands alone in the picture, and nothing outside one", (): void => {
  const reports: IInspectorReportStore = createInspectorReportStore();
  function notes(): string {
    return renderToStaticMarkup(createElement(InspectorPictureNotes, { reports }));
  }
  assert.equal(notes(), "");
  reports.publish(INSPECTOR_REPORTS.alone, "street");
  assert.match(notes(), /mixes several shots[^<]*street[^<]*alone/u);
  reports.publish(INSPECTOR_REPORTS.alone, null);
  assert.equal(notes(), "");
});
