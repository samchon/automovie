import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  type AutoMovieRenderDrawFilm,
  AutoMovieRenderPass,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import * as THREE from "three";

import { createRecordedFilmSubject } from "../test/render/createRecordedFilmSubject";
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
            `composite ${layers.map((layer) => `${layer.slot}@${layer.weight}`).join(" ")}`,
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
  ): createRecordedFilmSubject.IDouble {
    return createRecordedFilmSubject({
      transition: { kind, duration: 1 },
      seekShot: true,
      optics: false,
    });
  }

  test("places the zero-weight live layer at a fade's midpoint and clears without a paint", async (): Promise<void> => {
    // A one-second fade from output 1 s shows black at 1.5 s.
    const fade: createRecordedFilmSubject.IDouble = film("fade");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const paint = (): void => {
      steps.push("paint");
    };
    await placeInspectorTransition(transition, {
      name: "film",
      instance: fade.subject,
      request: readInspectorAddress("at=1.5").inspection,
      compositor: compositor(steps),
      seconds: 1.5,
      lift: (): void => {
        steps.push("lift");
      },
      paint,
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
    const dissolve: createRecordedFilmSubject.IDouble = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const paint = (): void => {
      steps.push("paint");
    };
    await placeInspectorTransition(transition, {
      name: "film",
      instance: dissolve.subject,
      request: readInspectorAddress(address).inspection,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {
        steps.push("lift");
      },
      paint,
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

  test("composites nothing without a compositor and places the live shot by the film clock", async (): Promise<void> => {
    const dissolve: createRecordedFilmSubject.IDouble = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    await placeInspectorTransition(transition, {
      name: "film",
      instance: dissolve.subject,
      request: readInspectorAddress("at=0.5").inspection,
      compositor: null,
      seconds: 0.5,
      lift: (): void => {
        steps.push("lift");
      },
      paint: (): void => {
        steps.push("paint");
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
    const dissolve: createRecordedFilmSubject.IDouble = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    await placeInspectorTransition(transition, {
      name: "film",
      instance: dissolve.subject,
      request: readInspectorAddress(address).inspection,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {
        steps.push("lift");
      },
      paint: (): void => {
        steps.push("paint");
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
    const dissolve: createRecordedFilmSubject.IDouble = film("crossDissolve");
    const steps: string[] = [];
    const transition: IInspectorTransition<AutoMovieRenderDrawFilm.IRenderer> =
      recorded(steps);
    const placed: Promise<void> = placeInspectorTransition(transition, {
      name: "film",
      instance: dissolve.subject,
      request: readInspectorAddress("at=1.25").inspection,
      compositor: compositor(steps),
      seconds: 1.25,
      lift: (): void => {},
      paint: (): void => {
        steps.push("paint");
      },
    });
    disposeInspectorTransition(transition);
    await placed;
    assert.deepEqual(dissolve.calls, [{ name: "seek", shot: null, numbers: [1.25] }]);
    assert.deepEqual(steps, ["dispose"]);
  });
});
