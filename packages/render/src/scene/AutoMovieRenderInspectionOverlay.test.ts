import { AutoMovieRenderInspectionOverlay } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderInspectionOverlay", (): void => {
  test("creates a diagnostic overlay that renders an empty sample through the package entry", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const overlay = AutoMovieRenderInspectionOverlay.createDiagnosticOverlay();
    let rendered: number = 0;
    const legend = overlay.render({
      scene,
      diagnostics: { scope: "s", time: { filmTime: 1 }, coverage: [], findings: [] },
      width: 640,
      height: 360,
      stroke: 2,
      render: (): void => {
        ++rendered;
      },
    });
    assert.deepEqual([legend, rendered, scene.children.length], [[], 1, 0]);
    overlay.dispose();
  });
});
