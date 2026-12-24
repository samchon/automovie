import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { test } from "vitest";

import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import type { IInspectorReportStore } from "../inspection/IInspectorReportStore";
import { createInspectorReportStore } from "../inspection/createInspectorReportStore";
import { readInspectorAddress } from "../inspection/readInspectorAddress";
import { InspectorPictureNotes } from "./InspectorPictureNotes";

test("names what only a capture of the request draws", (): void => {
  const reports: IInspectorReportStore = createInspectorReportStore();
  reports.publish(INSPECTOR_REPORTS.pictures, { pictures: [], missing: 5 });
  assert.match(
    renderToStaticMarkup(
      createElement(InspectorPictureNotes, {
        reports,
        request: readInspectorAddress("at=1,2&views=front;left"),
      }),
    ).replaceAll("<!-- -->", ""),
    /5 more pictures, 2 seconds\./u,
  );
});

test("counts the samples of a paused picture and says when the device gives fewer", (): void => {
  const reports: IInspectorReportStore = createInspectorReportStore();
  function notes(): string {
    return renderToStaticMarkup(
      createElement(InspectorPictureNotes, {
        reports,
        request: readInspectorAddress(""),
      }),
    ).replaceAll("<!-- -->", "");
  }
  const side = { drawn: 2, asked: 2 };
  reports.publish(INSPECTOR_REPORTS.precision, {
    ...{ status: "drawing", side, moments: { drawn: 12, of: 32 } },
  });
  assert.match(notes(), /sample 12 of 32/u);
  reports.publish(INSPECTOR_REPORTS.precision, {
    ...{ status: "delivery", side, moments: null },
  });
  assert.equal(notes(), "");
  reports.publish(INSPECTOR_REPORTS.precision, {
    status: "delivery",
    side: { drawn: 1, asked: 2 },
    moments: null,
  });
  assert.match(notes(), /1 of 2 samples per\s+side/u);
});

test("says which shot of a transition stands alone in the picture, and nothing outside one", (): void => {
  const reports: IInspectorReportStore = createInspectorReportStore();
  function notes(): string {
    return renderToStaticMarkup(
      createElement(InspectorPictureNotes, {
        reports,
        request: readInspectorAddress(""),
      }),
    );
  }
  assert.equal(notes(), "");
  reports.publish(INSPECTOR_REPORTS.alone, "street");
  assert.match(notes(), /mixes several shots[^<]*street[^<]*alone/u);
  reports.publish(INSPECTOR_REPORTS.alone, null);
  assert.equal(notes(), "");
});
