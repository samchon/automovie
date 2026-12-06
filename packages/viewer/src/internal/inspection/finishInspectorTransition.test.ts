import type { AutoMovieRenderDraw } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IInspectorTransition } from "./IInspectorTransition";
import { finishInspectorTransition } from "./finishInspectorTransition";

describe("finishInspectorTransition", (): void => {
  function recorded(
    steps: string[],
    patch: Partial<IInspectorTransition>,
  ): IInspectorTransition {
    const clearing: Pick<THREE.WebGLRenderer, "setRenderTarget" | "clear"> = {
      setRenderTarget: (): void => {
        steps.push("target");
      },
      clear: (): void => {
        steps.push("clear");
      },
    };
    return {
      displays: {
        overlay: new THREE.Scene(),
        hold: (_renderer, slot: number): void => {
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
      composition: null,
      shown: null,
      // The displays are recorded; only the clearing calls reach the renderer.
      compositor: clearing as THREE.WebGLRenderer,
      disposed: false,
      ...patch,
    };
  }

  const paint = (steps: string[]) => (): void => {
    steps.push("paint");
  };

  test("leaves the picture to the mount outside a composited transition", (): void => {
    const steps: string[] = [];
    assert.equal(finishInspectorTransition(recorded(steps, {}), paint(steps)), false);
    assert.equal(
      finishInspectorTransition(
        recorded(steps, {
          compositor: null,
          composition: { beforeShown: [], shown: null, layers: [] },
        }),
        paint(steps),
      ),
      false,
    );
    assert.deepEqual(steps, []);
  });

  test("paints, holds and composites the shown layer with the held ones, opaque", (): void => {
    const steps: string[] = [];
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
    const transition: IInspectorTransition = recorded(steps, {
      composition: { beforeShown: [live], shown: outgoing, layers: [outgoing, live] },
    });
    assert.equal(finishInspectorTransition(transition, paint(steps)), true);
    assert.deepEqual(steps, ["paint", "hold 0", "composite 0@0.75 1@0.25 false"]);
  });

  test("clears the canvas when no layer has weight", (): void => {
    const steps: string[] = [];
    const transition: IInspectorTransition = recorded(steps, {
      composition: { beforeShown: [], shown: null, layers: [] },
    });
    assert.equal(finishInspectorTransition(transition, paint(steps)), true);
    assert.deepEqual(steps, ["target", "clear"]);
  });
});
