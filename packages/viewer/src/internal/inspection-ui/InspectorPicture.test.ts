import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, test } from "vitest";

import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import type { IInspectorReportStore } from "../inspection/IInspectorReportStore";
import { createInspectorReportStore } from "../inspection/createInspectorReportStore";
import { createPanelContext } from "../test/viewer/createPanelContext";
import { InspectorPicture } from "./InspectorPicture";
import { InspectorPictureNotes } from "./InspectorPictureNotes";

describe("InspectorPicture", (): void => {
  function page(reports: IInspectorReportStore, request: string): string {
    return renderToStaticMarkup(
      createElement(InspectorPicture, {
        canvas: { current: null },
        context: createPanelContext(reports, request),
        expected: true,
      }),
    );
  }

  test("puts the picked points over the only picture, without a caption", (): void => {
    const drawn: string = page(createInspectorReportStore(), "pick=0.25:0.5");
    assert.match(drawn, /style="inset:0"/u);
    assert.match(drawn, /left:25%;top:50%/u);
    assert.doesNotMatch(drawn, /am-caption/u);
  });

  test("gives each of several pictures its caption, its picks and its refusal", (): void => {
    const reports: IInspectorReportStore = createInspectorReportStore();
    const size = { width: 100, height: 50 };
    reports.publish(INSPECTOR_REPORTS.pictures, {
      pictures: [
        { view: "front", pass: "beauty", left: 0, top: 5, ...size, error: null },
        { view: "roof", pass: "beauty", left: 101, top: 5, ...size, error: "no view roof" },
      ],
      missing: 0,
    });
    const drawn: string = page(reports, "views=front;roof&pick=0.25:0.5");
    assert.match(drawn, /left:101px;top:5px;width:100px;height:50px/u);
    assert.equal(drawn.match(/am-caption/gu)?.length, 2);
    assert.equal(drawn.match(/left:25%;top:50%/gu)?.length, 2);
    assert.match(drawn, /front · beauty/u);
    assert.equal(drawn.match(/am-refused/gu)?.length, 1);
    assert.match(drawn, /no view roof/u);
  });

  test("lists the bodies a pass has no picture of, once for all its views", (): void => {
    const reports: IInspectorReportStore = createInspectorReportStore();
    const place = { left: 0, top: 0, width: 100, height: 50, error: null };
    reports.publish(INSPECTOR_REPORTS.pictures, {
      pictures: [
        { view: "front", pass: "pose", ...place, undrawn: ["horse"] },
        { view: "roof", pass: "pose", ...place, undrawn: ["horse", "stage/arm"] },
        { view: "front", pass: "beauty", ...place },
      ],
      missing: 0,
    });
    const { request } = createPanelContext(reports, "views=front;roof&passes=pose,beauty");
    const drawn: string = renderToStaticMarkup(
      createElement(InspectorPictureNotes, { reports, request }),
    );
    assert.equal(drawn.match(/<details>/gu)?.length, 1);
    assert.match(drawn, /2 bodies without a picture in pose/u);
    assert.match(drawn, /<li>horse<\/li><li>stage\/arm<\/li>/u);
  });
});
