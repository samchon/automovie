import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  type AutoMovieRenderDraw,
  type AutoMovieRenderDrawFilm,
  AutoMovieRenderPass,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import * as THREE from "three";

import { filmResponseRendererFields } from "../test/viewer/filmResponseRendererFields";
import type { IInspectorTransition } from "./IInspectorTransition";
import { finishInspectorTransition } from "./finishInspectorTransition";

describe("finishInspectorTransition", (): void => {
  const beauty: IAutoMovieRenderPass = AutoMovieRenderPass.list()[0]!;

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
            `composite ${layers.map((layer) => `${"slot" in layer ? layer.slot : "colour"}@${layer.weight}`).join(" ")} ${transparent}`,
          );
        },
        over: (): void => {},
        dispose: (): void => {},
      },
      composition,
      shown: null,
      alone: null,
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

  test("clears a gap and restores the previous colour without painting a shot", (): void => {
    const steps: string[] = [];
    const transition = recorded(steps, null, true);
    transition.filler = { r: 1, g: 0, b: 0, a: 1, hex: null };
    transition.compositor = {
      ...transition.compositor!,
      getClearColor: (target) => target.setRGB(0, 0, 1),
      getClearAlpha: () => 0.5,
      setClearColor: (color, alpha) => {
        assert(color instanceof THREE.Color);
        steps.push(color.getHexString() + "@" + alpha);
      },
    };
    assert.equal(finishInspectorTransition(transition, beauty, painter(steps)), true);
    assert.deepEqual(steps, ["canvas", "ff0000@1", "clear", "0000ff@0.5"]);

    // A pass whose colours are values shows nothing in a gap.
    steps.length = 0;
    assert.equal(finishInspectorTransition(transition, {}, painter(steps)), true);
    assert.deepEqual(steps, ["canvas", "000000@0", "clear", "0000ff@0.5"]);
  });

  test("leaves the picture to the mount without a composition or a compositor", (): void => {
    const steps: string[] = [];
    assert.equal(
      finishInspectorTransition(recorded(steps, null, true), beauty, painter(steps)),
      false,
    );
    assert.equal(
      finishInspectorTransition(
        recorded(steps, { beforeShown: [], shown: null, layers: [] }, false),
        beauty,
        painter(steps),
      ),
      false,
    );
    assert.deepEqual(steps, []);
  });

  test("paints, holds and composites the shown layer with the held ones, opaque unless the pass is not", (): void => {
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(
        steps,
        { beforeShown: [live], shown: outgoing, layers: [outgoing, live] },
        true,
      );
    assert.equal(finishInspectorTransition(transition, beauty, painter(steps)), true);
    assert.deepEqual(steps, ["paint", "hold 0", "composite 0@0.75 1@0.25 false"]);
    steps.length = 0;
    assert.equal(
      finishInspectorTransition(transition, { transparent: true }, painter(steps)),
      true,
    );
    assert.deepEqual(steps, ["paint", "hold 0", "composite 0@0.75 1@0.25 true"]);
  });

  test("composites the held layers without painting a shown layer of no weight", (): void => {
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps, { beforeShown: [live], shown: null, layers: [live] }, true);
    assert.equal(finishInspectorTransition(transition, beauty, painter(steps)), true);
    assert.deepEqual(steps, ["composite 1@0.25 false"]);
  });

  test("mixes the colour of a gap under a clip only into a pass that shows colours", (): void => {
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> = recorded(steps, {
      beforeShown: [live], shown: null, layers: [live],
      backdrop: { type: "color", color: { r: 1, g: 0, b: 0, a: 1, hex: null }, weight: 0.75 },
    }, true);
    assert.equal(finishInspectorTransition(transition, beauty, painter(steps)), true);
    assert.deepEqual([...steps[0]!.split(" ").slice(1, 3)].sort(), ["1@0.25", "colour@0.75"]);
    steps.length = 0;
    assert.equal(finishInspectorTransition(transition, {}, painter(steps)), true);
    assert.deepEqual(steps, ["composite 1@0.25 false"]);
  });

  test("clears the canvas when no layer has weight", (): void => {
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps, { beforeShown: [], shown: null, layers: [] }, true);
    assert.equal(finishInspectorTransition(transition, beauty, painter(steps)), true);
    assert.deepEqual(steps, ["canvas", "clear"]);
  });
});
