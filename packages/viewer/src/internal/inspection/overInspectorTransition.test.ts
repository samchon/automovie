import type { AutoMovieRenderDrawFilm } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { filmResponseRendererFields } from "../../../../../tooling/test-runner/src/support/viewer/filmResponseRendererFields";
import type { IInspectorTransition } from "./IInspectorTransition";
import { overInspectorTransition } from "./overInspectorTransition";

describe("overInspectorTransition", (): void => {
  test("draws the overlay through the camera only while a compositor paints the picture", (): void => {
    const drawn: [AutoMovieRenderDrawFilm.IRenderer, THREE.Camera][] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> = {
      displays: {
        overlay: new THREE.Scene(),
        hold: (): void => {},
        composite: (): void => {},
        over: (renderer: AutoMovieRenderDrawFilm.IRenderer, camera: THREE.Camera): void => {
          drawn.push([renderer, camera]);
        },
        dispose: (): void => {},
      },
      composition: null,
      shown: null,
      compositor: null,
      disposed: false,
    };
    const camera: THREE.Camera = new THREE.PerspectiveCamera();
    overInspectorTransition(transition, camera);
    assert.deepEqual(drawn, []);
    const compositor: AutoMovieRenderDrawFilm.IRenderer = {
      ...filmResponseRendererFields(),
      render: (): void => {},
      clear: (): void => {},
    };
    transition.compositor = compositor;
    overInspectorTransition(transition, camera);
    assert.equal(drawn.length, 1);
    assert.equal(drawn[0]?.[0], compositor);
    assert.equal(drawn[0]?.[1], camera);
  });
});
