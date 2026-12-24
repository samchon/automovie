import { AutoMovieRenderPass, type IAutoMovieRenderPass } from "@automovie/render";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as THREE from "three";
import { describe, test } from "vitest";

import { createInspectorReportStore } from "../../inspection/createInspectorReportStore";
import { readInspectorFacts } from "../../inspection/readInspectorFacts";
import { createPanelContext } from "../../test/viewer/createPanelContext";
import { InspectorShadePanel } from "./InspectorShadePanel";

describe("InspectorShadePanel", (): void => {
  const speed: IAutoMovieRenderPass = {
    id: "speed",
    label: "Speed",
    description: "Speed of each part.",
    parameters: [
      { type: "number", id: "limit", label: "White at", unit: "m/s", minimum: 0, default: 10 },
      { type: "switch", id: "arrows", label: "arrows", default: false },
    ],
    apply: (): never => {
      throw new Error("The panel draws nothing.");
    },
  };

  /** The panel of a scene that adds a pass of each part's speed. */
  function page(request: string): string {
    return renderToStaticMarkup(
      createElement(InspectorShadePanel, {
        context: createPanelContext(
          createInspectorReportStore(),
          request,
          readInspectorFacts({
            instance: {
              scene: new THREE.Scene(),
              passes: [speed],
              width: 1,
              height: 1,
              durationSeconds: 1,
              fps: 24,
            },
            seconds: 0,
          }),
        ),
      }),
    );
  }

  test("offers every pass of the subject, with the drawn one chosen", (): void => {
    const drawn: string = page("shade=normal");
    for (const { id } of AutoMovieRenderPass.describe())
      assert.ok(drawn.includes(`<option value="${id}"`), id);
    assert.match(drawn, /<option value="normal" selected="">/u);
    assert.match(drawn, /<option value="speed">Speed<\/option>/u);
  });

  test("shows one control for each setting of a pass the subject adds", (): void => {
    const drawn: string = page("shade=speed&speed=12:1");
    assert.match(drawn, /White at \(m\/s\)/u);
    assert.match(drawn, /value="12"/u);
    assert.match(drawn, /<input type="checkbox" checked=""\/> arrows/u);
  });

  test("edits one of the drawn passes, keeps the others and offers another", (): void => {
    assert.doesNotMatch(page("shade=clay"), /aria-pressed/u);
    const drawn: string = page("passes=clay,depth").replaceAll("<!-- -->", "");
    assert.equal(drawn.match(/aria-pressed/gu)?.length, 2);
    assert.match(drawn, /<option value="clay" selected="">/u);
    assert.match(drawn, /<option value="depth" disabled="">/u);
    assert.match(drawn, />add a shade</u);
    assert.match(drawn, />remove [^<]+</u);
  });

  test("shows the metres of a depth range only where the range reads them", (): void => {
    assert.match(page("shade=depth&depth=inverse:0.5,40"), /Black at \(m\)/u);
    assert.doesNotMatch(page("shade=depth&depth=relative"), /Black at/u);
  });

  test("says why settings of a subject's pass cannot be read and names a pass it lacks", (): void => {
    assert.match(page("shade=speed&speed=-1"), /Inspection speed limit &quot;-1&quot; is not a number in m\/s of at least 0/u);
    assert.match(page("shade=heat"), /heat \(not of this subject\)/u);
  });
});
