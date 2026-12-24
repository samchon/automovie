import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import { observeSceneChange } from "../test/render/observeSceneChange";
import type { IInspectionLedger } from "./IInspectionLedger";
import { createInspectionLedger } from "./createInspectionLedger";

describe("createInspectionLedger", (): void => {
  test("combines the effects of the changes that did something", (): void => {
    const ledger: IInspectionLedger = createInspectionLedger();
    let hidden: number = 0;
    ledger.change({
      id: "hide",
      effects: AutoMovieRenderInspectionEffect.VISIBILITY,
      restore: (): void => {},
      active: (): boolean => hidden !== 0,
    });
    ledger.change({
      id: "colour",
      effects: AutoMovieRenderInspectionEffect.MATERIAL,
      restore: (): void => {},
    });
    assert.equal(ledger.effects(), AutoMovieRenderInspectionEffect.MATERIAL);
    hidden = 1;
    assert.equal(
      ledger.effects(),
      AutoMovieRenderInspectionEffect.MATERIAL |
        AutoMovieRenderInspectionEffect.VISIBILITY,
    );
    ledger.clear();
    assert.equal(ledger.effects(), 0);
  });

  test("undoes the last change first, resources among them", (): void => {
    const ledger: IInspectionLedger = createInspectionLedger();
    const steps: string[] = [];
    ledger.change({
      id: "first",
      effects: AutoMovieRenderInspectionEffect.ADDED,
      restore: (): void => {
        steps.push("first");
      },
    });
    ledger.own((): void => {
      steps.push("resource");
    });
    for (const step of ledger.steps()) step();
    assert.deepEqual(steps, ["resource", "first"]);
  });

  test("refuses an operation without declared effects and still undoes it", (): void => {
    const ledger: IInspectionLedger = createInspectionLedger();
    let undone: number = 0;
    for (const effects of [0, 64])
      assert.throws(
        (): void =>
          ledger.change({
            id: "tilt",
            effects,
            restore: (): void => {
              ++undone;
            },
          }),
        /"tilt" declares the effects/u,
      );
    for (const step of ledger.steps()) step();
    assert.equal(undone, 2);
    assert.equal(ledger.effects(), 0);
  });

  test("shows an operation that moves an object but declares only a material", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const gear: THREE.Object3D = new THREE.Object3D();
    scene.add(gear);
    const observe: () => number = observeSceneChange(scene);
    gear.position.x = 0.01;
    assert.equal(
      observe() & ~AutoMovieRenderInspectionEffect.MATERIAL,
      AutoMovieRenderInspectionEffect.TRANSFORM,
    );
  });
});
