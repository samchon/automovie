import type {
  AutoMovieRenderDraw,
  AutoMovieRenderDrawFilm,
} from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { filmResponseRendererFields } from "../../../../../tooling/test-runner/src/support/viewer/filmResponseRendererFields";
import type { IInspectorTransition } from "./IInspectorTransition";
import { finishInspectorTransition } from "./finishInspectorTransition";

describe("finishInspectorTransition", (): void => {
  /**
   * A transition that records its held layers, composites and the compositor's
   * canvas resets in `steps`, with the given composition and compositor.
   */
  function recorded(
    steps: string[],
    composition: AutoMovieRenderDraw.ILayerComposition | null,
    composites: boolean,
  ): IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> {
    const compositor: AutoMovieRenderDrawFilm.IRenderer = {
      ...filmResponseRendererFields(),
      setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
        steps.push(target === null ? "canvas" : "target");
      },
      render: (): void => {},
      clear: (): void => {
        steps.push("clear");
      },
    };
    return {
      displays: {
        overlay: new THREE.Scene(),
        hold: (_renderer: AutoMovieRenderDrawFilm.IRenderer, slot: number): void => {
          steps.push(`hold ${slot}`);
        },
        composite: (_renderer, layers, transparent: boolean): void => {
          steps.push(
            `composite ${layers.map((layer) => `${layer.slot}@${layer.weight}`).join(" ")} ${transparent}`,
          );
        },
        over: (): void => {},
        dispose: (): void => {},
      },
      composition,
      shown: null,
      compositor: composites ? compositor : null,
      disposed: false,
    };
  }

  function painter(steps: string[]): () => void {
    return (): void => {
      steps.push("paint");
    };
  }

  const outgoing: AutoMovieRenderDraw.ICompositeLayer = {
    layer: { entry: 0, shot: "shot:a", time: 2.25, weight: 0.75, live: false },
    slot: 0,
    weight: 0.75,
  };
  const live: AutoMovieRenderDraw.ICompositeLayer = {
    layer: { entry: 1, shot: "shot:b", time: 0.25, weight: 0.25, live: true },
    slot: 1,
    weight: 0.25,
  };

  test("leaves the picture to the mount without a composition or a compositor", (): void => {
    const steps: string[] = [];
    assert.equal(
      finishInspectorTransition(recorded(steps, null, true), painter(steps)),
      false,
    );
    assert.equal(
      finishInspectorTransition(
        recorded(steps, { beforeShown: [], shown: null, layers: [] }, false),
        painter(steps),
      ),
      false,
    );
    assert.deepEqual(steps, []);
  });

  test("paints, holds and composites the shown layer with the held ones, opaque", (): void => {
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(
        steps,
        { beforeShown: [live], shown: outgoing, layers: [outgoing, live] },
        true,
      );
    assert.equal(finishInspectorTransition(transition, painter(steps)), true);
    assert.deepEqual(steps, ["paint", "hold 0", "composite 0@0.75 1@0.25 false"]);
  });

  test("composites the held layers without painting a shown layer of no weight", (): void => {
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps, { beforeShown: [live], shown: null, layers: [live] }, true);
    assert.equal(finishInspectorTransition(transition, painter(steps)), true);
    assert.deepEqual(steps, ["composite 1@0.25 false"]);
  });

  test("clears the canvas when no layer has weight", (): void => {
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps, { beforeShown: [], shown: null, layers: [] }, true);
    assert.equal(finishInspectorTransition(transition, painter(steps)), true);
    assert.deepEqual(steps, ["canvas", "clear"]);
  });
});
