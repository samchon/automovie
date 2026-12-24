import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  type AutoMovieRenderDrawFilm,
  AutoMovieRenderPass,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import * as THREE from "three";

import { createCutRecording } from "../test/viewer/createCutRecording";
import { filmResponseRendererFields } from "../test/viewer/filmResponseRendererFields";
import type { IInspectorTransition } from "./IInspectorTransition";
import { disposeInspectorTransition } from "./disposeInspectorTransition";
import { finishInspectorTransition } from "./finishInspectorTransition";
import { isInspectorTransitionByShot } from "./isInspectorTransitionByShot";
import { placeInspectorTransition } from "./placeInspectorTransition";
import { readInspectorAddress } from "./readInspectorAddress";

describe("placeInspectorTransition", (): void => {
  const beauty: IAutoMovieRenderPass = AutoMovieRenderPass.list()[0]!;

  /** A transition whose held layers are recorded in `steps` instead of drawn. */
  function recorded(
    steps: string[],
  ): IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> {
    return {
      displays: {
        overlay: new THREE.Scene(),
        hold: (_renderer: AutoMovieRenderDrawFilm.IRenderer, slot: number): void => {
          steps.push(`hold ${slot}`);
        },
        composite: (_renderer, layers): void => {
          steps.push(
            `composite ${layers.map((layer) => `${"slot" in layer ? layer.slot : "colour"}@${layer.weight}`).join(" ")}`,
          );
        },
        over: (): void => {},
        dispose: (): void => {
          steps.push("dispose");
        },
      },
      composition: null,
      shown: null,
      alone: null,
      compositor: null,
      disposed: false,
    };
  }

  /** A film renderer that records a reset to the canvas and each clear. */
  function compositor(steps: string[]): AutoMovieRenderDrawFilm.IRenderer {
    return {
      ...filmResponseRendererFields(),
      setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
        if (target === null) steps.push("default target");
      },
      render: (): void => {},
      clear: (): void => {
        steps.push("clear");
      },
    };
  }

  function film(
    kind: "fade" | "crossDissolve",
  ): createCutRecording.IRecording {
    return createCutRecording({ kind, duration: 1 });
  }

  test("places the zero-weight live layer at a fade's midpoint and clears without a paint", async (): Promise<void> => {
    // A one-second fade from output 1 s shows black at 1.5 s.
    const fade: createCutRecording.IRecording = film("fade");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const paint = (): void => {
      steps.push("paint");
    };
    await placeInspectorTransition([{
      transition,
      request: readInspectorAddress("at=1.5").inspection,
      paint,
    }], {
      name: "film",
      instance: fade.subject,
      compositor: compositor(steps),
      seconds: 1.5,
      lift: (): void => {
        steps.push("lift");
      },
    });
    assert.equal(finishInspectorTransition(transition, beauty, paint), true);
    assert.equal(isInspectorTransitionByShot(transition), false);
    assert.deepEqual(fade.calls, [{ name: "seek", shot: null, numbers: [1.5] }]);
    assert.deepEqual(steps, ["default target", "clear"]);
  });

  test.each([
    "at=1.25",
    "at=1.25&shade=clay",
    "at=1.25&shade=graphics",
  ])("paints and holds the live layer before placing the outgoing shot by its clock: %s", async (address: string): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const paint = (): void => {
      steps.push("paint");
    };
    await placeInspectorTransition([{
      transition,
      request: readInspectorAddress(address).inspection,
      paint,
    }], {
      name: "film",
      instance: dissolve.subject,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {
        steps.push("lift");
      },
    });
    assert.equal(transition.alone, null);
    // Shot B is live from 1 s; shot A's clock is 1 + t.
    assert.deepEqual(dissolve.calls, [
      { name: "seek", shot: null, numbers: [1.25] },
      { name: "beforeDraw", shot: null, numbers: [1.25] },
      { name: "seekShot", shot: "shot:a", numbers: [2.25, 1.25] },
    ]);
    assert.equal(isInspectorTransitionByShot(transition), true);
    assert.deepEqual(steps, ["lift", "paint", "hold 1"]);
    // A quarter into the dissolve, shot A weighs 0.75 and shot B 0.25.
    assert.equal(finishInspectorTransition(transition, beauty, paint), true);
    assert.deepEqual(steps, [
      "lift",
      "paint",
      "hold 1",
      "paint",
      "hold 0",
      "composite 0@0.75 1@0.25",
    ]);
  });

  test("places each layer once for all pictures and holds it in those that mix shots", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const [first, masked, third] = ["beauty", "mask", "clay"].map((shade) => ({
      transition: recorded(steps),
      request: readInspectorAddress(`at=1.25&shade=${shade}`).inspection,
      paint: (): void => {
        steps.push(`paint ${shade}`);
      },
    }));
    await placeInspectorTransition([first!, masked!, third!], {
      name: "film",
      instance: dissolve.subject,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {
        steps.push("lift");
      },
    });
    assert.deepEqual(steps, [
      ...["lift", "paint beauty", "hold 1", "paint clay", "hold 1"],
    ]);
    assert.equal(
      dissolve.calls.filter(({ name }): boolean => name !== "beforeDraw").length,
      2,
    );
    assert.deepEqual(
      [first!, masked!, third!].map(({ transition }) => transition.alone),
      [null, "shot:a", null],
    );
  });

  test("samples each layer of weight in place of its placement", async (): Promise<void> => {
    const steps: string[] = [];
    for (const [kind, seconds] of [
      ["crossDissolve", 1.25],
      ["fade", 1.5],
      ["crossDissolve", 0.5],
    ] as const) {
      const cut: createCutRecording.IRecording = film(kind);
      const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
        recorded(steps);
      await placeInspectorTransition([{
        transition,
        request: readInspectorAddress(`at=${seconds}`).inspection,
        paint: (): void => {
          steps.push("paint");
        },
      }], {
        name: "film",
        instance: cut.subject,
        compositor: compositor(steps),
        seconds,
        lift: (): void => {},
        sample: async (layer): Promise<void> => {
          steps.push(`sample ${layer?.entry}`);
        },
      });
      steps.push(`placed ${cut.calls.length}`);
    }
    assert.deepEqual(steps, [
      // Inside a dissolve the live shot is held and the outgoing one shown.
      ...["sample 1", "paint", "hold 1", "sample 0", "placed 0"],
      // The middle of a fade shows no shot, and only its records need one.
      "placed 1",
      // Outside a transition the one shot is sampled as its own entry.
      ...["sample 0", "placed 0"],
    ]);
  });

  test("composites nothing without a compositor and places the live shot by the film clock", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    await placeInspectorTransition([{
      transition,
      request: readInspectorAddress("at=0.5").inspection,
      paint: (): void => {
        steps.push("paint");
      },
    }], {
      name: "film",
      instance: dissolve.subject,
      compositor: null,
      seconds: 0.5,
      lift: (): void => {
        steps.push("lift");
      },
    });
    assert.equal(transition.composition, null);
    // Before the dissolve the one shot is all the film shows.
    assert.equal(transition.alone, null);
    assert.equal(
      finishInspectorTransition(transition, beauty, (): void => {}),
      false,
    );
    assert.deepEqual(dissolve.calls, [{ name: "seek", shot: null, numbers: [0.5] }]);
    assert.deepEqual(steps, []);
  });

  test.each([
    "at=1.25&shade=mask",
    "at=1.25&hide=hero",
    "at=1.25&shade=clay&label=hero",
  ])("shows the heavier shot alone and says so where the picture mixes none: %s", async (address: string): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    await placeInspectorTransition([{
      transition,
      request: readInspectorAddress(address).inspection,
      paint: (): void => {
        steps.push("paint");
      },
    }], {
      name: "film",
      instance: dissolve.subject,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {
        steps.push("lift");
      },
    });
    // Only the shown layer, the outgoing shot, is placed, and nothing is held.
    assert.equal(transition.composition, null);
    assert.equal(transition.alone, "shot:a");
    assert.deepEqual(dissolve.calls, [
      { name: "seekShot", shot: "shot:a", numbers: [2.25, 1.25] },
    ]);
    assert.deepEqual(steps, []);
  });

  test("paints and holds nothing once disposed during a placement", async (): Promise<void> => {
    const dissolve: createCutRecording.IRecording = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const placed: Promise<void> = placeInspectorTransition([{
      transition,
      request: readInspectorAddress("at=1.25").inspection,
      paint: (): void => {
        steps.push("paint");
      },
    }], {
      name: "film",
      instance: dissolve.subject,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {},
    });
    disposeInspectorTransition(transition);
    await placed;
    assert.deepEqual(dissolve.calls, [{ name: "seek", shot: null, numbers: [1.25] }]);
    assert.deepEqual(steps, ["dispose"]);
  });
});
