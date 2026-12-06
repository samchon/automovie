import * as THREE from "three";

import { createRecordedFilmSubject } from "../../../../../test/src/support/render/createRecordedFilmSubject";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IInspectorTransition } from "./IInspectorTransition";
import { createInspectorTransition } from "./createInspectorTransition";
import { disposeInspectorTransition } from "./disposeInspectorTransition";
import { finishInspectorTransition } from "./finishInspectorTransition";
import { isInspectorTransitionByShot } from "./isInspectorTransitionByShot";
import { placeInspectorTransition } from "./placeInspectorTransition";
import { readInspectorAddress } from "./readInspectorAddress";

describe("placeInspectorTransition", (): void => {
  /** A transition whose held layers are recorded instead of drawn. */
  function recorded(steps: string[]): IInspectorTransition {
    return {
      displays: {
        overlay: new THREE.Scene(),
        hold: (_renderer, slot: number): void => {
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
      compositor: null,
      disposed: false,
    };
  }

  /**
   * The compositor's clearing calls; the displays and subject never reach
   * its other members.
   */
  function compositor(steps: string[]): THREE.WebGLRenderer {
    const clearing: Pick<THREE.WebGLRenderer, "setRenderTarget" | "clear"> = {
      setRenderTarget: (target: Parameters<THREE.WebGLRenderer["setRenderTarget"]>[0]): void => {
        if (target === null) steps.push("default target");
      },
      clear: (): void => {
        steps.push("clear");
      },
    };
    return clearing as THREE.WebGLRenderer;
  }

  test("places the zero-weight live layer at a fade's midpoint and clears without a paint", async (): Promise<void> => {
    // A one-second fade from output 1 s shows black at 1.5 s.
    const fade: createRecordedFilmSubject.IDouble = createRecordedFilmSubject({
      transition: { kind: "fade", duration: 1 },
      seekShot: true,
      optics: false,
    });
    const steps: string[] = [];
    const transition: IInspectorTransition = recorded(steps);
    const paint = (): void => {
      steps.push("paint");
    };
    await placeInspectorTransition(transition, {
      name: "film",
      instance: fade.subject,
      request: readInspectorAddress("at=1.5").inspection,
      compositor: compositor(steps),
      seconds: 1.5,
      paint,
    });
    assert.equal(finishInspectorTransition(transition, paint), true);
    assert.ok(!isInspectorTransitionByShot(transition));
    assert.deepEqual(fade.calls, [{ name: "seek", shot: null, numbers: [1.5] }]);
    assert.deepEqual(steps, ["default target", "clear"]);
  });

  test("paints and holds the live layer before placing the outgoing shot by its clock", async (): Promise<void> => {
    const dissolve: createRecordedFilmSubject.IDouble = createRecordedFilmSubject({
      transition: { kind: "crossDissolve", duration: 1 },
      seekShot: true,
      optics: false,
    });
    const steps: string[] = [];
    const transition: IInspectorTransition = recorded(steps);
    const paint = (): void => {
      steps.push("paint");
    };
    await placeInspectorTransition(transition, {
      name: "film",
      instance: dissolve.subject,
      request: readInspectorAddress("at=1.25").inspection,
      compositor: compositor(steps),
      seconds: 1.25,
      paint,
    });
    // Shot B is live from 1 s; shot A's clock is 1 + t.
    assert.deepEqual(dissolve.calls, [
      { name: "seek", shot: null, numbers: [1.25] },
      { name: "beforeDraw", shot: null, numbers: [1.25] },
      { name: "seekShot", shot: "shot:a", numbers: [2.25, 1.25] },
    ]);
    assert.ok(isInspectorTransitionByShot(transition));
    assert.deepEqual(steps, ["paint", "hold 1"]);
    assert.equal(finishInspectorTransition(transition, paint), true);
    assert.equal(steps[2], "paint");
    assert.equal(steps[3], "hold 0");
    assert.match(steps[4]!, /^composite 0@0\.75 1@0\.25$/u);
  });

  test("composites nothing without a compositor and places the live shot by the film clock", async (): Promise<void> => {
    const dissolve: createRecordedFilmSubject.IDouble = createRecordedFilmSubject({
      transition: { kind: "crossDissolve", duration: 1 },
      seekShot: true,
      optics: false,
    });
    const steps: string[] = [];
    const transition: IInspectorTransition = recorded(steps);
    await placeInspectorTransition(transition, {
      name: "film",
      instance: dissolve.subject,
      request: readInspectorAddress("at=0.5").inspection,
      compositor: null,
      seconds: 0.5,
      paint: (): void => {
        steps.push("paint");
      },
    });
    assert.equal(transition.composition, null);
    assert.equal(finishInspectorTransition(transition, (): void => {}), false);
    assert.deepEqual(dissolve.calls, [{ name: "seek", shot: null, numbers: [0.5] }]);
    assert.deepEqual(steps, []);
  });

  test("paints and holds nothing once disposed during a placement", async (): Promise<void> => {
    const dissolve: createRecordedFilmSubject.IDouble = createRecordedFilmSubject({
      transition: { kind: "crossDissolve", duration: 1 },
      seekShot: true,
      optics: false,
    });
    const steps: string[] = [];
    const transition: IInspectorTransition = recorded(steps);
    const placed: Promise<void> = placeInspectorTransition(transition, {
      name: "film",
      instance: dissolve.subject,
      request: readInspectorAddress("at=1.25").inspection,
      compositor: compositor(steps),
      seconds: 1.25,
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
